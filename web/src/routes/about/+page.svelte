<script lang="ts">
	import { shortDay } from '@tt/shared/format';
	import { data } from '#lib/data.svelte.ts';
	import Head from '#lib/ui/Head.svelte';
	import Store from '#lib/ui/Store.svelte';
	import Verdict, { VERDICTS } from '#lib/ui/Verdict.svelte';
	import type { Verdict as V } from '@tt/shared/types';
	const n = (x: number) => String(x).replace(/\B(?=(\d{3})+$)/g, ' ');
</script>

<Head title="How it works" description="Where the prices come from, how products are compared, how we spot fake specials, what we get wrong, and why we know nothing about you." path="/about" og="about" />
<div class="prose">
	<h1>How Trolley Truth works</h1>
	<p class="lead">Shops print the pack price big and the price per litre small. We turn that around. It is free, there are no ads, and nobody pays to be on top.</p>

	<h2>Where the prices come from</h2>
	<p>We read each store’s web shop about once every three days, slowly and under our own name, so a price can be a few days old. The date is always next to it. We keep to each site’s robots.txt, never log in and never work around a block. Using this website never sends anything to a store: you only see our saved copy.</p>
	{#if data.stores.length}
		<ul class="sheet not-prose my-4 divide-y divide-line">
			{#each data.stores as s (s.id)}
				<li class="flex flex-wrap items-baseline justify-between gap-x-4 px-4 py-2.5"><Store id={s.id} /><span class="text-[0.9375rem] text-muted">{n(s.items)} products · {s.lastDay ? `seen ${shortDay(s.lastDay, data.today)}` : 'not read yet'}</span>{#if !s.ok && s.note}<span class="w-full text-[0.9375rem] text-warn">{s.note}</span>{/if}</li>
			{/each}
		</ul>
	{/if}
	<p>These are online prices. Your own branch can differ, by a little or by a lot. The till is always right; tell us when we are not.</p>

	<h2>How we compare</h2>
	<p>Every product gets a kind (“full cream fresh milk”), a brand and a size. Two things are <b>the same product</b> only when brand, kind, flavour and size all match. For the price per litre or kilogram we compare everything of the <b>same kind</b>.</p>
	<p>When we are not sure about the size or the kind, we show the product but never call it the cheapest. Loyalty prices only count for cards you tick, and “2 for R56” always says that you must buy two.</p>

	<h2 id="specials">How we judge a special</h2>
	<dl>
		{#each Object.entries(VERDICTS) as [v, x] (v)}<dt><Verdict verdict={v as V} /></dt><dd>{x.help}</dd>{/each}
	</dl>
	{#if data.meta}<p>We have watched prices since {shortDay(data.meta.historyFrom)} {data.meta.historyFrom.slice(0, 4)}. We can’t know what something cost before that.</p>{/if}

	<h2>What we get wrong</h2>
	<p>A computer reads thousands of product names, so some sizes and matches will be wrong. Every product page has a “Report a mistake” link. It opens a form on GitHub with the details already filled in.</p>

	<h2 id="privacy">Privacy</h2>
	<p>We don’t know who you are. There are no accounts, no cookies and no trackers. Your list, stores, cards and price alerts are kept in this browser only and never sent to us. If you clear your browser they are gone, so <a href="/settings#backup">save a copy</a> if they matter to you. A shared list travels inside the link itself.</p>

	<h2>Do you run one of these stores?</h2>
	<p>If you want your shop removed or something corrected, <a href="https://github.com/MarthinusBosman/trolley-truth/issues/new?title=Store%20request" rel="noopener">open an issue on GitHub</a> and we will do it. Trolley Truth is not connected to any store; names are used only to say where a price was seen.</p>

	<h2>The code</h2>
	<p>All of it is <a href="https://github.com/MarthinusBosman/trolley-truth" rel="noopener">open on GitHub</a> under the AGPL-3.0 licence. The typeface is Archivo, under the <a href="/fonts/OFL.txt">SIL Open Font License</a>.</p>
</div>

<style>
	.prose {
		max-width: 42rem;
	}
	.prose h2 {
		margin-top: 2.25rem;
	}
	.prose > p {
		margin-top: 0.625rem;
		font-size: 1.0625rem;
	}
	.lead {
		font-size: 1.25rem !important;
		line-height: 1.35;
	}
	.prose a:not(:global(.link)) {
		text-decoration: underline;
		text-underline-offset: 3px;
	}
	dl {
		display: grid;
		gap: 0.25rem 1rem;
		margin-top: 0.75rem;
	}
	dd {
		margin-bottom: 0.5rem;
	}
	@media (min-width: 640px) {
		dl {
			grid-template-columns: max-content 1fr;
		}
	}
</style>
