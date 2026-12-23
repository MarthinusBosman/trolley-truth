<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { afterNavigate, goto } from '$app/navigation';
	import { rand } from '#lib/i18n/format.ts';
	import { cardName, data, search, shopper, storeName } from '#lib/data.svelte.ts';
	import { lang, tr } from '#lib/i18n/index.svelte.ts';
	import Rich from '#lib/i18n/Rich.svelte';
	import type { Answer, Filters } from '#lib/model.ts';
	import { mine } from '#lib/store.svelte.ts';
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
		document.documentElement.removeAttribute('data-q');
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
		void lang(); // read here too: a search that waits its turn below is not followed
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
		if (answer.parts.length) return tr().home.oneThing;
		if (!w || !o) return answer.total ? tr().home.products(answer.total) : tr().home.nothing;
		return tr().home.spoken(tr().home.products(answer.total), answer.unitLabel, rand((o.unitPrice ?? 0) * answer.factor), storeName(o.store));
	});
	/** The best price for someone who has the card, said in words under the label. */
	const card = $derived.by(() => {
		const w = answer?.cardWinner, o = w?.offers[0];
		return w && o?.needs.card ? { row: w, offer: o, name: cardName(o.needs.card) } : null;
	});
</script>

<Head
	title={q.trim() ? tr().home.titleFor(q.trim()) : tr().home.title}
	description={tr().home.description}
	path="/" og="home"
	facts={[{ '@type': 'WebSite', name: 'Trolley Truth', url: 'https://trolleytruth.pages.dev/', description: tr().home.description, inLanguage: ['en-ZA', 'af-ZA'] }]}
/>

<DataNote loud />
<h1 class={q.trim().length > 1 ? 'sr-only' : 'mb-4 max-w-xl'}>{tr().home.ask}</h1>
<form role="search" onsubmit={submit} class="relative mb-4" action="/">
	<Icon name="search" size={26} class="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2" />
	<input
		bind:this={box} value={q} oninput={(e) => typed(e.currentTarget.value)} name="q" type="search" enterkeyhint="search" autocomplete="off" autocapitalize="none" spellcheck="false"
		placeholder={tr().home.placeholder} aria-label={tr().home.ask} class="big-search"
	/>
	{#if q}<button type="button" class="absolute top-1/2 right-2 grid size-11 -translate-y-1/2 place-items-center" aria-label={tr().home.clear} onclick={() => { typed(''); box.focus(); }}><Icon name="cross" /></button>{/if}
</form>
<p class="sr-only" role="status">{spoken}</p>

{#if q.trim().length < 2}
	<p class="-mt-1 mb-6 flex flex-wrap items-center gap-x-1 text-muted">{tr().home.try}
		{#each tr().home.examples as t (t)}<button class="min-h-11 px-1.5 font-semibold text-ink underline underline-offset-3" onclick={() => typed(t)}>{t}</button>{/each}
	</p>
{/if}

{#if data.status === 'failed'}
	<Failed />
{:else if q.trim().length < 2}
	<div class="front"><Front /></div>
{:else if broken}
	<div class="sheet p-5"><h2>{tr().home.broken}</h2><p class="mt-1 text-muted">{tr().home.brokenText}</p></div>
{:else if !answer}
	<div class="grid gap-3" aria-hidden="true"><div class="skeleton h-64"></div>{#each { length: 5 } as _, i (i)}<div class="skeleton h-16"></div>{/each}</div>
	<p class="mt-3 text-center text-muted" role="status">{slow ? tr().home.slow : tr().home.getting}</p>
{:else}
	{#if answer.facets.length || Object.values(filters).some((v) => v.length)}<div class="mb-4"><FilterChips facets={answer.facets} {filters} onchange={(f) => { filters = f; limit = PAGE; }} /></div>{/if}
	{#if answer.otherSize}<p class="mb-3 font-semibold">{tr().home.otherSize(answer.otherSize)}</p>{/if}
	{#if answer.missing.length}<p class="mb-3 font-semibold">{tr().home.missing(answer.missing.join(' '))}</p>{/if}
	{#if answer.winner}
		<div class="grid gap-3 {answer.small ? 'md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]' : ''}">
			<ShelfLabel wide={!answer.small} count={answer.count} row={answer.winner} factor={answer.factor} unitLabel={answer.unitLabel} title={tr().home.best(answer.unitLabel)} />
			{#if answer.small}<ShelfLabel small row={answer.small} factor={answer.factor} unitLabel={answer.unitLabel} title={tr().home.small} />{/if}
		</div>
		{#if card}<p class="mt-3"><Rich text={tr().home.withCard} values={{ card: card.name, price: `${rand((card.offer.unitPrice ?? 0) * answer.factor)} ${answer.unitLabel}`, buy: card.offer.needs.buy && card.offer.needs.buy > 1 ? ` ${tr().needs.buy(card.offer.needs.buy)}` : '' }} stores={{ store: card.offer.store }} /> <a class="link" href="/product?id={card.row.id}">{card.row.name}</a>. <Rich text={tr().home.haveCard} /></p>{/if}
	{/if}
	{#if answer.rows.length}
		<div class="mt-7 mb-2 flex flex-wrap items-baseline justify-between gap-x-4">
			<h2>{answer.reading ?? tr().home.with(answer.q)}</h2>
			<p class="text-muted">{tr().home.products(answer.total)}, {filters.sort?.[0] === 'shelf' ? tr().home.byShelf : answer.winner ? tr().home.byUnit(answer.unitLabel) : answer.mixed ? tr().home.byKind : tr().home.noSizes}</p>
		</div>
		<ol class="sheet">
			{#each answer.rows as row (row.id)}<ResultRow {row} factor={answer.factor} unitLabel={answer.unitLabel} showKind={answer.kinds > 1} />{/each}
		</ol>
		{#if answer.total > answer.rows.length}<button class="btn mt-3 w-full" onclick={() => (limit += 60)}>{tr().home.more(answer.total - answer.rows.length)}</button>{/if}
		{#if mine.prefs.stores.length}<p class="mt-3 text-sm text-muted">{tr().home.onlyMine(mine.prefs.stores.length)} <a class="link" href="/settings">{tr().home.change}</a></p>{/if}
	{:else if answer.parts.length}
		<div class="sheet p-5">
			<h2>{tr().home.oneThing}</h2>
			<p class="mt-1 text-muted">{tr().home.whichFirst}</p>
			<div class="mt-3 flex flex-wrap gap-2">{#each answer.parts as x (x)}<button class="chip" onclick={() => typed(x)}>{x}</button>{/each}</div>
		</div>
	{:else}
		<div class="sheet p-5">
			<h2>{tr().home.nothingFor(answer.q)}</h2>
			{#if Object.values(filters).some((v) => v.length)}
				<p class="mt-1 text-muted">{tr().home.narrow}</p><button class="btn btn-main mt-3" onclick={() => (filters = {})}>{tr().home.clearFilters}</button>
			{:else}
				<p class="mt-1 text-muted">{tr().home.spelling}{#if mine.prefs.stores.length}{' '}{tr().home.onlyIn(mine.prefs.stores.length)}{/if}</p>
				{#if answer.tryThese.length}<div class="mt-3 flex flex-wrap gap-2">{#each answer.tryThese as t (t)}<button class="chip" onclick={() => typed(t)}>{t}</button>{/each}</div>{/if}
				{#if mine.prefs.stores.length}<button class="btn mt-3" onclick={() => mine.setPrefs({ stores: [] })}>{tr().home.allStores}</button>{/if}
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
