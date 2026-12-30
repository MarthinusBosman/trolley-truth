<script lang="ts">
	import { dayYear, rand, shortDay, sizeText, unitName } from '#lib/i18n/format.ts';
	import type { ShrinkRow } from '@tt/shared/types';
	import { data, shrink } from '#lib/data.svelte.ts';
	import { tr } from '#lib/i18n/index.svelte.ts';
	import { oneBranch } from '#lib/branch.ts';
	import DataNote from '#lib/ui/DataNote.svelte';
	import Failed from '#lib/ui/Failed.svelte';
	import Head from '#lib/ui/Head.svelte';
	import Store from '#lib/ui/Store.svelte';
	let rows = $state.raw<ShrinkRow[] | null>(null);
	let failed = $state(false);
	let tries = $state(0);
	$effect(() => {
		void tries;
		if (!data.build) return;
		shrink().then((x) => { rows = x; failed = false; }, () => (failed = !rows));
	});
</script>

<Head title={tr().shrink.title} description={tr().shrink.description} path="/shrink" og="shrink" />
<DataNote loud />
<h1>{tr().shrink.h1}</h1>
<p class="mt-2 mb-5 max-w-prose text-muted">{tr().shrink.intro}{#if rows && oneBranch(rows.map((r) => r.store))}{' '}{tr().fresh.oneBranch}{/if}</p>
{#if data.status === 'failed' || failed}<Failed what="list" again={() => { tries++; if (data.status === 'failed') location.reload(); }} />
{:else if !rows}<div class="skeleton h-64" aria-hidden="true"></div>
{:else if !rows.length}
	<div class="sheet max-w-prose p-5"><h2>{tr().shrink.none}</h2><p class="mt-1 text-muted">{#if data.meta}{tr().shrink.since(dayYear(data.meta.historyFrom))}{/if} {tr().shrink.noneText}</p></div>
{:else}
	<ul class="grid gap-3">
		{#each rows as r (r.store + r.name + r.day)}
			{const max = $derived(r.fromQty)}
			<li class="sheet p-4">
				<div class="flex items-start justify-between gap-4">
					<div class="min-w-0"><h2 class="text-lg">{#if r.id}<a class="link" href="/product?id={r.id}">{r.name}</a>{:else}{r.name}{/if}</h2><p class="mt-0.5 text-[0.9375rem]"><Store id={r.store} /> <span class="text-muted">· {tr().shrink.from(shortDay(r.day, data.today))}</span></p></div>
					<p class="text-right"><span class="fig text-3xl leading-none {r.unitPct > 0 ? 'text-bad' : 'text-good'}">{r.unitPct > 0 ? '+' : '-'}{Math.abs(Math.round(r.unitPct))}%</span><span class="block text-sm text-muted">{unitName(r.unit === 'ml' ? 'per litre' : r.unit === 'g' ? 'per kg' : 'per item')}</span></p>
				</div>
				<dl class="mt-3 grid grid-cols-[3.5rem_minmax(0,1fr)] items-center gap-x-3 gap-y-1.5 text-[0.9375rem]">
					<dt class="text-muted">{tr().shrink.before}</dt><dd class="bar" style:--w="{100}%">{sizeText(r.fromQty, r.unit)}, {rand(r.fromPrice)}</dd>
					<dt class="text-muted">{tr().shrink.now}</dt><dd class="bar now" style:--w="{(r.toQty / max) * 100}%">{sizeText(r.toQty, r.unit)}, {rand(r.toPrice)}</dd>
				</dl>
			</li>
		{/each}
	</ul>
{/if}

<style>
	.bar {
		position: relative;
		padding: 0.25rem 0.625rem;
		font-weight: 650;
		background: linear-gradient(var(--line), var(--line)) 0 0 / var(--w) 100% no-repeat;
		border-radius: 2px;
	}
	.now {
		color: var(--label-ink);
		background-image: linear-gradient(var(--label), var(--label));
	}
</style>
