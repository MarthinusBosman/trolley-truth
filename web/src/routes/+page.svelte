<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { afterNavigate, goto } from '$app/navigation';
	import { rand } from '@tt/shared/format';
	import { data, search, shopper, storeName } from '#lib/data.svelte.ts';
	import { FRONT } from '#lib/front.ts';
	import type { Answer, Filters } from '#lib/model.ts';
	import { mine } from '#lib/store.svelte.ts';
	import { t } from '#lib/text.ts';
	import { forSize, plural } from '#lib/words.ts';
	import AnswerTicket from '#lib/ui/Answer.svelte';
	import DataNote from '#lib/ui/DataNote.svelte';
	import Failed from '#lib/ui/Failed.svelte';
	import FilterChips from '#lib/ui/FilterChips.svelte';
	import Head from '#lib/ui/Head.svelte';
	import Home from '#lib/ui/Home.svelte';
	import Icon from '#lib/ui/Icon.svelte';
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
		delete document.documentElement.dataset.asked;
		setTimeout(() => (slow = true), 8000);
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
		if (!w || !o) return answer.total ? plural(answer.total, 'product') : 'Nothing found';
		return `${plural(answer.total, 'product')}. Best price ${answer.unitLabel}: ${rand((o.unitPrice ?? 0) * answer.factor)} at ${storeName(o.store)}`;
	});
	const asking = $derived(q.trim().length > 1);
	const filtered = $derived(Object.values(filters).some((v) => v.length));
	const lookedIn = $derived(filters.store?.length ? filters.store : mine.prefs.stores.length ? mine.prefs.stores : data.stores.map((s) => s.id));
	/** The winner has its own ticket; saying it twice only pushes the rest down. */
	const rows = $derived(answer?.rows.filter((r) => filters.sort?.length || r.id !== answer?.winner?.id) ?? []);
	const small = $derived(answer?.small);
</script>

<Head
	title={q.trim() ? `${q.trim()}: best price today` : 'Trolley Truth: what groceries really cost'}
	description="Type “whole milk” and see the cheapest price per litre across South African stores, with loyalty cards and multi-buys counted properly. Free, no ads, no account."
	path="/" og="home"
/>

<DataNote loud />
<h1 class={asking ? 'sr-only' : 'shout asked-hide mb-3'}>{asking ? t().home.ask : t().home.title}</h1>
<form role="search" onsubmit={submit} class="relative mb-4" action="/">
	<Icon name="search" size={26} class="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2" />
	<input
		bind:this={box} value={q} oninput={(e) => typed(e.currentTarget.value)} name="q" type="search" enterkeyhint="search" autocomplete="off" autocapitalize="none" spellcheck="false"
		placeholder={t().home.placeholder} aria-label={t().home.ask} class="big-search"
	/>
	{#if q}<button type="button" class="absolute top-1/2 right-2 grid size-11 -translate-y-1/2 place-items-center" aria-label="Clear the search" onclick={() => { typed(''); box.focus(); }}><Icon name="cross" /></button>{/if}
</form>
<p class="sr-only" role="status">{spoken}</p>

{#if !asking}
	{#if data.stores.length}<p class="asked-hide -mt-1 mb-5 max-w-prose leading-snug text-muted">{t().home.what(data.stores.length)}</p>{/if}
	<div class="asked-hide">
		{#if data.status === 'failed'}<div class="mb-6"><Failed /></div>{/if}
		{#if data.status !== 'failed' || FRONT}<Home />{/if}
	</div>
{:else if data.status === 'failed'}
	<Failed />
{:else if broken}
	<div class="sheet p-5"><h2>{t().results.broken}</h2><p class="mt-1 text-muted">{t().results.brokenText}</p></div>
{:else if !answer}
	<p class="mb-3 font-semibold" role="status">{slow ? t().wait.slow : t().wait.first(FRONT?.mb ?? null)}</p>
	<div class="grid gap-3" aria-hidden="true"><div class="skeleton h-64"></div>{#each { length: 5 } as _, i (i)}<div class="skeleton h-16"></div>{/each}</div>
{:else if !answer.rows.length}
	<div class="sheet p-5">
		<h2>{t().results.none(answer.q)}</h2>
		{#if filtered}
			<p class="mt-1 text-muted">{t().results.narrow}</p><button class="btn btn-main mt-3" onclick={() => (filters = {})}>{t().results.clear}</button>
		{:else}
			<p class="mt-1 text-muted">{t().results.spell}{#if mine.prefs.stores.length}{' '}{t().results.onlyIn(mine.prefs.stores.length)}{/if}</p>
			{#if answer.tryThese.length}<div class="mt-3 flex flex-wrap gap-2">{#each answer.tryThese as x (x)}<button class="chip" onclick={() => typed(x)}>{x}</button>{/each}</div>{/if}
			{#if mine.prefs.stores.length}<button class="btn mt-3" onclick={() => mine.setPrefs({ stores: [] })}>{t().results.allStores}</button>{/if}
		{/if}
	</div>
{:else}
	<div class={['results', answer.winner && 'two']}>
		{#if answer.winner && answer.stores.length}
			<div class="best">
				{#if answer.otherSize}<p class="mb-3 font-semibold">{t().results.otherSize(answer.otherSize)}</p>{/if}
				<AnswerTicket title="Best price {answer.unitLabel}" stores={answer.stores} factor={answer.factor} unitLabel={answer.unitLabel} day={data.meta?.day ?? ''} asked={lookedIn} />
				{#if small}
					{const o = $derived(small.offers[0]!)}
					<a href="/product?id={small.id}" class="sheet mt-3 block px-4 py-3 leading-snug hover:bg-sunk">{t().answer.small} <b>{small.name}</b>, {rand(o.each)} {forSize(small.size)} {t().answer.at} <Store id={o.store} />, {rand((o.unitPrice ?? 0) * answer.factor)} {answer.unitLabel}.</a>
				{/if}
			</div>
		{/if}
		<div class="min-w-0">
			<h2>{answer.reading ?? t().results.withWords(answer.q)}</h2>
			<p class="mb-3 text-muted">{answer.total === 1 && answer.winner ? t().results.only : `${rows.length < answer.rows.length ? t().results.rest(answer.total - 1) : plural(answer.total, 'product')}, ${filters.sort?.[0] === 'shelf' ? t().results.shelf : answer.winner ? t().results.unit(answer.unitLabel) : answer.mixed ? t().results.kind : t().results.noSize}`}</p>
			{#if answer.facets.length || filtered}<div class="mb-3"><FilterChips facets={answer.facets} {filters} onchange={(f) => { filters = f; limit = PAGE; }} /></div>{/if}
			{#if rows.length}
				<ol class="sheet">
					{#each rows as row (row.id)}<PriceRow {row} factor={answer.factor} unitLabel={answer.unitLabel} day={data.meta?.day ?? ''} showKind={answer.kinds > 1} />{/each}
				</ol>
			{/if}
			{#if answer.total > answer.rows.length}<button class="btn mt-3 w-full" onclick={() => (limit += 60)}>{t().results.showMore(answer.total - answer.rows.length)}</button>{/if}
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
	/* Someone who opens a link to a search must not see the front page flash by (set in theme.js). */
	:global(html[data-asked]) .asked-hide {
		display: none;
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
