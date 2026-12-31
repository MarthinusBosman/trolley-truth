<script lang="ts">
	import { onMount } from 'svelte';
	import { afterNavigate } from '$app/navigation';
	import { buyOrWait, historyPoints } from '@tt/shared/cycle';
	import { dayYear, rand, shortDay, sizeText, unitName, unitShow } from '#lib/i18n/format.ts';
	import { tr } from '#lib/i18n/index.svelte.ts';
	import Rich from '#lib/i18n/Rich.svelte';
	import { cheapestYet } from '@tt/shared/trend';
	import { oldPrice, type Old } from '@tt/shared/fresh';
	import { lowestEach, unitPrice } from '@tt/shared/price';
	import { compared } from '@tt/shared/taxonomy/compare';
	import { sawNormal, type Offer, type ProductDetail } from '@tt/shared/types';
	import { oneBranch } from '#lib/branch.ts';
	import { data, incomplete, product, rowsById, shopper, standing, storeName, storeNote, swaps } from '#lib/data.svelte.ts';
	import type { Row, Standing, SwapRow } from '#lib/model.ts';
	import { share } from '#lib/meals/share.ts';
	import { oncePerStore } from '#lib/offers.ts';
	import { copy, reportLink, reportText } from '#lib/report.ts';
	import { mine, nowId } from '#lib/store.svelte.ts';
	import { say } from '#lib/toast.svelte.ts';
	import { forSize, packSize } from '#lib/words.ts';
	import AddButton from '#lib/ui/AddButton.svelte';
	import DataNote from '#lib/ui/DataNote.svelte';
	import Failed from '#lib/ui/Failed.svelte';
	import Head from '#lib/ui/Head.svelte';
	import Icon from '#lib/ui/Icon.svelte';
	import Needs from '#lib/ui/Needs.svelte';
	import Price from '#lib/ui/Price.svelte';
	import StepChart from '#lib/ui/StepChart.svelte';
	import Store from '#lib/ui/Store.svelte';
	import Verdict, { VERDICTS } from '#lib/ui/Verdict.svelte';
	import { labelOf, whyOf } from '#lib/verdict.ts';
	import { aisleIcon } from '#lib/ui/icons.ts';

	let id = $state<number | null>(null);
	let p = $state.raw<ProductDetail | null>(null);
	let stage = $state<'loading' | 'ready' | 'missing' | 'failed'>('loading');
	/** Undefined until we know: what stands below it waits, or it would be pushed down while somebody reads it. */
	let better = $state.raw<SwapRow[] | undefined>(undefined);
	let kind = $state.raw<Row | null>(null);
	/** Not there yet while undefined (its room is kept free), null when we can't say. */
	let place = $state.raw<Standing | null | undefined>(undefined);
	let below = $state('');
	let tries = $state(0);
	/** The product that the parts below the prices were last cleared for. No state: only the effect below reads it. */
	let cleared: number | null = null;

	const readId = () => {
		const n = Number(new URL(location.href).searchParams.get('id'));
		id = Number.isInteger(n) && n > 0 ? n : -1;
	};
	onMount(readId);
	afterNavigate(readId);
	$effect(() => {
		void tries;
		void data.checking;
		const want = id;
		if (want === null || !data.build) return;
		if (want < 0) { stage = 'missing'; return; }
		if (nowId(want) !== want) { id = nowId(want); return; } // an old link: this product is part of another one now
		if (p?.id !== want) stage = 'loading';
		// Only for another product: this runs again when the prices have been checked, and nobody would ask for these a second time.
		if (cleared !== want) { cleared = want; better = undefined; kind = null; place = undefined; }
		product(want).then((d) => { if (id === want) { p = d; stage = d ? 'ready' : incomplete() ? 'loading' : 'missing'; } }, () => { if (id === want) stage = 'failed'; });
	});
	$effect(() => {
		const want = id, who = shopper();
		if (!want || want < 0 || !data.build) return;
		swaps(want, who).then((s) => { if (id === want) better = s; }).catch(() => { if (id === want) better ??= []; });
		standing(want, who).then((s) => { if (id === want) place = s; }).catch(() => { if (id === want) place = null; });
		rowsById([want], { stores: [], cards: [] }).then((r) => { if (id === want) kind = r[0] ?? null; }).catch(() => {});
	});

	type Line = { o: Offer; best: ReturnType<typeof lowestEach>; unit: number | null; old: Old | null; /** False when the special we saw is over and its price says nothing about today. */ known: boolean; /** The store itself is late. */ note: string };
	const lines = $derived.by((): Line[] => {
		if (!p || !data.meta) return [];
		const who = shopper(), d = p, day = data.meta.day, stores = new Map(data.stores.map((s) => [s.id, s]));
		const sorted = d.offers
			.filter((o) => !who.stores.length || who.stores.includes(o.store))
			.map((o): Line => {
				const s = stores.get(o.store), old = oldPrice(o, day, s?.lastDay, data.now);
				// A card price or a multi-buy that is over leaves the normal price, which we saw next to it.
				const normal = old === 'ended' && sawNormal(o), known = old !== 'ended' || normal, best = lowestEach(normal ? { price: o.price, perKg: o.perKg } : o, who.cards);
				return { o, best, unit: known ? unitPrice(best.each, compared(d).qty, compared(d).unit, o.perKg) : null, old, known, note: s ? storeNote(s, false) : '' };
			})
			.sort((a, b) => Number(!!a.old || a.o.inStock === false) - Number(!!b.old || b.o.inStock === false) || Number(b.known) - Number(a.known) || a.best.each - b.best.each);
		return oncePerStore(sorted);
	});
	const lastRead = (id: string) => shortDay(data.stores.find((s) => s.id === id)?.lastDay ?? data.day, data.today);
	const elsewhere = $derived(p ? new Set(p.offers.map((o) => o.store)).size - lines.length : 0);
	const top = $derived(lines[0]);
	/** The best price that holds today. */
	const now = $derived(top && !top.old ? top.best.each : null);
	const show = $derived(p?.unit ? unitShow(compared(p).unit!, [p.qty ?? 0], p.type) : { factor: 1, label: '' });
	const sizeOf = (d: ProductDetail) => { const s = sizeText(d.qty, d.unit, d.packs); return packSize(s, d.unit); };
	const size = $derived(p?.qty && p.unit ? sizeOf(p) : '');
	const placeWords = $derived.by(() => {
		if (!place) return '';
		const { cheaper, of, what, unitLabel } = place, part = cheaper / of, s = tr().standing;
		return cheaper === 0 ? s.best(of, what, unitLabel) : part <= 0.15 ? s.good(cheaper, of, what, unitLabel) : part <= 0.5 ? s.mid(cheaper, of, what, unitLabel) : s.poor(cheaper, of, what, unitLabel);
	});
	/** Where the line about one branch stands: once, at the first price it is about. */
	const branch = $derived(oneBranch(lines.map((l) => l.o.store)) ? 'stores' : top && place?.cheaper && oneBranch([place.best.offer.store]) ? 'place' : oneBranch((better ?? []).map((s) => s.row.offers[0]!.store)) ? 'swaps' : null);
	const checks = $derived(lines.filter((l) => l.o.truth && l.old !== 'ended'));
	const hasCard = (o: Offer) => !o.card || shopper().cards.includes(o.card);
	/** The history as this shopper would have paid it: a card price only with the card. */
	const paid = (o: Offer): Offer['history'] => (hasCard(o) ? o.history : o.history.map(([day, price]) => [day, price, price]));
	const lowest = $derived(cheapestYet(lines.map((l) => ({ store: l.o.store, history: l.o.history, seen: l.o.seen, card: hasCard(l.o), sure: !l.old && l.o.inStock !== false }))));
	const withUsual = $derived(checks.find((l) => l.o.truth?.usual));
	const cycle = $derived(top && !top.old ? buyOrWait({ points: historyPoints(paid(top.o)), seen: top.o.seen }) : null);
	const series = $derived(lines.filter((l) => l.o.history.length).slice(0, 6).map((l) => ({
		id: l.o.store, name: storeName(l.o.store), colour: data.stores.find((s) => s.id === l.o.store)?.colour ?? '#777', until: l.o.seen, points: paid(l.o).map((h): [string, number] => [h[0], h[2]])
	})));
	/** One day of prices is not a history: it would only repeat the prices above. */
	const firstDay = $derived(series.every((s) => s.points.length === 1 && s.points[0]![0] === s.until));
	const chartWords = $derived(series.map((s) => { const v = s.points.map((x) => x[1]); return tr().product.historyOf(s.name, rand(v.at(-1)!), rand(Math.min(...v)), rand(Math.max(...v))); }).join('. '));
	const alert = $derived(mine.alerts.find((a) => a.id === id));
	const suggestion = $derived(now ? Math.floor((now * 0.9) / 100) : 0);

	function setAlert(e: SubmitEvent) {
		e.preventDefault();
		const n = Math.round(Number(below.replace(/^r/i, '').replace(/\s/g, '').replace(',', '.')) * 100);
		if (!p || !(n > 0)) { say(tr().product.typePrice); return; }
		mine.setAlert({ id: p.id, name: p.name, below: n, since: data.today });
		say(now && now <= n ? tr().product.already(rand(now)) : tr().product.willTell(rand(n)));
		below = '';
	}
	/** The report as text, only when the browser would not copy it. Of one product: on the next one it is gone. */
	let byHand = $state<{ id: number; text: string } | null>(null);
	async function copyReport() {
		const of = p!, text = reportText(of, storeName);
		if (await copy(text)) { byHand = null; say(tr().product.reportCopied); } else byHand = { id: of.id, text };
	}
	const send = () => share(p!.name, '', `/product?id=${id}`);
	const safe = (u: string) => (u.startsWith('https://') ? u : undefined);
</script>

<Head title={p ? tr().product.titleFor(p.name) : tr().product.title} description={p && top && now ? tr().product.descriptionFor(p.name, rand(now), storeName(top.o.store)) : tr().product.description} path="/product" og="product" hidden />
<DataNote loud />

{#if data.status === 'failed' || stage === 'failed'}
	<Failed what="product" again={() => { if (data.status === 'failed') location.reload(); else tries++; }} />
{:else if stage === 'missing'}
	<h1>{tr().product.missing}</h1>
	<p class="mt-2 max-w-prose text-muted">{tr().product.missingText}</p>
	<a href="/" class="btn btn-main mt-4">{tr().error.search}</a>
{:else if !p || !top && !elsewhere}
	<div aria-hidden="true"><div class="skeleton h-9 w-3/4"></div><div class="skeleton mt-4 h-40"></div><div class="skeleton mt-4 h-56"></div></div>
{:else}
	<div class="flex items-start gap-3">
		<Icon name={aisleIcon(kind?.aisle ?? p.type)} size={34} class="mt-1 hidden sm:block" />
		<div class="min-w-0 flex-1">
			<h1>{p.name}</h1>
			<p class="mt-1.5 text-muted">{[p.brand, size === tr().size.one ? '' : size || tr().size.unknown, p.vat0 ? tr().product.noVat : ''].filter(Boolean).join(' · ')}</p>
			{#if kind?.typeName}<a class="link -mb-2 inline-flex min-h-11 items-center font-semibold" href="/?q={encodeURIComponent(kind.find ?? '')}">{tr().product.compareAll(kind.typeName.toLowerCase())}</a>{:else if !kind && p.type}<span class="-mb-2 block min-h-11" aria-hidden="true"></span>{/if}
		</div>
		<button class="btn btn-icon" onclick={send} aria-label={tr().product.share}><Icon name="share" /></button>
	</div>

	{#if top}
		<section class="mt-5" aria-labelledby="stores">
			<h2 id="stores" class="sr-only">{tr().product.perStore}</h2>
			<ul class="grid gap-[3px]">
				{#each lines as l (l.o.store)}
					{const first = $derived(l.best.each === now && !l.old && l.o.inStock !== false)}
					<li class={['offer', { first }]}>
						<div class="min-w-0">
							<p class="text-lg leading-tight"><Store id={l.o.store} strong /></p>
							<p class="mt-0.5 text-[0.9375rem] leading-snug">
								{#if l.old === 'ended'}
									<b class="block">{tr().fresh.ended(shortDay(l.o.promoEnds!, data.today))}</b>
									{#if l.known}<span class="block opacity-80">{tr().fresh.normal}</span>{:else if l.o.truth?.usual}<span class="block opacity-80">{tr().product.normally(rand(l.o.truth.usual))}{l.o.perKg ? ` ${unitName('per kg')}` : ''}</span>{/if}
								{:else}<Needs needs={l.best.needs} />{/if}
								{#if l.old !== 'ended' && l.best.each < l.o.price}<span class="block opacity-80">{tr().product.normally(rand(l.o.price))}{l.o.perKg ? ` ${unitName('per kg')}` : ''}</span>{/if}
								{#if l.old !== 'ended' && l.o.cardPrice && l.o.card && l.o.cardPrice < l.best.each}<span class="block opacity-80">{rand(l.o.cardPrice)} <Needs needs={{ card: l.o.card, buy: null }} class="font-normal" /></span>{/if}
								<span class="block opacity-80">{tr().row.seen(shortDay(l.o.seen, data.today))}{#if l.old && l.old !== 'ended' && l.o.held}. {tr().fresh.held(shortDay(l.o.held, data.today))}{:else if l.old === 'gone'}, {tr().fresh.gone(lastRead(l.o.store))}{:else if l.old && l.old !== 'ended' && !l.note}, {tr().product.changed}{/if}{#if l.o.promoEnds && l.old !== 'ended'}{' '}· {tr().product[l.o.promoEnds < data.today || l.o.promoEnds < data.meta!.day ? 'ended' : 'ends'](shortDay(l.o.promoEnds, data.today))}{/if}</span>
								{#if l.note}<span class="block opacity-80">{l.note}</span>{/if}
								{#if l.o.inStock === false}<b class="block">{tr().row.out}</b>{/if}
							</p>
						</div>
						<div class="text-right">
							{#if !l.known}
								<p class="max-w-24 text-sm leading-tight font-semibold">{tr().fresh.unknown}</p>
							{:else if l.unit !== null}
								<p class="text-[2.25rem] leading-none"><Price cents={l.unit * show.factor} raised={first} /></p>
								<p class="text-sm font-semibold">{l.o.perKg ? unitName('per kg') : show.label}</p>
								{#if !l.o.perKg && size !== tr().size.one}<p class="mt-1 text-[0.9375rem] leading-tight">{rand(l.best.each)} {size ? forSize(size) : tr().row.each}</p>{/if}
							{:else}
								<p class="text-[2.25rem] leading-none"><Price cents={l.best.each} raised={first} /></p><p class="text-sm font-semibold">{tr().row.each}</p>
							{/if}
						</div>
						{#if safe(l.o.url)}<a class="shop -my-1 inline-flex min-h-11 items-center gap-1.5 justify-self-start text-[0.9375rem] font-semibold underline underline-offset-3" href={safe(l.o.url)} rel="noopener nofollow">{tr().product.seeAt(storeName(l.o.store))}<Icon name="out" size={16} /></a>{/if}
					</li>
				{/each}
			</ul>
			{#if elsewhere}<p class="mt-2 text-sm text-muted">{tr().product.elsewhere(elsewhere)} <a href="/settings" class="link">{tr().home.change}</a></p>{/if}
			<div class="mt-3 grid sm:flex">
				<AddButton wide item={{ productId: p.id, count: 1, label: p.name }} name={p.name} />
			</div>
			{#if branch === 'stores'}<p class="mt-2 text-sm text-muted">{tr().fresh.oneBranch}</p>{/if}
			{#if place}
				<section class="mt-7 max-w-prose" aria-labelledby="place">
					<h2 id="place">{tr().standing.title}</h2>
					<p class="mt-1">{placeWords}</p>
					{#if place.cheaper}<p class="mt-1">{tr().standing.cheapest(place.unitLabel)} <a class="link font-semibold" href="/product?id={place.best.id}">{place.best.name}</a>, {rand((place.best.offer.unitPrice ?? 0) * place.factor)} {tr().row.at} <Store id={place.best.offer.store} /> <Needs needs={place.best.offer.needs} /></p>{/if}
					{#if branch === 'place'}<p class="mt-1 text-sm text-muted">{tr().fresh.oneBranch}</p>{/if}
				</section>
			{:else if place === undefined && p.type}
				<div class="mt-7 max-w-prose" aria-hidden="true"><div class="skeleton h-7 w-2/3"></div><div class="skeleton mt-2 h-11"></div><div class="skeleton mt-2 h-11"></div></div>
			{/if}
		</section>
	{:else}
		<div class="sheet mt-5 p-5"><h2>{tr().product.notMine}</h2><p class="mt-1 text-muted">{tr().product.sells(p.offers.map((o) => storeName(o.store)).join(', '), p.offers.length)}</p><a href="/settings" class="btn mt-3">{tr().product.changeMine}</a></div>
	{/if}

	<div class="mt-9 grid grid-cols-[minmax(0,1fr)] gap-9 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
		<div class="grid min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-9">
			{#if checks.length}
				<section aria-labelledby="truth">
					<h2 id="truth" class="mb-2">{tr().product.real}</h2>
					<ul class="sheet divide-y divide-line">
						{#each checks as l (l.o.store)}
							<li class="p-4"><p class="flex flex-wrap items-center gap-2"><Verdict label={labelOf(l.o.truth!)} /><Store id={l.o.store} />{#if l.o.promo}<span class="text-[0.9375rem] text-muted">“{l.o.promo}”</span>{/if}</p><p class="mt-1.5">{tr().evidence(whyOf(l.o.truth!))}</p>
							{#if labelOf(l.o.truth!) === 'watching'}<p class="mt-1 text-sm text-muted">{VERDICTS.watching.help}</p>{/if}</li>
						{/each}
					</ul>
				</section>
			{/if}
			{#if series.length && !firstDay}
				<section aria-labelledby="history">
					<h2 id="history" class="mb-2">{tr().product.history}</h2>
					<div class="sheet p-4"><StepChart {series} usual={withUsual?.o.truth?.usual ?? null} usualAt={withUsual && series.length > 1 ? storeName(withUsual.o.store) : ''} label={tr().product.historyLabel(chartWords)} />
						{#if lowest}<p class="mt-3 border-t border-line pt-3">{tr().product[lowest.again ? 'lowestAgain' : 'lowest'](rand(lowest.price), storeName(lowest.store), dayYear(lowest.since), lowest.days)}</p>{/if}
						{#if cycle}<p class="mt-3 border-t border-line pt-3"><b>{tr().product[cycle.advice]}</b> {tr().evidence(cycle.why)}</p>{/if}
					</div>
				</section>
			{:else if series.length}
				<p class="text-muted">{tr().standing.firstDay(shortDay(series[0]!.until, data.today))}</p>
			{/if}
		</div>
		<div class="grid min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-9">
			{#if better?.length}
				<section aria-labelledby="swaps">
					<h2 id="swaps" class="mb-2">{tr().product.swaps}</h2>
					<ul class="sheet divide-y divide-line">
						{#each better as s (s.row.id)}
							{const o = $derived(s.row.offers[0]!)}
							<li><a href="/product?id={s.row.id}" class="flex items-center gap-3 px-4 py-3 hover:bg-sunk">
								<span class="min-w-0 flex-1 leading-snug"><b class="font-[650]">{s.row.name}</b><span class="mt-0.5 block text-[0.9375rem]"><Store id={o.store} /> <span class="text-muted">· {rand(o.each)}</span></span><Needs needs={o.needs} class="block text-[0.9375rem]" />{#if s.otherVariant}<span class="block text-sm text-muted">{tr().product.otherVariant}</span>{/if}</span>
								<span class="text-right"><b class="fig text-2xl leading-none text-good">{tr().product.less(Math.round(s.save * 100))}</b><span class="block text-sm text-muted">{rand((o.unitPrice ?? 0) * show.factor)} {show.label}</span></span>
							</a></li>
						{/each}
					</ul>
					{#if branch === 'swaps'}<p class="mt-2 text-sm text-muted">{tr().fresh.oneBranch}</p>{/if}
				</section>
			{/if}
			{#if better || !p.type}
			{#if top}
				<section aria-labelledby="alert">
					<h2 id="alert" class="mb-2">{tr().product.alert}</h2>
					<div class="sheet p-4">
						{#if alert}
							<p><Rich text={tr().product.alertSet} values={{ price: rand(alert.below) }} /></p>
							<button class="btn mt-3" onclick={() => mine.dropAlert(alert.id)}><Icon name="bin" size={18} />{tr().product.stop}</button>
						{:else}
							<form onsubmit={setAlert} class="flex items-end gap-2">
								<label class="flex-1 font-semibold">{tr().product.price}<input class="field mt-1" inputmode="decimal" bind:value={below} placeholder={suggestion ? String(suggestion) : ''} autocomplete="off" /></label>
								<button class="btn btn-main"><Icon name="bell" size={18} />{tr().product.watch}</button>
							</form>
							<p class="mt-2 text-sm text-muted">{tr().product.alertNote}</p>
						{/if}
					</div>
				</section>
			{/if}
			<div>
				<p class="flex flex-wrap items-center gap-x-5 gap-y-1">
					<a class="inline-flex min-h-11 items-center gap-2 font-semibold underline underline-offset-3" href={reportLink(p, storeName)} rel="noopener"><Icon name="flag" size={18} />{tr().product.report}</a>
					<button class="btn" onclick={copyReport}>{tr().product.copyReport}</button>
				</p>
				<p class="mt-1 text-sm text-muted">{tr().product.reportNote}</p>
				{#if byHand?.id === p.id}
					{#key byHand}<label class="mt-3 block text-[0.9375rem] font-semibold">{tr().product.copyYourself}<textarea class="field mt-1 h-40 py-2 text-sm font-normal" readonly value={byHand.text} {@attach (t) => { t.focus(); t.select(); }}></textarea></label>{/key}
				{/if}
			</div>
			{/if}
		</div>
	</div>
{/if}

<style>
	.offer {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		column-gap: 1rem;
		align-items: start;
		padding: 0.875rem 1rem 0.5rem;
		background: var(--paper);
		border-radius: 3px;
	}
	.shop {
		grid-column: 1 / -1;
	}
	@media (min-width: 640px) {
		.offer {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) auto;
			align-items: center;
			padding-block: 0.625rem;
		}
		.shop {
			grid-area: 1 / 2;
		}
		.offer > :nth-child(2) {
			grid-area: 1 / 3;
		}
	}
	.first {
		background: var(--label);
		color: var(--label-ink);
	}
	.first :global(.fig) {
		font-size: 3.5rem;
		line-height: 0.95;
	}
</style>
