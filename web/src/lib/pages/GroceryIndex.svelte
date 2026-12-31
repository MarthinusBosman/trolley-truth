<script lang="ts">
	import { aisleName, longDay, rand, shortDay, unitName } from '../i18n/format.ts';
	import { tr } from '../i18n/index.svelte.ts';
	import { oneBranch } from '../branch.ts';
	import Head from '../ui/Head.svelte';
	import Icon from '../ui/Icon.svelte';
	import Store from '../ui/Store.svelte';
	import { aisleIcon } from '../ui/icons.ts';
	import { pageFacts } from './facts.ts';
	import SearchBox from './SearchBox.svelte';
	import Turning from './Turning.svelte';
	let { data }: { data: ReturnType<typeof import('../server/made.ts').groceryIndex> } = $props();
	const w = $derived(tr().pages);
	const day = $derived(longDay(data.day));
	const count = $derived(data.aisles.reduce((n, a) => n + a.items.length, 0));
	const title = $derived(w.groceriesTitle(day));
	const description = $derived(w.groceriesDescription(count, day));
	const first = (s: string) => s[0]!.toUpperCase() + s.slice(1);
	const facts = $derived(pageFacts({ title, description, path: data.path, html: tr().html, day: data.changed, crumbs: [[w.groceriesH1, data.path]] }));
</script>

<Head {title} {description} path={data.path} og={tr().html === 'af-ZA' ? 'af-prices' : 'prices'} alternates={data.alternates} {facts} />
<h1>{w.groceriesH1}</h1>
<p class="mt-2 mb-4 max-w-prose text-muted">{w.groceriesIntro(day)}</p>
<div class="mb-4 max-w-md"><SearchBox /></div>
<p class="mb-6"><a class="link inline-flex min-h-11 items-center font-semibold" href={data.compare}>{w.compareH1}</a></p>
<div class="cols">
	{#each data.aisles as a (a.aisle)}
		<section class="mb-6 break-inside-avoid" aria-label={aisleName(a.aisle)}>
			<h2 class="mb-1.5 flex items-center gap-2"><Icon name={aisleIcon(a.aisle)} size={22} />{aisleName(a.aisle)}</h2>
			<ul class="sheet divide-y divide-line">
				{#each a.items as i (i.href)}
					<li><a href={i.href} class="flex min-h-14 items-center justify-between gap-3 px-4 py-2 hover:bg-sunk"><span class="min-w-0 leading-snug font-semibold underline decoration-1 underline-offset-3">{first(i.name)}</span><Turning now={i.best} later={i.later} as="span" class="text-right leading-tight">{#snippet children(b)}{#if b}<b class="fig text-xl">{rand(b.unitPrice)}</b> <span class="text-sm text-muted">{unitName(b.unitLabel)}</span><span class="block text-sm"><Store id={b.store} />{#if b.buy}{' '}<b class="font-semibold">{tr().needs.buy(b.buy)}</b>{/if}{#if b.until}, {w.until(shortDay(b.until, data.day))}{/if}</span>{:else}<span class="text-sm text-muted">{tr().fresh.unknown}</span>{/if}{/snippet}</Turning></a></li>
				{/each}
			</ul>
		</section>
	{/each}
</div>
{#if oneBranch(data.aisles.flatMap((a) => a.items.map((i) => i.best.store)))}<p class="text-sm text-muted">{tr().fresh.oneBranch}</p>{/if}

<style>
	@media (min-width: 768px) {
		.cols {
			columns: 2;
			column-gap: 1.5rem;
		}
	}
</style>
