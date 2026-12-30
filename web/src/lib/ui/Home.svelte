<script lang="ts">
	import { onMount } from 'svelte';
	import { daysBetween } from '@tt/shared/format';
	import { rand, shortDay, unitName } from '../i18n/format.ts';
	import { lang, tr } from '../i18n/index.svelte.ts';
	import Rich from '../i18n/Rich.svelte';
	import { oneBranch } from '../branch.ts';
	import type { MoverRow, SpecialRow } from '@tt/shared/types';
	import { data, movers, rowsById, shopper, specials, staples } from '../data.svelte.ts';
	import { FRONT, type FrontTag } from '../front.ts';
	import { running, staplesOn } from '../later.ts';
	import type { Row } from '../model.ts';
	import { mine } from '../store.svelte.ts';
	import Answer from './Answer.svelte';
	import Icon from './Icon.svelte';
	import Needs from './Needs.svelte';
	import Price from './Price.svelte';
	import Store from './Store.svelte';
	import StorePicker from './StorePicker.svelte';
	/** The front page: one real answer in full, the other everyday things in short, and what we caught on special. */
	let live = $state.raw<FrontTag[] | null>(null);
	let real = $state.raw<SpecialRow[]>([]);
	let drops = $state.raw<MoverRow[]>([]);
	let alertRows = $state.raw<Row[]>([]);
	let mounted = $state(false);
	let picking = $state(false);
	onMount(() => (mounted = true));
	const ok = (s: string) => !mine.prefs.stores.length || mine.prefs.stores.includes(s);
	/** The page itself is of the day the site was built; only the phone knows which day it is now. */
	const now = $derived(mounted ? data.now : (FRONT?.day ?? ''));
	/** Until the search is ready: the prices that came with the page, at the shopper's own stores. Not when they are old, unless there is nothing else. */
	const early = $derived(FRONT && (!mounted || data.status === 'failed' || daysBetween(FRONT.day, data.today) <= 2) ? staplesOn(FRONT.staples, now).flatMap((x) => { const stores = mounted ? x.stores.filter((s) => ok(s.offer.store)) : x.stores; return stores.length ? [{ ...x, stores, unitPrice: (stores[0]!.offer.unitPrice ?? 0) * x.factor }] : []; }) : null);
	const tags = $derived(live ?? early);
	const hero = $derived(tags?.find((x) => x.stores.length > 1) ?? tags?.[0]);
	const day = $derived(live && data.meta ? data.meta.day : (FRONT?.day ?? ''));
	const nameOf = (x: FrontTag) => tr().front.staples[x.q] ?? x.name;
	/** Of the day the site was built; with newer prices on the phone they may be over. */
	const traps = $derived(running(FRONT && (!live || data.meta?.day === FRONT.day) ? FRONT.traps : [], now).filter((x) => !mounted || ok(x.store)).slice(0, 3));
	const hits = $derived(alertRows.flatMap((r) => { const a = mine.alerts.find((x) => x.id === r.id), o = r.offers[0]; return a && o && o.inStock && !o.stale && o.each <= a.below ? [{ r, o, a }] : []; }));
	const regulars = $derived(mine.regulars.filter((r) => r.times > 1 && !mine.items.some((i) => i.key === r.item.key)).sort((a, b) => b.times - a.times).slice(0, 6));
	const best = $derived(running(real, data.now).slice(0, 4));
	/** The ticket says it itself when it has such a price. */
	const branch = $derived(!oneBranch(hero?.stores.slice(0, 5).map((s) => s.offer.store) ?? []) && oneBranch([...(tags ?? []).filter((x) => x !== hero).map((x) => x.stores[0]!.offer.store), ...(best.length ? best : traps).map((s) => s.store), ...drops.map((m) => m.store)]));
	const todo = $derived(mounted ? mine.items.filter((i) => !i.done).length : 0);

	$effect(() => {
		if (!data.build) return;
		const who = shopper(), ids = mine.alerts.map((a) => a.id);
		staples(who).then((x) => (live = x)).catch(() => {});
		if (ids.length) rowsById(ids, who).then((r) => (alertRows = r)).catch(() => {});
		// In the first weeks no special can be called real and no price has moved, so there is nothing to fetch.
		if (data.young) return;
		specials().then((s) => (real = s.filter((x) => ok(x.store) && x.truth.verdict === 'genuine' && (!x.card || who.cards.includes(x.card))))).catch(() => {});
		movers().then((m) => (drops = m.filter((x) => ok(x.store) && x.to < x.from).sort((a, b) => a.pct - b.pct).slice(0, 4))).catch(() => {});
	});
</script>

{#each hits as h (h.r.id)}
	<a href="/product?id={h.r.id}" class="mb-4 flex items-center gap-3 rounded bg-good-bg px-4 py-3 text-good">
		<Icon name="bell" /><span><Rich text={tr().front.hit} values={{ name: h.r.name, price: rand(h.o.each), below: rand(h.a.below) }} stores={{ store: h.o.store }} /></span>
	</a>
{/each}
{#if todo}
	<a href="/list?view=where" class="sheet mb-4 flex min-h-14 items-center gap-3 px-4 py-2 leading-tight hover:bg-sunk"><Icon name="list" /><span class="flex-1"><b>{tr().front.list(todo)}</b><span class="block text-[0.9375rem]">{tr().front.listGo}</span></span><Icon name="next" /></a>
{/if}

<div class="cols">
	<div class="grid min-w-0 content-start gap-4">
		{#if hero}<Answer title={tr().answer.today(nameOf(hero))} stores={hero.stores} factor={hero.factor} unitLabel={unitName(hero.unitLabel)} {day} rows={4} />
		{:else}<div class="skeleton h-80" aria-hidden="true"></div>{/if}

		<div class="min-h-11">
			{#if mounted && data.stores.length}
				{#if picking}
					<section class="sheet p-4" aria-label={tr().home.pick}>
						<p class="mb-3">{tr().home.pickWhy}</p>
						<StorePicker />
						<button class="btn btn-main mt-4 w-full" onclick={() => { picking = false; mine.setPrefs({ welcomed: true }); }}>{tr().home.done}</button>
					</section>
				{:else}
					<p class="flex flex-wrap items-center justify-between gap-x-3">
						<span>{mine.prefs.stores.length ? tr().home.onlyMine(mine.prefs.stores.length) : tr().home.fromAll(data.stores.length)}</span>
						<button class={['btn', !mine.prefs.welcomed && 'btn-main']} aria-expanded="false" onclick={() => (picking = true)}>{mine.prefs.welcomed ? tr().home.change : tr().home.pick}</button>
					</p>
				{/if}
			{/if}
		</div>
		{#if mounted && regulars.length}
			<section aria-labelledby="regulars">
				<h2 id="regulars" class="mb-2">{tr().front.often}</h2>
				<div class="flex flex-wrap gap-2">
					{#each regulars as r (r.item.key)}<button class="chip" onclick={() => mine.add(r.item)}><Icon name="plus" size={18} />{r.label}</button>{/each}
				</div>
			</section>
		{/if}
	</div>

	<div class="grid min-w-0 content-start gap-8">
		<section aria-labelledby="everyday">
			<h2 id="everyday" class="mb-2">{tr().front.everyday}</h2>
			{#if tags}
				<ul class="slip pb-3">
					{#each tags.filter((x) => x !== hero) as x (x.q)}
						<li class="border-b border-line last:border-0">
							<a href="/?q={encodeURIComponent(x.q)}" class="thing">
								<span class="min-w-0 leading-tight"><b class="block">{nameOf(x)}</b><span class="text-[0.9375rem]"><Store id={x.stores[0]!.offer.store} /> <Needs needs={x.stores[0]!.offer.needs} class="text-sm !font-normal text-muted" />{#if x.stores[0]!.offer.onSpecial && x.stores[0]!.offer.until}<span class="text-sm text-muted">{' '}· {tr().product.ends(shortDay(x.stores[0]!.offer.until, day))}</span>{/if}</span></span>
								<span class="text-right"><Price cents={x.unitPrice} class="text-[1.75rem] leading-none" /><span class="block text-sm leading-tight text-muted">{unitName(x.unitLabel)}</span></span>
							</a>
						</li>
					{/each}
				</ul>
			{:else}<div class="skeleton h-96" aria-hidden="true"></div>{/if}
			{#if branch}<p class="mt-2 text-sm text-muted">{tr().fresh.oneBranch}</p>{/if}
			<a class="link mt-1 inline-flex min-h-11 items-center font-semibold" href={lang() === 'af' ? '/af/pryse' : '/prices'} data-sveltekit-reload>{tr().front.groceries}</a>
		</section>

		{#if best.length}
			<section aria-labelledby="real">
				<h2 id="real" class="mb-2">{tr().front.real}</h2>
				<ul class="sheet divide-y divide-line">
					{#each best as s (s.id + s.store)}
						<li><a href="/product?id={s.id}" class="thing">
							<span class="min-w-0 leading-snug"><b class="block font-[650]">{s.name}</b><span class="text-[0.9375rem]"><Store id={s.store} /></span></span>
							<span class="text-right"><Price cents={s.price} class="text-[1.75rem] leading-none" />{#if s.truth.usual}<span class="block text-sm text-muted">{tr().front.usually(rand(s.truth.usual))}</span>{/if}</span>
						</a></li>
					{/each}
				</ul>
				<a class="link mt-1 inline-flex min-h-11 items-center font-semibold" href="/specials">{tr().front.another}</a>
			</section>
		{:else if traps.length}
			<section aria-labelledby="traps">
				<h2 id="traps" class="mb-2">{tr().front.traps}</h2>
				<ul class="sheet divide-y divide-line">
					{#each traps as s (s.id + s.store)}
						<li><a href="/product?id={s.id}" class="thing">
							<span class="min-w-0 leading-snug"><b class="block font-[650]">{s.name}</b><span class="block text-[0.9375rem]">{tr().evidence(s.truth.why)}</span></span>
							<span class="self-start text-right"><Price cents={s.price} class="text-[1.75rem] leading-none" /><span class="block text-sm"><Store id={s.store} /></span>{#if s.ends}<span class="block text-sm text-muted">{tr().product.ends(shortDay(s.ends, day || s.ends))}</span>{/if}</span>
						</a></li>
					{/each}
				</ul>
				<a class="link mt-1 inline-flex min-h-11 items-center font-semibold" href="/specials">{tr().front.another}</a>
			</section>
		{/if}
		{#if drops.length}
			<section aria-labelledby="drops">
				<h2 id="drops" class="mb-2">{tr().front.drops}</h2>
				<ul class="sheet divide-y divide-line">
					{#each drops as m (m.id + m.store)}
						<li><a href="/product?id={m.id}" class="thing">
							<span class="min-w-0 leading-snug"><b class="block font-[650]">{m.name}</b><span class="text-[0.9375rem]"><Store id={m.store} /> <span class="text-muted">· {shortDay(m.day, data.today)}</span></span></span>
							<span class="text-right"><Price cents={m.to} class="text-[1.75rem] leading-none" /><span class="block text-sm text-muted">{tr().front.was(rand(m.from))}</span></span>
						</a></li>
					{/each}
				</ul>
			</section>
		{/if}
	</div>
</div>

<style>
	.cols {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 1.5rem;
	}
	@media (min-width: 768px) {
		.cols {
			grid-template-columns: minmax(0, 6fr) minmax(0, 5fr);
			gap: 2.5rem;
		}
	}
	.thing {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		align-items: center;
		gap: 1rem;
		min-height: 3.75rem;
		padding: 0.5rem 1rem;
	}
	.thing:hover {
		background: var(--sunk);
	}
</style>
