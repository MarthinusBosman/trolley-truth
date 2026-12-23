<script lang="ts">
	import { rankBasket } from '@tt/shared/optimise';
	import { rand, shortDay } from '@tt/shared/format';
	import type { BasketFile } from '@tt/shared/types';
	import { basket, data, storeName } from '#lib/data.svelte.ts';
	import { plural } from '#lib/words.ts';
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
	const days = $derived(b?.days.length ?? 0);
	const latest = $derived(b?.days.at(-1));
</script>

<Head title="The staple basket: which store is cheapest?" description="The same basic groceries priced at every store: maize meal, bread, milk, eggs, oil and more. See which store is cheapest and how food prices move." path="/basket" og="basket" />
<DataNote loud />
<h1>Which store is cheapest for the basics?</h1>
<p class="mt-2 mb-5 max-w-prose text-muted">We price the same basic groceries at every store, from our last visit to each. Only things that every store here sells are added up, so the totals are fair.</p>

{#if data.status === 'failed' || failed}<Failed what="basket" again={() => { tries++; if (data.status === 'failed') location.reload(); }} />
{:else if !b}<div class="skeleton h-80" aria-hidden="true"></div>
{:else if !rank || !top}<div class="sheet p-5"><h2>No basket yet</h2><p class="mt-1 text-muted">We need more of the basics at more stores before a fair total is possible.</p></div>
{:else}
	<div class={['grid grid-cols-[minmax(0,1fr)] items-start gap-6', days > 1 ? 'md:grid-cols-2' : 'max-w-xl']}>
		<section class="slip p-4 pb-7" aria-label="Totals per store">
			<ol>
				{#each ranked as s, i (s.store)}
					<li class="flex items-end py-1.5 {i === 0 ? '-mx-4 -mt-4 mb-2 bg-label px-4 pt-4 pb-3 text-label-ink' : ''}"><span class={i === 0 ? 'text-2xl' : 'text-lg'}><Store id={s.store} strong={i === 0} /></span><span class="leader" aria-hidden="true"></span><span class={i === 0 ? 'text-5xl leading-[0.85]' : 'text-2xl leading-none'}><Price cents={s.total!} raised={i === 0} /></span></li>
				{/each}
			</ol>
			<p class="mt-3 border-t-2 border-dashed border-edge pt-3">{#if dearest && dearest !== top}{storeName(top.store)} is <b>{rand(dearest.total! - top.total!)}</b> cheaper than {storeName(dearest.store)} for these {rank.compared.length} things.{/if} Prices of {shortDay(rank.day, data.today)}, scaled to the same size, without loyalty cards.</p>
			{#if others.length}<p class="mt-2 text-[0.9375rem] text-muted">Left out because they lack too many of the basics: {others.map((o) => `${storeName(o.store)} (${plural(o.missing.length, 'thing')} missing)`).join(', ')}.</p>{/if}
		</section>
		<!-- One day of prices would only repeat the slip above. -->
		{#if days > 1}<section aria-labelledby="time">
			<h2 id="time" class="mb-2">The basket over time</h2>
			<div class="sheet p-4">
				<StepChart {series} label="Basket total per store over time. {change.map((c) => `${c.s.name}: now ${rand(c.now)}`).join('. ')}." />
				{#if days > 20}
					<ul class="mt-3 border-t border-line pt-3 text-[0.9375rem]">{#each change as c (c.s.id)}<li>{c.s.name}: {c.now === c.from[1] ? 'no change' : `${rand(Math.abs(c.now - c.from[1]))} ${c.now > c.from[1] ? 'more' : 'less'}`} than on {shortDay(c.from[0], data.today)}</li>{/each}</ul>
				{:else}<p class="mt-3 border-t border-line pt-3 text-[0.9375rem] text-muted">{plural(days, 'day')} of prices so far. Food inflation shows up over months, so come back.</p>{/if}
			</div>
		</section>{/if}
	</div>
	{#if latest}
		<section class="mt-9" aria-labelledby="inside">
			<h2 id="inside" class="mb-2">What is in the basket</h2>
			<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
			<div class="sheet overflow-x-auto" tabindex="0" role="region" aria-labelledby="inside">
				<table class="w-full text-right">
					<thead><tr><th scope="col" class="stick text-left">Basic</th>{#each ranked as s (s.store)}<th scope="col">{storeName(s.store)}</th>{/each}</tr></thead>
					<tbody>
						{#each b.staples as st, i (st.key)}
							{const vals = $derived(ranked.map((s) => latest.stores[s.store]?.items[i] ?? null))}
							{const low = $derived(Math.min(...vals.filter((v) => v !== null)))}
							<tr><th scope="row" class="stick text-left font-semibold">{st.name}{#if !rank.compared.includes(st.name)}<span class="block text-sm font-normal text-muted">not in the total</span>{/if}</th>
								{#each vals as v, n (n)}<td>{#if v === null}<span class="text-muted">none</span>{:else if v === low}<b class="rounded-[3px] bg-label px-1 text-label-ink">{rand(v)}</b>{:else}{rand(v)}{/if}</td>{/each}</tr>
						{/each}
					</tbody>
				</table>
			</div>
			<p class="mt-2 text-sm text-muted">The lowest price in each row is on yellow.</p>
		</section>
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
