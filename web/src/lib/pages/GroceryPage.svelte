<script lang="ts">
	import { aisleName, dayYear, longDay, rand, shortDay, sizeText, unitName } from '../i18n/format.ts';
	import { tr } from '../i18n/index.svelte.ts';
	import Rich from '../i18n/Rich.svelte';
	import { oneBranch } from '../branch.ts';
	import { storeName } from '../data.svelte.ts';
	import Head from '../ui/Head.svelte';
	import Price from '../ui/Price.svelte';
	import Store from '../ui/Store.svelte';
	import { pageFacts } from './facts.ts';
	import SearchBox from './SearchBox.svelte';
	import { sizeAnswer } from './sizes.ts';
	import Turning from './Turning.svelte';
	import type { GroceryPage, Line } from './types.ts';
	let { data }: { data: ReturnType<typeof import('../server/made.ts').groceryData> } = $props();
	const w = $derived(tr().pages);
	const day = $derived(longDay(data.day));
	const title = $derived(w.title(data.name, data.page.stores.length, day));
	/** The last day of a special price, when the store says it. */
	const until = (l: Line) => (l.special && l.until ? l.until : '');
	/** Search engines and link previews keep this for days, so a special says when it ends. */
	const description = $derived.by(() => { const p = data.page, l = p.stores[0]!; return w.description(rand(l.unitPrice), unitName(p.unitLabel), storeName(l.store), until(l) && longDay(until(l)), l.name, p.products, day); });
	const size = (l: Line) => (l.perKg ? unitName('per kg') : l.unit === 'each' ? (l.qty === 1 ? tr().row.each : tr().size.for(tr().size.packOf(sizeText(l.qty, l.unit)))) : tr().size.for(sizeText(l.qty, l.unit, l.packs)));
	const amount = (l: Line) => (l.unit === 'each' ? tr().size.packOf(sizeText(l.qty, l.unit)) : sizeText(l.qty, l.unit));
	const bulk = (p: GroceryPage) => {
		const s = sizeAnswer(p.sizes), unit = unitName(p.unitLabel);
		if (!s) return null;
		if (s.kind === 'same') return w.sizeSame(unit);
		return { yes: w.sizeYes, no: w.sizeNo, middle: w.sizeMiddle }[s.kind](amount(s.best), amount(s.other), s.pct, unit);
	};
	/** How many stores the heading names. A special that ends can take a store away; the heading turns with the page, only when the number changes. */
	const count = (p: GroceryPage | null) => p?.stores.length ?? 0;
	const counts = $derived((data.page.later ?? []).map((l) => ({ from: l.from, is: count(l.is) })).filter((l, i, all) => l.is !== (all[i - 1]?.is ?? count(data.page))));
	const facts = $derived(pageFacts({ title, description, path: data.path, html: tr().html, day: data.changed, crumbs: [[w.groceriesH1, data.root], [w.h1(data.name, data.page.stores.length), data.path]] }));
</script>

{#snippet ends(l: Line)}{#if until(l)}<span class="block text-sm leading-tight">{w.until(shortDay(until(l), data.day))}</span>{/if}{/snippet}
{#snippet pay(l: Line)}<b class="whitespace-nowrap">{rand(l.each)}</b> {#if l.buy && l.buy > 1}<span class="block text-sm leading-tight text-muted">{w.buy(l.buy)}</span>{:else}<span class="block text-sm leading-tight whitespace-nowrap text-muted">{size(l)}</span>{/if}{/snippet}

<Head {title} {description} path={data.path} og={tr().html === 'af-ZA' ? 'af-prices' : 'prices'} alternates={data.alternates} {facts} />
<h1><Turning now={count(data.page)} later={counts} as="span">{#snippet children(n: number)}{n ? w.h1(data.name, n) : w.h1Few(data.name)}{/snippet}</Turning></h1>
<Turning now={data.page} later={data.page.later}>
{#snippet children(p: GroceryPage | null, ended)}
{#if ended}<p class="mt-3 max-w-prose rounded bg-warn-bg px-4 py-3 text-warn">{p ? w.ended(longDay(ended)) : w.tooFew(longDay(ended))}</p>{/if}
{#if p}
{const best = $derived(p.stores[0]!)}
{const unit = $derived(unitName(p.unitLabel))}
{const bigger = $derived(bulk(p))}
<p class="mt-2 max-w-prose text-muted">{w.intro(p.products, p.stores.length, day)}{#if p.vat0}{' '}{w.noVat}{/if}</p>

<section class="mt-5 max-w-3xl rounded-[5px] bg-label p-4 text-label-ink" aria-labelledby="best">
	<h2 id="best" class="text-[1.0625rem]">{w.best(unit)}</h2>
	<p class="mt-1.5 flex flex-wrap items-baseline gap-x-2 text-[clamp(4rem,21vw,6rem)] leading-[0.86]"><Price cents={best.unitPrice} raised /><span class="text-[1.375rem] font-bold">{unit}</span></p>
	<p class="mt-2.5 text-[1.375rem] leading-tight">{tr().row.at} <Store id={best.store} strong /></p>
	<p class="mt-1.5 leading-snug"><a class="link font-bold" href="/product?id={best.id}">{best.name}</a>, {rand(best.each)} {best.buy && best.buy > 1 ? w.buy(best.buy) : size(best)}, {tr().row.seen(shortDay(best.seen))}{#if until(best)}, <b>{w.until(dayYear(until(best)))}</b>{/if}</p>
</section>
<p class="mt-3 max-w-prose">{w.middle(rand(p.middle), unit)}</p>

<section class="mt-8 max-w-3xl" aria-labelledby="stores">
	<h2 id="stores" class="mb-2">{w.perStore}</h2>
	<table class="sheet w-full">
		<thead><tr><th scope="col">{w.store}</th><th scope="col" class="num">{w.pay}</th><th scope="col" class="num">{unit}</th></tr></thead>
		<tbody>
			{#each p.stores as l (l.store)}
				<tr>
					<th scope="row"><Store id={l.store} /><span class="mt-0.5 block text-[0.9375rem] leading-snug font-normal"><a class="link" href="/product?id={l.id}">{l.name}</a> <span class="text-muted">· {tr().row.seen(shortDay(l.seen))}{l.special ? `, ${until(l) ? w.until(shortDay(until(l), data.day)) : w.special}` : ''}</span></span></th>
					<td class="num">{@render pay(l)}</td><td class="num fig text-xl">{rand(l.unitPrice)}</td>
				</tr>
			{/each}
		</tbody>
	</table>
</section>

{#if bigger}
	<section class="mt-8 max-w-3xl" aria-labelledby="sizes">
		<h2 id="sizes" class="mb-1">{w.sizes}</h2>
		<p class="mb-2">{bigger}</p>
		<table class="sheet w-full">
			<thead><tr><th scope="col">{w.size}</th><th scope="col" class="num">{w.pay}</th><th scope="col" class="num">{unit}</th></tr></thead>
			<tbody>
				{#each p.sizes as l (l.qty)}<tr><th scope="row">{amount(l)}<span class="mt-0.5 block text-[0.9375rem]"><Store id={l.store} /></span></th><td class="num"><b class="whitespace-nowrap">{rand(l.each)}</b>{#if l.buy && l.buy > 1}<span class="block text-sm leading-tight text-muted">{w.buy(l.buy)}</span>{/if}{@render ends(l)}</td><td class="num fig text-xl">{rand(l.unitPrice)}</td></tr>{/each}
			</tbody>
		</table>
	</section>
{/if}

<section class="mt-8 max-w-3xl" aria-labelledby="top">
	<h2 id="top" class="mb-2">{w.top}</h2>
	<ol class="sheet divide-y divide-line">
		{#each p.top as l (l.id)}
			<li class="flex items-start justify-between gap-4 px-4 py-2.5"><span class="min-w-0 leading-snug"><a class="link font-semibold" href="/product?id={l.id}">{l.name}</a><span class="mt-0.5 block text-[0.9375rem]"><Store id={l.store} /> <span class="text-muted">· {rand(l.each)} {l.buy && l.buy > 1 ? w.buy(l.buy) : size(l)}</span>{@render ends(l)}</span></span><span class="text-right"><span class="fig text-xl">{rand(l.unitPrice)}</span><span class="block text-sm whitespace-nowrap text-muted">{unit}</span></span></li>
		{/each}
	</ol>
	<a class="btn btn-main mt-3" href="/?q={encodeURIComponent(data.q)}">{w.all(p.products)}</a>
	<p class="mt-3 text-sm text-muted"><Rich text={w.note} />{#if oneBranch(p.stores.map((l) => l.store))}{' '}{tr().fresh.oneBranch}{/if}</p>
</section>
{:else}<a class="btn btn-main mt-3" href="/?q={encodeURIComponent(data.q)}">{w.all(data.page.products)}</a>{/if}
{/snippet}
</Turning>

<section class="mt-9 max-w-3xl" aria-labelledby="more">
	{#if data.more.length}
		<h2 id="more" class="mb-2">{w.more(aisleName(data.page.aisle))}</h2>
		<ul class="flex flex-wrap gap-2">{#each data.more as m (m.href)}<li><a class="chip" href={m.href}>{m.name}</a></li>{/each}</ul>
	{:else}<h2 id="more" class="sr-only">{w.other}</h2>{/if}
	<p class="mt-2"><a class="link inline-flex min-h-11 items-center font-semibold" href={data.root}>{w.everything}</a></p>
	<div class="mt-3 max-w-md"><SearchBox /></div>
</section>

<style>
	th,
	td {
		padding: 0.625rem 0.5rem;
		text-align: left;
		vertical-align: top;
		border-top: 1px solid var(--line);
		line-height: 1.3;
	}
	th:first-child {
		padding-left: 1rem;
	}
	td:last-child,
	th:last-child {
		padding-right: 1rem;
	}
	thead th {
		border-top: 0;
		font-size: 0.875rem;
		font-weight: 600;
		color: var(--muted);
		vertical-align: bottom;
	}
	.num {
		text-align: right;
	}
</style>
