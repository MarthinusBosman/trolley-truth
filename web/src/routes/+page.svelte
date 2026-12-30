<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { afterNavigate, beforeNavigate, goto } from '$app/navigation';
	import { decimals, rand } from '#lib/i18n/format.ts';
	import { lang, tr } from '#lib/i18n/index.svelte.ts';
	import Rich from '#lib/i18n/Rich.svelte';
	import { oneBranch } from '#lib/branch.ts';
	import { cardName, data, search, shopper, storeName } from '#lib/data.svelte.ts';
	import { FRONT } from '#lib/front.ts';
	import type { Answer, Filters } from '#lib/model.ts';
	import { mine } from '#lib/store.svelte.ts';
	import { forSize } from '#lib/words.ts';
	import AnswerTicket from '#lib/ui/Answer.svelte';
	import DataNote from '#lib/ui/DataNote.svelte';
	import Failed from '#lib/ui/Failed.svelte';
	import FilterChips from '#lib/ui/FilterChips.svelte';
	import Head from '#lib/ui/Head.svelte';
	import Home from '#lib/ui/Home.svelte';
	import Icon from '#lib/ui/Icon.svelte';
	import Needs from '#lib/ui/Needs.svelte';
	import PriceRow from '#lib/ui/PriceRow.svelte';
	import Store from '#lib/ui/Store.svelte';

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
		setTimeout(() => (slow = true), 8000);
		if (!q && matchMedia('(pointer: fine)').matches) box.focus();
	});
	afterNavigate((n) => {
		// From the address bar: after Back, `n.to` is the page as it was opened, without what was typed there since.
		if (n.type !== 'enter' && n.to?.url.pathname === '/' && location.pathname + location.search !== address) fromAddress(new URL(location.href));
	});

	let last = 0, turn = 0, busy = false;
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
		// One search at a time: on a slow phone only the newest text is worth waiting for. One that waits for prices holds up nobody.
		const run = () => {
			busy = true;
			const done = () => { if (turn !== mineNow) return; busy = false; const go = next; next = null; go?.(); };
			turn = mineNow;
			search(text, f, who, n, done).then(
				(a) => { if (mineNow === last) { answer = a; broken = false; } },
				() => { if (mineNow === last) broken = true; }
			).finally(done);
		};
		if (busy) next = run;
		else run();
	});
	/** Somebody tapped a link: a late change of the address would cancel that and leave them here. */
	let leaving = false;
	/** A step of its own is being opened (`choose`): on a slow phone that takes longer than the wait below, which would then write the answer over the question. */
	let stepping = false;
	let wait: ReturnType<typeof setTimeout>;
	beforeNavigate(({ to, type }) => {
		leaving = !!to && to.url.pathname !== '/';
		if (type === 'popstate') clearTimeout(wait); // the address is the older one already; what waits belongs to the page we came from
	});
	$effect(() => {
		const to = address;
		if (!ready) return;
		clearTimeout(wait);
		wait = setTimeout(() => untrack(() => {
			if (!leaving && !stepping && location.pathname === '/' && location.pathname + location.search !== to) goto(to, { replace: true, shallow: true });
		}), 350);
		return () => clearTimeout(wait);
	});
	function typed(v: string) {
		q = v;
		filters = {};
		limit = PAGE;
	}
	/** One of the kinds under "Which one?": its button is gone after this. A step of its own, so that Back returns to the question. A phone would show its keyboard over the answer. */
	async function choose(v: string) {
		clearTimeout(wait);
		stepping = true;
		try {
			if (location.pathname + location.search !== address) await goto(address, { replace: true, shallow: true }); // typed a moment ago
			typed(v);
			await goto(address);
		} finally { stepping = false; }
		if (matchMedia('(pointer: fine)').matches) box.focus();
		else window.scrollTo(0, 0);
	}
	function submit(e: SubmitEvent) {
		e.preventDefault();
		box.blur(); // puts the phone keyboard away
	}
	const spoken = $derived.by(() => {
		const w = answer?.winner, o = w?.offers[0];
		if (!answer) return '';
		if (answer.parts.length) return tr().home.oneThing;
		if (answer.ask.length) return tr().home.spokenAsk(answer.ask.map((c) => c.label).join(', '));
		if (!w || !o) return answer.total ? tr().home.products(answer.total) : tr().home.nothing;
		return tr().home.spoken(tr().home.products(answer.total), answer.unitLabel, rand((o.unitPrice ?? 0) * answer.factor), storeName(o.store));
	});
	/** The best price for someone who has the card, said in words under the ticket. */
	const card = $derived.by(() => {
		const w = answer?.cardWinner, o = w?.offers[0];
		return w && o?.needs.card ? { row: w, offer: o, name: cardName(o.needs.card) } : null;
	});
	const asking = $derived(q.trim().length > 1);
	const filtered = $derived(Object.values(filters).some((v) => v.length));
	const lookedIn = $derived(filters.store?.length ? filters.store : mine.prefs.stores.length ? mine.prefs.stores : data.stores.map((s) => s.id));
	/** The winner has its own ticket; saying it twice only pushes the rest down. */
	const rows = $derived(answer?.rows.filter((r) => filters.sort?.length || r.id !== answer?.winner?.id) ?? []);
	const small = $derived(answer?.small);
	/** Prices of one branch outside the ticket; the ticket says it itself. */
	const branch = $derived(!!answer && !(answer.winner && oneBranch(answer.stores.map((s) => s.offer.store))) && oneBranch([...rows.filter((r) => !r.offers[0]!.ended || r.offers[0]!.normal).map((r) => r.offers[0]!.store), ...answer.ask.map((c) => c.offer.store), ...[card?.offer, answer.near?.offers[0], answer.bulk?.offers[0], small?.offers[0]].flatMap((o) => o?.store ?? [])]));
	/** The best price and the first few rows are drawn first, the rest a moment later: on a cheap phone 40 rows take half a second. */
	const FIRST = 8;
	let drawn = $state(FIRST);
	$effect(() => {
		if (rows.length <= drawn) return;
		const t = setTimeout(() => (drawn = Infinity), 60);
		return () => clearTimeout(t);
	});
</script>

<Head
	title={q.trim() ? tr().home.titleFor(q.trim()) : tr().home.title}
	description={tr().home.description}
	path="/" og="home"
	facts={[{ '@type': 'WebSite', name: 'Trolley Truth', url: 'https://trolleytruth.pages.dev/', description: tr().home.description, inLanguage: ['en-ZA', 'af-ZA'] }]}
/>

<DataNote loud />
<h1 class={asking ? 'sr-only' : 'shout front mb-3'}>{asking ? tr().home.ask : tr().home.h1}</h1>
<form role="search" onsubmit={submit} class="relative mb-4" action="/">
	<Icon name="search" size={26} class="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2" />
	<input
		bind:this={box} value={q} oninput={(e) => typed(e.currentTarget.value)} name="q" type="search" enterkeyhint="search" autocomplete="off" autocapitalize="none" spellcheck="false"
		placeholder={tr().home.placeholder} aria-label={tr().home.ask} class="big-search"
	/>
	{#if q}<button type="button" class="absolute top-1/2 right-2 grid size-11 -translate-y-1/2 place-items-center" aria-label={tr().home.clear} onclick={() => { typed(''); box.focus(); }}><Icon name="cross" /></button>
	{:else}<a class="absolute top-1/2 right-2 grid size-11 -translate-y-1/2 place-items-center" href="/scan" aria-label={tr().home.scan}><Icon name="scan" size={28} /></a>{/if}
</form>
<p class="sr-only" role="status">{spoken}</p>

{#if !asking}
	{#if data.stores.length}<p class="front -mt-1 mb-5 max-w-prose leading-snug text-muted">{tr().home.what(data.stores.length)}</p>{/if}
	<div class="front">
		{#if data.status === 'failed'}<div class="mb-6"><Failed /></div>{/if}
		{#if data.status !== 'failed' || FRONT}<Home />{/if}
	</div>
{:else if data.status === 'failed'}
	<Failed />
{:else if broken}
	<div class="sheet p-5"><h2>{tr().home.broken}</h2><p class="mt-1 text-muted">{tr().home.brokenText}</p></div>
{:else if !answer}
	<p class="mb-3 font-semibold" role="status">{slow ? tr().home.slow : tr().home.getting(FRONT ? decimals(FRONT.mb.toFixed(1)) : null)}</p>
	<div class="grid gap-3" aria-hidden="true"><div class="skeleton h-64"></div>{#each { length: 5 } as _, i (i)}<div class="skeleton h-16"></div>{/each}</div>
{:else if answer.parts.length}
	<div class="sheet p-5">
		<h2>{tr().home.oneThing}</h2>
		<p class="mt-1 text-muted">{tr().home.whichFirst}</p>
		<div class="mt-3 flex flex-wrap gap-2">{#each answer.parts as x (x)}<button class="chip" onclick={() => typed(x)}>{x}</button>{/each}</div>
	</div>
{:else if !answer.rows.length}
	<div class="sheet p-5">
		<h2>{tr().home.nothingFor(answer.q)}</h2>
		{#if filtered}
			<p class="mt-1 text-muted">{tr().home.narrow}</p><button class="btn btn-main mt-3" onclick={() => (filters = {})}>{tr().home.clearFilters}</button>
		{:else}
			<p class="mt-1 text-muted">{tr().home.spelling}{#if mine.prefs.stores.length}{' '}{tr().home.onlyIn(mine.prefs.stores.length)}{/if}</p>
			{#if answer.tryThese.length}<div class="mt-3 flex flex-wrap gap-2">{#each answer.tryThese as x (x)}<button class="chip" onclick={() => typed(x)}>{x}</button>{/each}</div>{/if}
			{#if mine.prefs.stores.length}<button class="btn mt-3" onclick={() => mine.setPrefs({ stores: [] })}>{tr().home.allStores}</button>{/if}
		{/if}
	</div>
{:else}
	{#if answer.missing.length}<p class="mb-3 font-semibold">{tr().home.missing(answer.missing.join(' '))}</p>{/if}
	{#if answer.ask.length}
		<section class="sheet mb-6 p-4" aria-labelledby="which">
			<h2 id="which">{tr().home.which}</h2>
			<p class="mt-1 text-muted">{tr().home.many}</p>
			<div class="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
				{#each answer.ask as c (c.label)}<button type="button" class="kind" onclick={() => choose(c.q)}>
					<b class="leading-tight">{c.label}</b> <span class="text-[0.9375rem] leading-snug"><span class="whitespace-nowrap">{rand((c.offer.unitPrice ?? 0) * c.factor)} {c.unitLabel}</span> <span class="text-muted">{tr().row.at} {storeName(c.offer.store)}</span></span>
				</button>{/each}
			</div>
		</section>
	{/if}
	<div class={['results', answer.winner && 'two']}>
		{#if answer.winner && answer.stores.length}
			<div class="best">
				{#if answer.otherSize}<p class="mb-3 font-semibold">{tr().home.otherSize(answer.otherSize)}</p>{/if}
				<AnswerTicket count={answer.count} title={tr().home.best(answer.unitLabel)} stores={answer.stores} factor={answer.factor} unitLabel={answer.unitLabel} day={data.meta?.day ?? ''} asked={lookedIn} dear={answer.dear} also={answer.winner?.also} />
				{#if card}<p class="mt-3 leading-snug"><Rich text={tr().home.withCard} values={{ card: card.name, price: `${rand((card.offer.unitPrice ?? 0) * answer.factor)} ${answer.unitLabel}`, buy: card.offer.needs.buy && card.offer.needs.buy > 1 ? ` ${tr().needs.buy(card.offer.needs.buy)}` : '' }} stores={{ store: card.offer.store }} /> <a class="link" href="/product?id={card.row.id}">{card.row.name}</a>. <Rich text={tr().home.haveCard} /></p>{/if}
				{#if answer.near}
					{const near = $derived(answer.near), o = $derived(near.offers[0]!)}
					<a href="/product?id={near.id}" class="sheet mt-3 block px-4 py-3 leading-snug hover:bg-sunk">{tr().answer.near} <b>{near.name}</b>, {rand(o.each)} {forSize(near.size)} {tr().row.at} <Store id={o.store} />{#if o.needs.card}{' '}<Needs needs={o.needs} />{/if}, {rand((o.unitPrice ?? 0) * answer.factor)} {answer.unitLabel}.</a>
				{/if}
				{#if answer.bulk}
					{const big = $derived(answer.bulk), o = $derived(big.offers[0]!)}
					<a href="/product?id={big.id}" class="sheet mt-3 block px-4 py-3 leading-snug hover:bg-sunk">{tr().answer.bulk} <b>{big.name}</b>, {rand(o.each)} {forSize(big.size)} {tr().row.at} <Store id={o.store} />, {rand((o.unitPrice ?? 0) * answer.factor)} {answer.unitLabel}.</a>
				{/if}
				{#if small}
					{const o = $derived(small.offers[0]!)}
					<a href="/product?id={small.id}" class="sheet mt-3 block px-4 py-3 leading-snug hover:bg-sunk">{tr().answer.small} <b>{small.name}</b>, {rand(o.each)} {forSize(small.size)} {tr().row.at} <Store id={o.store} />, {rand((o.unitPrice ?? 0) * answer.factor)} {answer.unitLabel}.</a>
				{/if}
			</div>
		{/if}
		<div class="min-w-0">
			<h2>{answer.reading ?? tr().home.with(answer.q)}</h2>
			<p class="mb-3 text-muted">{answer.total === 1 && answer.winner ? tr().home.only : `${rows.length < answer.rows.length ? tr().home.rest(answer.total - 1) : tr().home.products(answer.total)}, ${filters.sort?.[0] === 'shelf' ? tr().home.byShelf : answer.winner ? tr().home.byUnit(answer.unitLabel) : answer.mixed ? tr().home.byKind : tr().home.noSizes}`}{#if branch}<span class="block text-sm">{tr().fresh.oneBranch}</span>{/if}</p>
			{#if answer.facets.length || filtered}<div class="mb-3"><FilterChips facets={answer.facets} {filters} onchange={(f) => { filters = f; limit = PAGE; }} /></div>{/if}
			{#if rows.length}
				<ol class="sheet">
					{#each rows.slice(0, drawn) as row (row.id)}<PriceRow {row} factor={answer.factor} unitLabel={answer.unitLabel} day={data.meta?.day ?? ''} showKind={answer.kinds > 1} />{/each}
				</ol>
			{/if}
			{#if answer.total > answer.rows.length}<button class="btn mt-3 w-full" onclick={() => (limit += 60)}>{tr().home.more(answer.total - answer.rows.length)}</button>{/if}
		</div>
	</div>
{/if}

<style>
	.results {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 1.75rem;
	}
	@media (min-width: 900px) {
		.two {
			grid-template-columns: minmax(0, 5fr) minmax(0, 6fr);
			align-items: start;
			gap: 2.5rem;
		}
		.best {
			position: sticky;
			top: 1rem;
		}
	}
	.kind {
		display: flex;
		flex-direction: column;
		gap: 0.125rem;
		min-height: 3.5rem;
		min-width: 0;
		padding: 0.5rem 0.75rem;
		border: 1.5px solid var(--edge);
		border-radius: 4px;
		background: var(--paper);
		text-align: left;
		overflow-wrap: anywhere;
	}
	.kind:hover {
		border-color: var(--ink);
	}
	.kind:active {
		translate: 0 1px;
	}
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
		opacity: 1;
	}
</style>
