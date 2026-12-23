<script lang="ts">
	import { rand, shortDay, sizeText } from '@tt/shared/format';
	import type { ShrinkRow } from '@tt/shared/types';
	import { data, shrink } from '#lib/data.svelte.ts';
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

<Head title="Shrinking packs: less for the same money" description="Packs that got smaller while the price stayed the same or went up, with the old and new size and what it really adds per kilogram or litre." path="/shrink" og="shrink" />
<DataNote loud />
<h1>Packs that got smaller</h1>
<p class="mt-2 mb-5 max-w-prose text-muted">Same shelf, same look, less inside. These are packs whose size went down while we were watching, and what that does to the price per kilogram or litre.</p>
{#if data.status === 'failed' || failed}<Failed what="list" again={() => { tries++; if (data.status === 'failed') location.reload(); }} />
{:else if !rows}<div class="skeleton h-64" aria-hidden="true"></div>
{:else if !rows.length}
	<div class="sheet max-w-prose p-5"><h2>None caught yet</h2><p class="mt-1 text-muted">{#if data.meta}We have watched pack sizes since {shortDay(data.meta.historyFrom)} {data.meta.historyFrom.slice(0, 4)}.{/if} When a pack gets smaller, it will be named here.</p></div>
{:else}
	<ul class="grid gap-3">
		{#each rows as r (r.store + r.name + r.day)}
			{const max = $derived(r.fromQty)}
			<li class="sheet p-4">
				<div class="flex items-start justify-between gap-4">
					<div class="min-w-0"><h2 class="text-lg">{#if r.id}<a class="link" href="/product?id={r.id}">{r.name}</a>{:else}{r.name}{/if}</h2><p class="mt-0.5 text-[0.9375rem]"><Store id={r.store} /> <span class="text-muted">· since {shortDay(r.day, data.today)}</span></p></div>
					<p class="text-right"><span class="fig text-3xl leading-none {r.unitPct > 0 ? 'text-bad' : 'text-good'}">{r.unitPct > 0 ? '+' : '-'}{Math.abs(Math.round(r.unitPct))}%</span><span class="block text-sm text-muted">{r.unit === 'ml' ? 'per litre' : r.unit === 'g' ? 'per kg' : 'per item'}</span></p>
				</div>
				<dl class="mt-3 grid grid-cols-[3.5rem_minmax(0,1fr)] items-center gap-x-3 gap-y-1.5 text-[0.9375rem]">
					<dt class="text-muted">Before</dt><dd class="bar" style:--w="{100}%">{sizeText(r.fromQty, r.unit)}, {rand(r.fromPrice)}</dd>
					<dt class="text-muted">Now</dt><dd class="bar now" style:--w="{(r.toQty / max) * 100}%">{sizeText(r.toQty, r.unit)}, {rand(r.toPrice)}</dd>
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
