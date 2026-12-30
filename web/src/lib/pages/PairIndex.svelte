<script lang="ts">
	import { longDay } from '../i18n/format.ts';
	import { tr } from '../i18n/index.svelte.ts';
	import { oneBranch } from '../branch.ts';
	import { storeName } from '../data.svelte.ts';
	import Head from '../ui/Head.svelte';
	import { pageFacts } from './facts.ts';
	import { thousands } from './number.ts';
	import Turning from './Turning.svelte';
	let { data }: { data: ReturnType<typeof import('../server/made.ts').pairIndex> } = $props();
	const w = $derived(tr().pages);
	const day = $derived(longDay(data.day));
	const title = $derived(w.compareTitle(day));
	const facts = $derived(pageFacts({ title, description: w.compareDescription(day), path: data.path, html: tr().html, day: data.changed, crumbs: [[w.compareH1, data.path]] }));
</script>

<Head {title} description={w.compareDescription(day)} path={data.path} og={tr().html === 'af-ZA' ? 'af-compare' : 'compare'} alternates={data.alternates} {facts} />
<h1>{w.compareH1}</h1>
<p class="mt-2 mb-5 max-w-prose text-muted">{w.compareIntro(day)}</p>
<ul class="grid gap-2 md:grid-cols-2">
	{#each data.pairs as p (p.href)}
		<li><a href={p.href} class="sheet block px-4 py-3 hover:bg-sunk"><b class="text-lg leading-tight underline decoration-1 underline-offset-3">{w.pairH1(storeName(p.a), storeName(p.b))}</b><Turning now={p.now} later={p.later} as="span" class="mt-0.5 block text-[0.9375rem] text-muted">{#snippet children(n)}{#if n}{w.pairLine(storeName(p.a), thousands(n.aCheaper), storeName(p.b), thousands(n.bCheaper))}{/if}{/snippet}</Turning></a></li>
	{/each}
</ul>
{#if oneBranch(data.pairs.flatMap((p) => [p.a, p.b]))}<p class="mt-3 text-sm text-muted">{tr().fresh.oneBranch}</p>{/if}
<p class="mt-5"><a class="link inline-flex min-h-11 items-center font-semibold" href={data.prices}>{w.everything}</a></p>
