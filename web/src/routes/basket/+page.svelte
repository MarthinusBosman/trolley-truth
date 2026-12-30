<script lang="ts">
	import { rankBasket } from '@tt/shared/optimise';
	import { oneBranch } from '#lib/branch.ts';
	import { rand, shortDay, sizeText } from '#lib/i18n/format.ts';
	import type { BasketFile } from '@tt/shared/types';
	import { basket, data, storeName } from '#lib/data.svelte.ts';
	import { tr } from '#lib/i18n/index.svelte.ts';
	import Rich from '#lib/i18n/Rich.svelte';
	import BasketWeeks from '#lib/history/BasketWeeks.svelte';
	import DataNote from '#lib/ui/DataNote.svelte';
	import Failed from '#lib/ui/Failed.svelte';
	import Head from '#lib/ui/Head.svelte';
	import Price from '#lib/ui/Price.svelte';
	import StepChart from '#lib/ui/StepChart.svelte';
	import Store from '#lib/ui/Store.svelte';

	let b = $state.raw<BasketFile | null>(null);
	let failed = $state(false);
	let tries = $state(0);
	$effect(() => {
		void tries;
		if (!data.build) return;
		basket().then((x) => { b = x; failed = false; }, () => (failed = !b));
	});
	const rank = $derived(b && b.days.length ? rankBasket(b) : null);
	const ranked = $derived(rank?.stores.filter((s) => s.ranked && s.total !== null) ?? []);
	const others = $derived(rank?.stores.filter((s) => !s.ranked) ?? []);
	const top = $derived(ranked[0]);
	const dearest = $derived(ranked.at(-1));
	/** The same staples on every day, so the line only moves when prices do. */
	const series = $derived.by(() => {
		if (!b || !rank) return [];
		const at = b.staples.flatMap((s, i) => (rank.compared.includes(s.name) ? [i] : []));
		return ranked.flatMap((r) => {
			const points: [string, number][] = [];
			let until = '';
			for (const d of b!.days) {
				const items = d.stores[r.store]?.items;
				if (!items || at.some((i) => items[i] == null)) continue;
				const sum = at.reduce((t, i) => t + items[i]!, 0);
				until = d.day;
				if (points.at(-1)?.[1] !== sum) points.push([d.day, sum]);
			}
			return points.length ? [{ id: r.store, name: storeName(r.store), colour: data.stores.find((s) => s.id === r.store)?.colour ?? '#777', points, until }] : [];
		});
	});
	const change = $derived(series.map((s) => ({ s, from: s.points[0]!, now: s.points.at(-1)![1] })));
	const stapleName = (s: BasketFile['staples'][number]) => { const own = tr().basket.names[s.key]; return own ? `${own}, ${sizeText(s.qty, s.unit)}` : s.name; };
	const moved = (c: (typeof change)[number]) => {
		const w = tr().basket, name = c.s.name, day = shortDay(c.from[0], data.today), by = rand(Math.abs(c.now - c.from[1]));
		return c.now === c.from[1] ? w.same(name, day) : c.now > c.from[1] ? w.more(name, by, day) : w.less(name, by, day);
	};
	const days = $derived(b?.days.length ?? 0);
	const latest = $derived(b?.days.at(-1));
</script>

<Head title={tr().basket.title} description={tr().basket.description} path="/basket" og="basket" />
<DataNote loud />
<h1>{tr().basket.h1}</h1>
<p class="mt-2 mb-5 max-w-prose text-muted">{tr().basket.intro}</p>

{#if data.status === 'failed' || failed}<Failed what="basket" again={() => { tries++; if (data.status === 'failed') location.reload(); }} />
{:else if !b}<div class="skeleton h-80" aria-hidden="true"></div>
{:else if !rank || !top}<div class="sheet p-5"><h2>{tr().basket.none}</h2><p class="mt-1 text-muted">{tr().basket.noneText}</p></div>
{:else}
	<div class={['grid grid-cols-[minmax(0,1fr)] items-start gap-6', days > 1 ? 'md:grid-cols-2' : 'max-w-xl']}>
		<section class="slip p-4 pb-7" aria-label={tr().basket.totals}>
			<ol>
				{#each ranked as s, i (s.store)}
					<li class="flex items-end py-1.5 {i === 0 ? '-mx-4 -mt-4 mb-2 bg-label px-4 pt-4 pb-3 text-label-ink' : ''}"><span class={i === 0 ? 'text-2xl' : 'text-lg'}><Store id={s.store} strong={i === 0} /></span><span class="leader" aria-hidden="true"></span><span class={i === 0 ? 'text-5xl leading-[0.85]' : 'text-2xl leading-none'}><Price cents={s.total!} raised={i === 0} /></span></li>
				{/each}
			</ol>
			<p class="mt-3 border-t-2 border-dashed border-edge pt-3">{#if dearest && dearest !== top}<Rich text={tr().basket.cheaper} values={{ a: storeName(top.store), b: storeName(dearest.store), price: rand(dearest.total! - top.total!), n: String(rank.compared.length) }} />{/if} {tr().basket.prices(shortDay(data.seen && data.seen < rank.day ? data.seen : rank.day, data.today))}{#if oneBranch(ranked.map((s) => s.store))}{' '}{tr().fresh.oneBranch}{/if}</p>
			{#if others.length}<p class="mt-2 text-[0.9375rem] text-muted">{tr().basket.left(others.map((o) => tr().basket.missing(storeName(o.store), o.missing.length)).join(', '))}</p>{/if}
		</section>
		<!-- One day of prices would only repeat the slip above. -->
		{#if days > 1}<section aria-labelledby="time">
			<h2 id="time" class="mb-2">{tr().basket.time}</h2>
			<div class="sheet p-4">
				<StepChart {series} label={tr().basket.chart(change.map((c) => tr().basket.now(c.s.name, rand(c.now))).join('. '))} />
				{#if days > 20}
					<ul class="mt-3 border-t border-line pt-3 text-[0.9375rem]">{#each change as c (c.s.id)}<li>{moved(c)}</li>{/each}</ul>
				{:else}<p class="mt-3 border-t border-line pt-3 text-[0.9375rem] text-muted">{tr().basket.days(days)}</p>{/if}
			</div>
		</section>{/if}
	</div>
	<BasketWeeks file={b} />
	{#if latest}
		<div class="mt-9">
			<h2 id="inside" class="mb-2">{tr().basket.inside}</h2>
			<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
			<div class="sheet overflow-x-auto" tabindex="0" role="region" aria-labelledby="inside">
				<table class="w-full text-right">
					<thead><tr><th scope="col" class="stick text-left">{tr().basket.basic}</th>{#each ranked as s (s.store)}<th scope="col">{storeName(s.store)}</th>{/each}</tr></thead>
					<tbody>
						{#each b.staples as st, i (st.key)}
							{const vals = $derived(ranked.map((s) => latest.stores[s.store]?.items[i] ?? null))}
							{const low = $derived(Math.min(...vals.filter((v) => v !== null)))}
							<tr><th scope="row" class="stick text-left font-semibold">{stapleName(st)}{#if !rank.compared.includes(st.name)}<span class="block text-sm font-normal text-muted">{tr().basket.notIn}</span>{/if}</th>
								{#each vals as v, n (n)}<td>{#if v === null}<span class="text-muted">{tr().basket.noPrice}</span>{:else if v === low}<b class="rounded-[3px] bg-label px-1 text-label-ink">{rand(v)}</b>{:else}{rand(v)}{/if}</td>{/each}</tr>
						{/each}
					</tbody>
				</table>
			</div>
			<p class="mt-2 text-sm text-muted">{tr().basket.yellow}</p>
		</div>
	{/if}
{/if}

<style>
	th,
	td {
		padding: 0.5rem 0.75rem;
		border-top: 1px solid var(--line);
		vertical-align: top;
		line-height: 1.25;
	}
	thead th {
		border-top: 0;
		font-weight: 700;
		vertical-align: bottom;
	}
	.stick {
		position: sticky;
		left: 0;
		min-width: 8.5rem;
		background: var(--paper);
	}
</style>
