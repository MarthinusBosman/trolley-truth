<script lang="ts">
	import { isSpecial, lowestEach, priceForOne, unitPrice } from '@tt/shared/price';
	import { judgeKind, judgeProduct, type KindAnswer } from '@tt/shared/shelf/judge';
	import { pricesFor, specialSays, usualPrice } from '@tt/shared/shelf/offers';
	import { readShelfPrice } from '@tt/shared/shelf/read';
	import type { ProductDetail } from '@tt/shared/types';
	import { cardName, data, product, rowsById, shopper, storeName, swaps } from '../data.svelte.ts';
	import { rand, shortDay, sizeLine, sizeText, unitName, unitShow } from '../i18n/format.ts';
	import { tr } from '../i18n/index.svelte.ts';
	import { oneBranch } from '../branch.ts';
	import type { Row, SwapRow } from '../model.ts';
	import { mine } from '../store.svelte.ts';
	import { packSize } from '../words.ts';
	import AddButton from '../ui/AddButton.svelte';
	import Icon from '../ui/Icon.svelte';
	import Needs from '../ui/Needs.svelte';
	import Price from '../ui/Price.svelte';
	import Store from '../ui/Store.svelte';
	import Verdict, { VERDICTS } from '../ui/Verdict.svelte';
	import { labelOf, whyOf } from '../verdict.ts';
	import Answer from './Answer.svelte';
	import { here } from './here.svelte.ts';
	import { kindPrices } from './kind.ts';
	import ShopPicker from './ShopPicker.svelte';
	/** One product: is the price on this shelf good, what do others ask, is the special worth it, and what is cheaper. */
	let { id, others = [], onother, onagain, onmissing }: { id: number; /** Other products with the same barcode. */ others?: number[]; onother: (id: number) => void; onagain: () => void; onmissing: () => void } = $props();

	let main = $state.raw<Row | null>(null);
	let details = $state.raw<ProductDetail[]>([]);
	let twins = $state.raw<Row[]>([]);
	let near = $state.raw<SwapRow[]>([]);
	let elsewhere = $state.raw<SwapRow[]>([]);
	let kind = $state.raw<KindAnswer | null>(null);
	let like = $state.raw<{ name: string; answer: KindAnswer } | null>(null);
	let noProof = $state(false);
	/** What was typed; null = the shop's own online price is used. */
	let typed = $state<string | null>(null);

	const cards = $derived([...mine.prefs.cards]);
	$effect(() => {
		const want = id;
		if (!data.build) return;
		const who = { stores: [], cards: shopper().cards };
		rowsById([want], who).then((r) => { if (id !== want) return; main = r[0] ?? null; if (!main) onmissing(); }).catch(() => {});
	});
	$effect(() => {
		const list = [...others], who = { stores: [], cards: shopper().cards };
		if (!data.build) return;
		if (list.length) rowsById(list, who).then((r) => (twins = r)).catch(() => {});
		else twins = [];
		Promise.all([id, ...list].map(product)).then((d) => { details = d.filter((x) => x !== null); noProof = false; }, () => (noProof = true));
	});
	/** The same barcode and the same size is the same thing, even when two shops name it differently: put their prices together. */
	const row = $derived.by((): Row | null => {
		const m = main;
		if (!m) return null;
		const more = twins.filter((t) => t.qty === m.qty && t.unit === m.unit).flatMap((t) => t.offers).filter((o, i, all) => !m.offers.some((x) => x.store === o.store) && all.findIndex((x) => x.store === o.store) === i);
		return more.length ? { ...m, offers: [...m.offers, ...more] } : m;
	});
	const offers = $derived.by(() => {
		const m = details.find((d) => d.id === id);
		if (!m) return null;
		return [...m.offers, ...details.filter((d) => d !== m && d.qty === m.qty && d.unit === m.unit).flatMap((d) => d.offers).filter((o) => !m.offers.some((x) => x.store === o.store))];
	});
	const unlike = $derived(twins.filter((t) => t.qty !== main?.qty || t.unit !== main?.unit));
	$effect(() => {
		const want = id, shop = here.store, who = shopper();
		if (!data.build) return;
		swaps(want, who).then((s) => { if (id === want) elsewhere = s; }).catch(() => {});
		if (shop) swaps(want, { ...who, stores: [shop] }).then((s) => { if (id === want && here.store === shop) near = s; }).catch(() => {});
		else near = [];
	});

	const offer = $derived.by(() => {
		const o = offers?.filter((x) => x.store === here.store) ?? [];
		return o.find((x) => x.inStock !== false) ?? o[0] ?? null;
	});
	const quick = $derived(row?.offers.find((o) => o.store === here.store) ?? null);
	/** The shop's own web price for one, with the cards this shopper has. */
	const online = $derived(offer ? priceForOne(offer, cards).each : quick ? (quick.needs.buy ? quick.shelf : quick.each) : null);
	const onlineCard = $derived(offer ? priceForOne(offer, cards).needs.card : quick && !quick.needs.buy ? quick.needs.card : null);
	const text = $derived(typed ?? (online ? rand(online) : ''));
	const shelf = $derived(text ? readShelfPrice(text) : null);
	const each = $derived(shelf ? shelf.total / shelf.count : null);
	const loose = $derived(!!(offer?.perKg ?? quick?.perKg ?? row?.offers[0]?.perKg));
	const unit = $derived(each && row ? unitPrice(each, row.qty, row.unit, loose) : null);
	const show = $derived(row?.unit ? unitShow(row.unit, [row.qty ?? 0], row.type) : { factor: 1, label: '' });
	const size = $derived(row ? packSize(sizeText(row.qty, row.unit, row.packs), row.unit) : '');

	const allowed = (s: string) => !mine.prefs.stores.length || mine.prefs.stores.includes(s);
	const prices = $derived(row ? pricesFor(row.offers, offers, cards, shelf?.count ?? 1) : []);
	const rivals = $derived(prices.filter((p) => p.store !== here.store && allowed(p.store)));
	const usual = $derived(offer && here.store ? usualPrice(offer) : null);

	// Nobody else sells it: judge it among its own kind; when that is too few, show what things of this sort cost.
	$effect(() => {
		const r = row, e = each, n = shelf?.count ?? 1;
		if (!r || !e || !r.type || !r.qty || !r.unit || loose || rivals.some((p) => p.sure)) { kind = like = null; return; }
		const { type, attrs, variant, qty, unit: u } = r, name = r.typeName ?? r.name;
		const ask = async (only: { variant?: string | null }) => {
			const k = await kindPrices({ type, attrs, text: r.find ?? name, ...only }, n);
			return k.mixed || k.unit !== u ? null : judgeKind({ each: e, qty, unit: u, offers: k.offers.filter((o) => o.id !== r.id), type, today: data.today }, tr().scan.judge);
		};
		void (async () => {
			const own = await ask({ variant }), wide = own && own.level !== 'unknown' ? null : await ask({});
			if (row === r && each === e) { kind = own; like = wide && { name, answer: wide }; }
		})().catch(() => {});
	});
	const bulk = $derived.by(() => {
		const n = shelf?.count ?? 1, list = (row?.offers ?? []).filter((o) => o.store !== here.store && allowed(o.store) && o.inStock && !o.stale && (o.needs.buy ?? 1) > n).sort((a, b) => a.each - b.each)[0];
		return list && each && list.each < each * 0.99 ? { store: storeName(list.store), each: list.each, buy: list.needs.buy! } : null;
	});
	const everyCard = $derived(data.stores.flatMap((s) => s.cards.map((c) => c.id)));
	/** Live offers of the other shops, in full. */
	const rest = $derived((offers ?? []).filter((o) => o.store !== here.store && o.inStock !== false && allowed(o.store) && prices.some((p) => p.store === o.store && p.sure)));
	/** What another shop asks for one with a card this shopper did not tick. Without it "nobody is cheaper" is not true for everyone. */
	const carded = $derived.by(() => {
		if ((shelf?.count ?? 1) > 1) return null;
		const best = rest.flatMap((o) => { const b = priceForOne(o, everyCard); return b.needs.card && !cards.includes(b.needs.card) ? [{ store: storeName(o.store), each: b.each, card: cardName(b.needs.card) }] : []; }).sort((a, b) => a.each - b.each)[0];
		return best && each && best.each < each * 0.99 ? best : null;
	});
	const answer = $derived(each ? judgeProduct({ each, bulk, card: carded, usual, kind, like, today: data.today, elsewhere: rivals.filter((p) => p.sure).map((p) => ({ store: storeName(p.store), each: p.each, seen: p.seen })) }, tr().scan.judge) : null);
	const lowest = $derived(prices.find((p) => p.sure && allowed(p.store)) ?? null);

	/** Ways to pay in this shop, as buttons: one, the multi-buy, with the card. */
	const ways = $derived.by(() => {
		if (!offer) return [];
		const out = [{ text: rand(offer.price), note: tr().scan.forOne }];
		if (offer.cardPrice && offer.card && offer.cardPrice < offer.price) out.push({ text: rand(offer.cardPrice), note: tr().scan.with(cardName(offer.card)) });
		if (offer.deal && offer.deal.n > 1) out.push({ text: tr().scan.manyFor(offer.deal.n, rand(offer.deal.total)), note: offer.deal.card ? tr().scan.with(cardName(offer.deal.card)) : '' });
		return out.length > 1 ? out : [];
	});
	/** Swaps against the price on this shelf, not against the lowest price in the country. */
	const against = (list: SwapRow[]) => list.flatMap((s) => { const u = s.row.offers[0]?.unitPrice, base = unit ?? row?.offers[0]?.unitPrice; const save = u && base ? 1 - u / base : 0; return save >= 0.095 && !others.includes(s.row.id) ? [{ ...s, save }] : []; });
	const onShelf = $derived(against(near));
	const away = $derived(against(elsewhere).filter((s) => !onShelf.some((x) => x.row.id === s.row.id)).slice(0, onShelf.length ? 2 : 4));
	/** Every store with a price of ours on this screen. */
	const branch = $derived(oneBranch([...rivals.map((p) => p.store), ...(here.store && online ? [here.store] : []), ...(!answer && lowest ? [lowest.store] : []), ...[...onShelf, ...away].map((s) => s.row.offers[0]!.store)]));
	const differs = $derived(typed !== null && online && each && shelf?.count === 1 && Math.abs(each - online) > online * 0.01 ? each - online : 0);
	const special = $derived(offer && isSpecial(offer) ? offer : null);
	/** The special price itself, with its card or its number, against the best that any other shop has in any way. */
	const specialLowest = $derived(!!special && rest.length > 0 && rest.every((o) => lowestEach(special, everyCard).each <= lowestEach(o, everyCard).each));
</script>

{#snippet swapList(list: SwapRow[])}
	<ul class="sheet divide-y divide-line">
		{#each list as s (s.row.id)}
			{const o = $derived(s.row.offers[0]!)}
			<li><a href="/product?id={s.row.id}" class="flex items-center gap-3 px-4 py-3 hover:bg-sunk">
				<span class="min-w-0 flex-1 leading-snug"><b class="font-[650]">{s.row.name}</b><span class="mt-0.5 block text-[0.9375rem]"><Store id={o.store} /> <span class="text-muted">· {rand(o.each)}{#if o.seen}{' '}· <span class="whitespace-nowrap">{tr().row.seen(shortDay(o.seen, data.today))}</span>{/if}</span></span><Needs needs={o.needs} class="block text-[0.9375rem]" />{#if s.otherVariant}<span class="block text-sm text-muted">{tr().product.otherVariant}</span>{/if}</span>
				<span class="text-right"><b class="fig text-2xl leading-none text-good">{tr().product.less(Math.round(s.save * 100))}</b><span class="block text-sm text-muted">{rand((o.unitPrice ?? 0) * show.factor)} {show.label}</span></span>
			</a></li>
		{/each}
	</ul>
{/snippet}

{#if !row}
	<div aria-hidden="true"><div class="skeleton h-8 w-3/4"></div><div class="skeleton mt-4 h-28"></div><div class="skeleton mt-4 h-40"></div></div>
{:else}
	<h2 class="!text-2xl">{row.name}</h2>
	<p class="mt-1 mb-4 text-muted">{[row.brand, sizeLine(row)].filter(Boolean).join(' · ')}</p>

	{#if answer}
		<Answer level={answer.level} why={answer.why} unit={unit && !loose && size !== tr().size.one ? tr().scan.onShelf(`${rand(unit * show.factor)} ${show.label}`) : ''} />
	{:else if lowest}
		<div class="rounded bg-label px-4 py-4 text-label-ink">
			<p class="font-bold">{tr().scan.lowest}</p>
			<p class="flex flex-wrap items-baseline gap-x-2"><span class="text-[3.5rem] leading-none"><Price cents={lowest.each} raised /></span><span class="text-xl"><span class="font-medium">{tr().row.at}</span> <Store id={lowest.store} strong /></span></p>
			<p class="mt-1">{lowest.seen ? `${tr().scan.seen(shortDay(lowest.seen, data.today))} ` : ''}{tr().scan.pick}</p>
		</div>
	{/if}

	<div class="mt-4 grid grid-cols-[minmax(0,1fr)] gap-4">
		<ShopPicker has={row.offers.map((o) => o.store)} onpick={() => (typed = null)} />
		<div>
			<label class="font-bold" for="shelf-price">{loose ? tr().scan.pricePerKg : tr().scan.price}</label>
			<input id="shelf-price" class="field mt-1 !text-xl font-bold" inputmode="text" autocomplete="off" placeholder={tr().scan.priceHint} value={text} oninput={(e) => (typed = e.currentTarget.value)} onfocus={(e) => e.currentTarget.select()} aria-describedby="shelf-note" />
			<p id="shelf-note" class="mt-1 text-[0.9375rem] text-muted">
				{#if text && !shelf}<span class="font-semibold text-warn">{tr().scan.badPrice}</span>
				{:else if differs}{tr().scan[differs > 0 ? 'more' : 'less'](rand(Math.abs(differs)), storeName(here.store!), rand(online!))}
				{:else if here.store && online && typed === null}{tr().scan.online(storeName(here.store), onlineCard ? cardName(onlineCard) : '', shortDay((offer?.seen ?? quick?.seen)!, data.today))}
				{:else if here.store && !online}{tr().scan.noPrice(storeName(here.store))}{/if}
			</p>
			{#if ways.length}
				<div class="mt-2 flex flex-wrap gap-2">{#each ways as w (w.text)}<button class="chip h-auto py-1.5" aria-pressed={text === w.text} onclick={() => (typed = w.text)}>{w.text}<span class="text-sm font-medium opacity-80">{w.note}</span></button>{/each}</div>
			{/if}
		</div>
	</div>

	<div class="mt-4 flex flex-wrap gap-2">
		<button class="btn btn-label" onclick={onagain}><Icon name="scan" size={20} />{tr().scan.next}</button>
		<AddButton wide item={{ productId: row.id, count: 1, label: row.name }} name={row.name} />
	</div>

	{#if special?.truth && answer}
		<section class="mt-8" aria-labelledby="worth">
			<h3 id="worth" class="mb-2 text-xl font-bold [font-stretch:88%]">{tr().scan.worth}</h3>
			<div class="sheet p-4">
				<p class="text-lg font-bold">{tr().scan.special[specialSays(special.truth.verdict, answer.level, specialLowest)]}</p>
				<p class="mt-1.5 flex flex-wrap items-center gap-2"><Verdict label={labelOf(special.truth)} />{#if special.promo}<span class="text-[0.9375rem] text-muted">“{special.promo}”</span>{:else if special.was}<span class="text-[0.9375rem] text-muted">“{tr().scan.was(rand(special.was))}”</span>{/if}</p>
				<p class="mt-1.5">{tr().evidence(whyOf(special.truth))}</p>
				{#if labelOf(special.truth) === 'watching'}<p class="mt-1 text-sm text-muted">{VERDICTS.watching.help}</p>{/if}
				{#if special.promoEnds}<p class="mt-1 text-sm text-muted">{tr().scan.ends(shortDay(special.promoEnds, data.today))}</p>{/if}
			</div>
		</section>
	{:else if noProof && quick?.special}
		<p class="mt-6 rounded bg-sunk px-4 py-3">{tr().scan.noProof}</p>
	{/if}

	{#if rivals.length}
		<section class="mt-8" aria-labelledby="elsewhere">
			<h3 id="elsewhere" class="mb-2 text-xl font-bold [font-stretch:88%]">{here.store ? tr().scan.others : tr().scan.each}{(shelf?.count ?? 1) > 1 ? tr().scan.ifMany(shelf!.count) : ''}</h3>
			<ul class="sheet divide-y divide-line">
				{#each rivals as p (p.store)}
					{const q = $derived(row.offers.find((o) => o.store === p.store))}
					{const u = $derived(unitPrice(p.each, row.qty, row.unit, !!q?.perKg))}
					<li class="flex items-center gap-3 px-4 py-2.5">
						<span class="min-w-0 flex-1 leading-snug"><Store id={p.store} /><span class="block text-[0.9375rem] text-muted">{p.seen ? tr().row.seen(shortDay(p.seen, data.today)) : tr().scan.someTime}{q?.stale ? tr().scan.changed : ''}{q && !q.inStock ? ` · ${tr().scan.out}` : ''}</span>{#if q && q.each < p.each - 0.5}<span class="block text-[0.9375rem]">{rand(q.each)} {tr().row.each} <Needs needs={q.needs} /></span>{:else if q?.needs.card}<Needs needs={{ card: q.needs.card, buy: null }} class="block text-[0.9375rem]" />{/if}</span>
						<span class="text-right"><Price cents={p.each} class="text-2xl leading-none {each && p.sure && p.each < each * 0.99 ? 'text-good' : ''}" /><span class="block text-sm text-muted">{q?.perKg ? unitName('per kg') : u && size !== tr().size.one ? `${rand(u * show.factor)} ${show.label}` : tr().row.each}</span></span>
					</li>
				{/each}
			</ul>
		</section>
	{/if}

	{#if onShelf.length}
		<section class="mt-8" aria-labelledby="near"><h3 id="near" class="mb-2 text-xl font-bold [font-stretch:88%]">{tr().scan.near(storeName(here.store!))}</h3>{@render swapList(onShelf)}</section>
	{/if}
	{#if away.length}
		<section class="mt-8" aria-labelledby="swaps"><h3 id="swaps" class="mb-2 text-xl font-bold [font-stretch:88%]">{onShelf.length ? tr().scan.away : tr().scan.swaps}</h3>{@render swapList(away)}</section>
	{/if}

	{#if unlike.length}
		<div class="mt-8"><p class="font-semibold">{tr().scan.unlike}</p>
			<div class="mt-2 flex flex-wrap gap-2">{#each unlike as t (t.id)}<button class="btn text-left" onclick={() => onother(t.id)}>{t.name}</button>{/each}</div></div>
	{/if}
	{#if branch}<p class="mt-6 text-sm text-muted">{tr().fresh.oneBranch}</p>{/if}
	<a class="link {branch ? 'mt-1' : 'mt-6'} inline-flex min-h-11 items-center font-semibold" href="/product?id={row.id}">{tr().scan.history}</a>
{/if}
