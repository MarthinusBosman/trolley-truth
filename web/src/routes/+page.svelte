<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { afterNavigate, goto } from '$app/navigation';
	import { rand } from '@tt/shared/format';
	import { cardName, data, search, shopper, storeName } from '#lib/data.svelte.ts';
	import type { Answer, Filters } from '#lib/model.ts';
	import { mine } from '#lib/store.svelte.ts';
	import { plural } from '#lib/words.ts';
	import DataNote from '#lib/ui/DataNote.svelte';
	import Failed from '#lib/ui/Failed.svelte';
	import FilterChips from '#lib/ui/FilterChips.svelte';
	import Front from '#lib/ui/Front.svelte';
	import Head from '#lib/ui/Head.svelte';
	import Icon from '#lib/ui/Icon.svelte';
	import ResultRow from '#lib/ui/ResultRow.svelte';
	import ShelfLabel from '#lib/ui/ShelfLabel.svelte';

	const PAGE = 40;
	let q = $state('');
	let filters = $state<Filters>({});
	let limit = $state(PAGE);
	let answer = $state.raw<Answer | null>(null);
	let broken = $state(false);
	let ready = $state(false);
	let slow = $state(false);
	let box: HTMLInputElement;

	/** The address bar holds the whole search, so it can be shared and Back works. */
	function fromAddress(url: URL) {
		q = url.searchParams.get('q') ?? '';
		const f: Filters = {};
		for (const [k, v] of url.searchParams) if (k !== 'q' && /^(type|size|brand|store|sort|a\.[\w-]+)$/.test(k)) (f[k] ??= []).push(v);
		filters = f;
		limit = PAGE;
	}
	const address = $derived.by(() => {
		const p = new URLSearchParams();
		if (q.trim()) p.set('q', q.trim());
		if (q.trim()) for (const [k, vs] of Object.entries(filters)) for (const v of vs) p.append(k, v);
		const s = p.toString();
		return s ? `/?${s}` : '/';
	});
	onMount(() => {
		// Anything typed before the app was ready wins over the address.
		const typed = box.value;
		fromAddress(new URL(location.href));
		if (typed) q = typed;
		ready = true;
		setTimeout(() => (slow = true), 3000);
		if (!q && matchMedia('(pointer: fine)').matches) box.focus();
	});
	afterNavigate((n) => {
		if (n.type !== 'enter' && n.to && n.to.url.pathname + n.to.url.search !== address) fromAddress(new URL(n.to.url));
	});

	let last = 0, busy = false;
	let next: (() => void) | null = null;
	$effect(() => {
		const text = q.trim(), f = $state.snapshot(filters), n = limit, who = shopper();
		void data.build; // new prices: ask again
		const mineNow = ++last;
		if (!ready || text.length < 2) {
			answer = null;
			return;
		}
		// One search at a time: on a slow phone only the newest text is worth waiting for.
		const run = () => {
			busy = true;
			search(text, f, who, n).then(
				(a) => { if (mineNow === last) { answer = a; broken = false; } },
				() => { if (mineNow === last) broken = true; }
			).finally(() => { busy = false; const go = next; next = null; go?.(); });
		};
		if (busy) next = run;
		else run();
	});
	let wait: ReturnType<typeof setTimeout>;
	$effect(() => {
		const to = address;
		if (!ready) return;
		clearTimeout(wait);
		wait = setTimeout(() => untrack(() => {
			if (location.pathname === '/' && location.pathname + location.search !== to) goto(to, { replace: true, shallow: true });
		}), 350);
		return () => clearTimeout(wait);
	});
	function typed(v: string) {
		q = v;
		filters = {};
		limit = PAGE;
	}
	function submit(e: SubmitEvent) {
		e.preventDefault();
		box.blur(); // puts the phone keyboard away
	}
	const spoken = $derived.by(() => {
		const w = answer?.winner, o = w?.offers[0];
		if (!answer) return '';
		if (answer.parts.length) return 'One thing at a time, please';
		if (!w || !o) return answer.total ? plural(answer.total, 'product') : 'Nothing found';
		return `${plural(answer.total, 'product')}. Best price ${answer.unitLabel}: ${rand((o.unitPrice ?? 0) * answer.factor)} at ${storeName(o.store)}`;
	});
	/** The best price for someone who has the card, said in words under the label. */
	const card = $derived.by(() => {
		const w = answer?.cardWinner, o = w?.offers[0];
		return w && o?.needs.card ? { row: w, offer: o, name: cardName(o.needs.card) } : null;
	});
	const TRY = ['whole milk', 'brown bread', 'eggs'];
</script>

<Head
	title={q.trim() ? `${q.trim()}: best price today` : 'Trolley Truth: what groceries really cost'}
	description="Type “whole milk” and see the cheapest price per litre across South African stores, with loyalty cards and multi-buys counted properly. Free, no ads, no account."
	path="/" og="home"
/>

<DataNote loud />
<h1 class={q.trim().length > 1 ? 'sr-only' : 'mb-4 max-w-xl'}>What do you want the best price for?</h1>
<form role="search" onsubmit={submit} class="relative mb-4" action="/">
	<Icon name="search" size={26} class="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2" />
	<input
		bind:this={box} value={q} oninput={(e) => typed(e.currentTarget.value)} name="q" type="search" enterkeyhint="search" autocomplete="off" autocapitalize="none" spellcheck="false"
		placeholder="whole milk" aria-label="What do you want the best price for?" class="big-search"
	/>
	{#if q}<button type="button" class="absolute top-1/2 right-2 grid size-11 -translate-y-1/2 place-items-center" aria-label="Clear the search" onclick={() => { typed(''); box.focus(); }}><Icon name="cross" /></button>{/if}
</form>
<p class="sr-only" role="status">{spoken}</p>

{#if q.trim().length < 2}
	<p class="-mt-1 mb-6 flex flex-wrap items-center gap-x-1 text-muted">Try
		{#each TRY as t (t)}<button class="min-h-11 px-1.5 font-semibold text-ink underline underline-offset-3" onclick={() => typed(t)}>{t}</button>{/each}
	</p>
{/if}

{#if data.status === 'failed'}
	<Failed />
{:else if q.trim().length < 2}
	{#if ready}<Front />{/if}
{:else if broken}
	<div class="sheet p-5"><h2>That search did not work</h2><p class="mt-1 text-muted">Please try other words. If it keeps happening, tell us on GitHub.</p></div>
{:else if !answer}
	<div class="grid gap-3" aria-hidden="true"><div class="skeleton h-64"></div>{#each { length: 5 } as _, i (i)}<div class="skeleton h-16"></div>{/each}</div>
	<p class="mt-3 text-center text-muted" role="status">{slow ? 'Still fetching. The first visit takes a moment; after that it is instant, even without signal.' : 'Getting today’s prices…'}</p>
{:else}
	{#if answer.facets.length || Object.values(filters).some((v) => v.length)}<div class="mb-4"><FilterChips facets={answer.facets} {filters} onchange={(f) => { filters = f; limit = PAGE; }} /></div>{/if}
	{#if answer.otherSize}<p class="mb-3 font-semibold">Nobody has {answer.otherSize} right now. This is the best price in other sizes.</p>{/if}
	{#if answer.missing.length}<p class="mb-3 font-semibold">Nothing here matches “{answer.missing.join(' ')}”. This is the closest we have.</p>{/if}
	{#if answer.winner}
		<div class="grid gap-3 {answer.small ? 'md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]' : ''}">
			<ShelfLabel wide={!answer.small} count={answer.count} row={answer.winner} factor={answer.factor} unitLabel={answer.unitLabel} title="Best price {answer.unitLabel}" />
			{#if answer.small}<ShelfLabel small row={answer.small} factor={answer.factor} unitLabel={answer.unitLabel} title="Best for one small pack" />{/if}
		</div>
		{#if card}<p class="mt-3">With the <strong>{card.name}</strong> it is cheaper: {rand((card.offer.unitPrice ?? 0) * answer.factor)} {answer.unitLabel} at {storeName(card.offer.store)}{#if card.offer.needs.buy && card.offer.needs.buy > 1}{' '}when you buy {card.offer.needs.buy}{/if}, <a class="link" href="/product?id={card.row.id}">{card.row.name}</a>. Have the card? <a class="link" href="/settings">Tick it</a>.</p>{/if}
	{/if}
	{#if answer.rows.length}
		<div class="mt-7 mb-2 flex flex-wrap items-baseline justify-between gap-x-4">
			<h2>{answer.reading ?? `Products with “${answer.q}”`}</h2>
			<p class="text-muted">{plural(answer.total, 'product')}, {filters.sort?.[0] === 'shelf' ? 'lowest shelf price first' : answer.winner ? `cheapest ${answer.unitLabel} first` : answer.mixed ? 'sorted by kind' : 'sizes not known'}</p>
		</div>
		<ol class="sheet">
			{#each answer.rows as row (row.id)}<ResultRow {row} factor={answer.factor} unitLabel={answer.unitLabel} showKind={answer.kinds > 1} />{/each}
		</ol>
		{#if answer.total > answer.rows.length}<button class="btn mt-3 w-full" onclick={() => (limit += 60)}>Show more ({answer.total - answer.rows.length} left)</button>{/if}
		{#if mine.prefs.stores.length}<p class="mt-3 text-sm text-muted">Only your {plural(mine.prefs.stores.length, 'store')}. <a class="link" href="/settings">Change stores</a></p>{/if}
	{:else if answer.parts.length}
		<div class="sheet p-5">
			<h2>One thing at a time, please</h2>
			<p class="mt-1 text-muted">Which one first?</p>
			<div class="mt-3 flex flex-wrap gap-2">{#each answer.parts as t (t)}<button class="chip" onclick={() => typed(t)}>{t}</button>{/each}</div>
		</div>
	{:else}
		<div class="sheet p-5">
			<h2>Nothing found for “{answer.q}”</h2>
			{#if Object.values(filters).some((v) => v.length)}
				<p class="mt-1 text-muted">Your filters may be too narrow.</p><button class="btn btn-main mt-3" onclick={() => (filters = {})}>Clear filters</button>
			{:else}
				<p class="mt-1 text-muted">Check the spelling or use a plainer word: “milk” instead of a brand name.{#if mine.prefs.stores.length}{' '}You are only looking in {plural(mine.prefs.stores.length, 'store')}.{/if}</p>
				{#if answer.tryThese.length}<div class="mt-3 flex flex-wrap gap-2">{#each answer.tryThese as t (t)}<button class="chip" onclick={() => typed(t)}>{t}</button>{/each}</div>{/if}
				{#if mine.prefs.stores.length}<button class="btn mt-3" onclick={() => mine.setPrefs({ stores: [] })}>Look in all stores</button>{/if}
			{/if}
		</div>
	{/if}
{/if}

<style>
	.big-search {
		width: 100%;
		height: 3.75rem;
		padding: 0 3.25rem;
		border: 2.5px solid var(--ink);
		border-radius: 5px;
		background: var(--paper);
		color: var(--ink);
		font-size: 1.375rem;
		font-weight: 600;
	}
	.big-search::placeholder {
		color: var(--muted);
		font-weight: 450;
	}
</style>
