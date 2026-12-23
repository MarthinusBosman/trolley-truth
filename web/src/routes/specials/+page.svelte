<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { rand, shortDay } from '@tt/shared/format';
	import type { SpecialRow, Verdict as V } from '@tt/shared/types';
	import { cardName, data, shopper, specials, typeAisles } from '#lib/data.svelte.ts';
	import { mine } from '#lib/store.svelte.ts';
	import { plural } from '#lib/words.ts';
	import DataNote from '#lib/ui/DataNote.svelte';
	import Failed from '#lib/ui/Failed.svelte';
	import Head from '#lib/ui/Head.svelte';
	import Icon from '#lib/ui/Icon.svelte';
	import Needs from '#lib/ui/Needs.svelte';
	import Price from '#lib/ui/Price.svelte';
	import Store from '#lib/ui/Store.svelte';
	import Verdict, { VERDICTS } from '#lib/ui/Verdict.svelte';
	import { aisleIcon } from '#lib/ui/icons.ts';

	let all = $state.raw<SpecialRow[] | null>(null);
	let aisles = $state.raw<Record<string, string>>({});
	let failed = $state(false);
	let tries = $state(0);
	let verdict = $state<V | ''>('');
	let store = $state('');
	let aisle = $state('');
	let limit = $state(50);
	let mounted = $state(false);
	onMount(() => {
		const p = new URL(location.href).searchParams;
		const v = p.get('verdict');
		if (v && v in VERDICTS) verdict = v as V;
		store = p.get('store') ?? '';
		aisle = p.get('aisle') ?? '';
		mounted = true;
	});
	$effect(() => {
		void tries;
		if (!data.build) return;
		specials().then((s) => { all = s; failed = false; }, () => (failed = !all));
		typeAisles().then((a) => (aisles = a)).catch(() => {});
	});
	$effect(() => {
		if (!mounted) return;
		const p = new URLSearchParams(Object.entries({ verdict, store, aisle }).filter(([, v]) => v));
		goto(p.size ? `/specials?${p}` : '/specials', { replace: true, shallow: true });
	});
	const who = $derived(shopper());
	const aisleOf = (s: SpecialRow) => aisles[s.type ?? ''] ?? 'Other';
	const mineOnly = $derived((all ?? []).filter((s) => (!who.stores.length || who.stores.includes(s.store))));
	const near = $derived(mineOnly.filter((s) => (!store || s.store === store) && (!aisle || aisleOf(s) === aisle)));
	const rows = $derived(near.filter((s) => !verdict || s.truth.verdict === verdict));
	const count = (v: V) => near.filter((s) => s.truth.verdict === v).length;
	const stores = $derived(data.stores.filter((s) => mineOnly.some((x) => x.store === s.id)));
	const aisleNames = $derived([...new Set(mineOnly.map(aisleOf))].sort());
	const each = (s: SpecialRow) => (s.deal ? Math.min(s.price, s.deal.total / s.deal.n) : s.price);
	const unitWords = { ml: 'per litre', g: 'per kg', each: 'per item' };
</script>

<Head title="Specials: which ones are real" description="Every special we can find, ranked by what you really save. Real savings, tiny ones and fake ones, each with the evidence." path="/specials" og="specials" />
<DataNote loud />
<h1>Which specials are real?</h1>
<p class="mt-2 mb-5 max-w-prose text-muted">{data.young ? 'Ranked by what the store says you save, for now. Once we have watched long enough, we compare each special with the prices we saw before it started.' : 'Ranked by what you really save, not by what the sign says. We compare each special with the prices we saw before it started.'}</p>

{#if data.status === 'failed' || failed}<Failed what="specials" again={() => { tries++; if (data.status === 'failed') location.reload(); }} />
{:else if !all}<div aria-hidden="true" class="grid gap-2">{#each { length: 7 } as _, i (i)}<div class="skeleton h-20"></div>{/each}</div>
{:else}
	{#if data.young && data.meta}<p class="mb-5 max-w-prose rounded bg-info-bg px-4 py-3 text-info">We have watched prices since {shortDay(data.meta.historyFrom)} {data.meta.historyFrom.slice(0, 4)}. We only call a special real or fake after 21 days of prices from before it, so most still say “Still checking”.</p>{/if}
	<div class="-mx-4 md:mx-0"><div class="rail-scroll px-4 md:flex-wrap md:overflow-visible md:px-0" role="group" aria-label="Show">
		<button class="chip" aria-pressed={verdict === ''} onclick={() => (verdict = '')}>All <span class="text-sm opacity-75">{near.length}</span></button>
		{#each Object.entries(VERDICTS) as [v, x] (v)}
			{const n = $derived(count(v as V))}
			{#if n || verdict === v}<button class="chip" aria-pressed={verdict === v} onclick={() => { verdict = verdict === v ? '' : (v as V); limit = 50; }}><Icon name={x.icon} size={16} />{x.name} <span class="text-sm opacity-75">{n}</span></button>{/if}
		{/each}
	</div></div>
	<div class="mt-3 mb-3 grid grid-cols-2 gap-2 sm:flex">
		<select class="field sm:w-52" bind:value={store} aria-label="Store"><option value="">All my stores</option>{#each stores as s (s.id)}<option value={s.id}>{s.name}</option>{/each}</select>
		<select class="field sm:w-52" bind:value={aisle} aria-label="Aisle"><option value="">All aisles</option>{#each aisleNames as a (a)}<option value={a}>{a}</option>{/each}</select>
	</div>
	<p class="mb-2 text-muted" role="status">{plural(rows.length, 'special')}{verdict ? `. ${VERDICTS[verdict].help}` : ''}</p>
	{#if rows.length}
		<ol class="sheet divide-y divide-line">
			{#each rows.slice(0, limit) as s (s.id + s.store)}
				<li class="relative grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 px-4 py-3 hover:bg-sunk sm:grid-cols-[2rem_minmax(0,1fr)_auto] sm:grid-rows-[auto_1fr]">
					<Icon name={aisleIcon(aisleOf(s))} size={26} class="mt-0.5 hidden text-muted sm:block" />
					<div class="min-w-0">
						<a class="leading-tight font-[650] after:absolute after:inset-0 hover:underline" href="/product?id={s.id}">{s.name}</a>
						<p class="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[0.9375rem]"><Store id={s.store} /><Verdict verdict={s.truth.verdict} />{#if s.ends}<span class="text-muted">ends {shortDay(s.ends, data.today)}</span>{/if}</p>
					</div>
					<div class="text-right sm:row-span-2">
						<p class="text-[1.875rem] leading-none"><Price cents={each(s)} /></p>
						<Needs needs={{ card: s.card, buy: s.deal && s.deal.n > 1 ? s.deal.n : null }} class="block max-w-32 text-sm leading-tight" />
						{#if s.savePct > 0 && s.truth.verdict !== 'fake'}<p class="mt-1 font-bold {s.truth.verdict === 'genuine' ? 'text-good' : 'text-muted'}">{Math.round(s.savePct)}% off</p>{#if s.truth.verdict === 'watching'}<p class="text-sm text-muted">says the store</p>{/if}{/if}
						{#if s.was && s.was > s.price}<p class="text-sm text-muted">sign says was {rand(s.was)}</p>{/if}
						{#if s.unitPrice && s.unit}<p class="text-sm text-muted">{rand(s.unitPrice)} {unitWords[s.unit]}</p>{/if}
					</div>
					<div class="col-span-full sm:col-span-1 sm:col-start-2 sm:row-start-2">
						<p class="mt-1 max-w-prose text-[0.9375rem] leading-snug text-muted">{s.truth.why}</p>
						{#if s.card && !mine.prefs.cards.includes(s.card)}<p class="mt-0.5 text-[0.9375rem] font-semibold">You need the {cardName(s.card)}</p>{/if}
					</div>
				</li>
			{/each}
		</ol>
		{#if rows.length > limit}<button class="btn mt-3 w-full" onclick={() => (limit += 100)}>Show more ({rows.length - limit} left)</button>{/if}
	{:else}
		<div class="sheet p-5"><h2>No specials like that today</h2><button class="btn mt-3" onclick={() => { verdict = ''; store = ''; aisle = ''; }}>Show all specials</button></div>
	{/if}
{/if}
