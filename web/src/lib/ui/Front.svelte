<script lang="ts">
	import { onMount } from 'svelte';
	import { daysBetween } from '@tt/shared/format';
	import { dayYear, rand, shortDay, unitName } from '../i18n/format.ts';
	import { built, data, movers, rowsById, shopper, specials, staples } from '../data.svelte.ts';
	import { lang, tr } from '../i18n/index.svelte.ts';
	import Rich from '../i18n/Rich.svelte';
	import type { Row, StapleTag } from '../model.ts';
	import type { MoverRow, SpecialRow } from '@tt/shared/types';
	import { mine } from '../store.svelte.ts';
	import Icon from './Icon.svelte';
	import Needs from './Needs.svelte';
	import Price from './Price.svelte';
	import Store from './Store.svelte';
	import Verdict from './Verdict.svelte';
	import Welcome from './Welcome.svelte';
	let mounted = $state(false);
	onMount(() => (mounted = true));
	let tags = $state.raw<StapleTag[] | null>(null);
	/** Until the search is ready: the prices that came with the page. Not for someone who picked stores or cards, and not when they are old. */
	const early = $derived(built.tags.length && (!mounted || (!mine.prefs.stores.length && !mine.prefs.cards.length && daysBetween(built.day, data.today) <= 2)) ? built.tags : null);
	type Tag = { q: string; name: string; unitLabel: string; unitPrice: number; store: string; needs: Row['offers'][number]['needs'] };
	const shown = $derived<Tag[] | null>(tags?.map((t) => ({ ...t, store: t.row.offers[0]!.store, needs: t.row.offers[0]!.needs })) ?? early?.map((t) => ({ ...t, name: t.q, unitLabel: unitName(t.unitLabel), needs: { card: null, buy: t.buy } })) ?? null);
	let best = $state.raw<SpecialRow[]>([]);
	let drops = $state.raw<MoverRow[]>([]);
	let alertRows = $state.raw<Row[]>([]);
	const hits = $derived(alertRows.flatMap((r) => { const a = mine.alerts.find((x) => x.id === r.id), o = r.offers[0]; return a && o && o.inStock && !o.stale && o.each <= a.below ? [{ r, o, a }] : []; }));
	const regulars = $derived((mounted ? mine.regulars : []).filter((r) => r.times > 1 && !mine.items.some((i) => i.key === r.item.key)).sort((a, b) => b.times - a.times).slice(0, 6));

	$effect(() => {
		if (!data.build) return;
		const who = shopper(), ids = mine.alerts.map((a) => a.id);
		staples(who).then((t) => (tags = t)).catch(() => (tags = []));
		if (ids.length) rowsById(ids, who).then((r) => (alertRows = r)).catch(() => {});
		const ok = (s: string) => !who.stores.length || who.stores.includes(s);
		// In the first weeks no special can be called real, so there is nothing to fetch.
		if (!data.young) specials().then((s) => (best = s.filter((x) => ok(x.store) && x.truth.verdict === 'genuine' && (!x.card || who.cards.includes(x.card))).slice(0, 4))).catch(() => {});
		movers().then((m) => (drops = m.filter((x) => ok(x.store) && x.to < x.from).sort((a, b) => a.pct - b.pct).slice(0, 4))).catch(() => {});
	});
</script>

{#each hits as h (h.r.id)}
	<a href="/product?id={h.r.id}" class="mb-4 flex items-center gap-3 rounded bg-good-bg px-4 py-3 text-good">
		<Icon name="bell" /><span><Rich text={tr().front.hit} values={{ name: h.r.name, price: rand(h.o.each), below: rand(h.a.below) }} stores={{ store: h.o.store }} /></span>
	</a>
{/each}

{#if !mounted || !mine.prefs.welcomed}<div class="first-visit mb-8"><Welcome /></div>{/if}

{#if regulars.length}
	<section class="mb-8" aria-labelledby="regulars">
		<h2 id="regulars" class="mb-2">{tr().front.often}</h2>
		<div class="flex flex-wrap gap-2">
			{#each regulars as r (r.item.key)}<button class="chip" onclick={() => mine.add(r.item)}><Icon name="plus" size={18} />{r.label}</button>{/each}
		</div>
	</section>
{/if}

<section aria-labelledby="today">
	<h2 id="today" class="mb-3">{tr().front.today}</h2>
	<ul class="shelf">
		{#if shown}
			{#each shown as t (t.q)}
				<li>
					<a href="/?q={encodeURIComponent(t.q)}" class="tag">
						<span class="leading-tight font-bold">{tr().front.staples[t.q] ?? t.name}</span>
						<span class="mt-auto flex flex-wrap items-baseline gap-x-1.5 pt-3 text-[2.125rem] leading-none"><Price cents={t.unitPrice} raised /><span class="text-sm font-semibold">{t.unitLabel}</span></span>
						<span class="foot"><Store id={t.store} /><Needs needs={t.needs} class="block text-[0.8125rem] leading-tight" /></span>
					</a>
				</li>
			{/each}
		{:else}
			{#each { length: 10 } as _, i (i)}<li><div class="skeleton h-32"></div></li>{/each}
		{/if}
	</ul>
	<p class="mt-1"><a class="link inline-flex min-h-11 items-center font-semibold" href={lang() === 'af' ? '/af/pryse' : '/prices'} data-sveltekit-reload>{tr().front.groceries}</a></p>
</section>

{#if data.meta && data.young}
	<p class="mt-6 max-w-prose text-muted">
		{tr().front.young(dayYear(data.meta.historyFrom))}
	</p>
{/if}

{#if best.length || drops.length}
	<div class={['mt-10 grid gap-8', best.length && drops.length && 'md:grid-cols-2']}>
		{#if best.length}
			<section aria-labelledby="real">
				<h2 id="real" class="mb-2">{tr().front.real}</h2>
				<ul class="sheet divide-y divide-line">
					{#each best as s (s.id + s.store)}
						<li><a href="/product?id={s.id}" class="flex min-h-16 items-center gap-3 px-4 py-2.5 hover:bg-sunk">
							<span class="min-w-0 flex-1 leading-snug"><b class="font-[650]">{s.name}</b><span class="mt-0.5 flex flex-wrap items-center gap-x-2 text-[0.9375rem]"><Store id={s.store} /><Verdict verdict={s.truth.verdict} /></span></span>
							<span class="text-right"><Price cents={s.price} class="text-2xl leading-none" />{#if s.truth.usual}<span class="block text-sm text-muted">{tr().front.usually(rand(s.truth.usual))}</span>{/if}</span>
						</a></li>
					{/each}
				</ul>
				<a class="link mt-1 inline-flex min-h-11 items-center font-semibold" href="/specials">{tr().front.all}</a>
			</section>
		{/if}
		{#if drops.length}
			<section aria-labelledby="drops">
				<h2 id="drops" class="mb-2">{tr().front.drops}</h2>
				<ul class="sheet divide-y divide-line">
					{#each drops as m (m.id + m.store)}
						<li><a href="/product?id={m.id}" class="flex min-h-16 items-center gap-3 px-4 py-2.5 hover:bg-sunk">
							<span class="min-w-0 flex-1 leading-snug"><b class="font-[650]">{m.name}</b><span class="mt-0.5 block text-[0.9375rem]"><Store id={m.store} /> <span class="text-muted">· {shortDay(m.day, data.today)}</span></span></span>
							<span class="text-right"><Price cents={m.to} class="text-2xl leading-none" /><span class="block text-sm text-muted">{tr().front.was(rand(m.from))}</span></span>
						</a></li>
					{/each}
				</ul>
			</section>
		{/if}
	</div>
{/if}

<style>
	/* A shelf edge: labels side by side on one steel strip. */
	.shelf {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(9.25rem, 100%), 1fr));
		gap: 0.5rem;
	}
	@media (min-width: 768px) {
		.shelf {
			grid-template-columns: repeat(5, 1fr);
		}
	}
	.tag {
		display: flex;
		flex-direction: column;
		height: 100%;
		min-height: 8rem;
		padding: 0.625rem 0.75rem 0;
		border-radius: 4px;
		background: var(--label);
		color: var(--label-ink);
		overflow: clip;
	}
	.tag:hover {
		background: color-mix(in oklab, var(--label) 84%, white);
	}
	.foot {
		margin: 0.5rem -0.625rem 0.125rem;
		padding: 0.25rem 0.5rem;
		border-radius: 2px;
		background: var(--paper);
		color: var(--ink);
		font-size: 0.9375rem;
		margin-bottom: 0.1875rem;
		margin-inline: calc(-0.75rem + 3px);
	}
</style>
