<script lang="ts">
	import { onMount } from 'svelte';
	import { afterNavigate, goto } from '$app/navigation';
	import { readBarcode } from '@tt/shared/shelf/barcode';
	import { data, rowsById } from '#lib/data.svelte.ts';
	import { tr } from '#lib/i18n/index.svelte.ts';
	import { nowId } from '#lib/store.svelte.ts';
	import { barcodes } from '#lib/scan/barcodes.ts';
	import Compare from '#lib/scan/Compare.svelte';
	import Found from '#lib/scan/Found.svelte';
	import Scanner from '#lib/scan/Scanner.svelte';
	import TypeIt, { type Start } from '#lib/scan/TypeIt.svelte';
	import DataNote from '#lib/ui/DataNote.svelte';
	import Failed from '#lib/ui/Failed.svelte';
	import Head from '#lib/ui/Head.svelte';
	import Icon from '#lib/ui/Icon.svelte';

	type View = 'scan' | 'type' | 'compare';
	const VIEWS: View[] = ['scan', 'type', 'compare'];
	let view = $state<View>('scan');
	let id = $state<number | null>(null);
	/** Other products with the same barcode. */
	let twins = $state.raw<number[]>([]);
	let lost = $state<{ code: string; why: 'unknown' | 'shop' | 'wrong' | 'offline' | 'gone' } | null>(null);
	let looking = $state(false);
	let start = $state.raw<Start>({});
	let ready = $state(false);

	/** The address says which part is open, so Back works and a result can be shared. */
	function fromAddress() {
		const p = new URL(location.href).searchParams, v = p.get('view'), n = Number(p.get('id'));
		view = v === 'type' || v === 'compare' ? v : 'scan';
		id = view === 'scan' && Number.isInteger(n) && n > 0 ? n : null;
	}
	onMount(() => { fromAddress(); ready = true; });
	afterNavigate((n) => { if (n.type !== 'enter') fromAddress(); });
	$effect(() => { if (data.build && id !== null && nowId(id) !== id) id = nowId(id); }); // an old link
	$effect(() => {
		// Fetched as soon as the page is open, so the next scan works between the shelves without signal.
		if (data.build) barcodes(data.build).catch(() => {});
	});

	function show(v: View, s: Start = {}) {
		start = s;
		view = v;
		id = null;
		lost = null;
		goto(v === 'scan' ? '/scan' : `/scan?view=${v}`, { shallow: true });
	}
	function open(product: number, more: number[] = []) {
		id = product;
		twins = more;
		lost = null;
		goto(`/scan?id=${product}`, { shallow: true });
		scrollTo({ top: 0 });
	}
	async function code(raw: string) {
		lost = null;
		const r = readBarcode(raw);
		if (!r.ok) { lost = { code: raw, why: r.why === 'shop' ? 'shop' : 'wrong' }; return; }
		looking = true;
		try {
			const ids = (await barcodes(data.build)).find(r.code);
			// Two products with one barcode: start with the one most shops have in stock.
			const sold = ids.length > 1 ? new Map((await rowsById(ids, { stores: [], cards: [] })).map((x) => [x.id, x.offers.filter((o) => o.inStock && !o.stale).length])) : null;
			const [first, ...rest] = sold ? ids.sort((a, b) => (sold.get(b) ?? 0) - (sold.get(a) ?? 0)) : ids;
			if (first) open(first, rest);
			else lost = { code: raw, why: 'unknown' };
		} catch {
			lost = { code: raw, why: 'offline' };
		} finally {
			looking = false;
		}
	}
</script>

<svelte:window onpopstate={fromAddress} />
<Head title={tr().scan.title} description={tr().scan.description} path="/scan" og="scan" />
<DataNote loud />
<h1>{tr().scan.h1}</h1>
<div class="mt-4 mb-4 flex flex-wrap gap-2" role="group" aria-label={tr().scan.what}>
	{#each VIEWS as v (v)}<button class="chip" aria-pressed={view === v} onclick={() => show(v)}>{tr().scan.views[v]}</button>{/each}
</div>

<div class={{ 'max-w-2xl': view !== 'compare' }}>
	{#if !ready}<div class="skeleton h-56" aria-hidden="true"></div>
	{:else if view === 'compare'}<Compare {start} oncheck={(s) => show('type', s)} />
	{:else if data.status === 'failed'}
		<Failed />
		<button class="btn mt-3" onclick={() => show('compare')}>{tr().scan.without}</button>
	{:else if view === 'type'}<TypeIt {start} oncompare={(s) => show('compare', s)} />
	{:else if id !== null}
		{#key id}<Found {id} others={twins} onother={(n) => open(n, [id!, ...twins.filter((t) => t !== n)])} onagain={() => show('scan')} onmissing={() => { id = null; lost = { code: '', why: 'gone' }; }} />{/key}
	{:else}
		{#if lost}
			<div class="sheet mb-4 p-4" role="alert">
				<h2>{tr().scan.lost[lost.why][0]}</h2>
				<p class="mt-1 text-muted">{tr().scan.lost[lost.why][1]}</p>
				{#if lost.code}<p class="mt-1 text-sm text-muted">{tr().scan.barcode(lost.code)}</p>{/if}
				<button class="btn btn-main mt-3" onclick={() => show('type')}>{tr().scan.typePrice}</button>
			</div>
		{/if}
		{#if looking}<p class="mb-4 flex items-center gap-2 font-semibold" role="status"><Icon name="clock" />{tr().scan.looking}</p>{/if}
		<Scanner oncode={code} ontype={() => show('type')} />
		<p class="mt-4 text-[0.9375rem] text-muted">{tr().scan.note}</p>
	{/if}
</div>
