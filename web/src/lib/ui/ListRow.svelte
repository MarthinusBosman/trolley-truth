<script lang="ts">
	import { tick } from 'svelte';
	import { findText, rand, shortDay } from '../i18n/format.ts';
	import { data, storeName } from '../data.svelte.ts';
	import { tr } from '../i18n/index.svelte.ts';
	import Rich from '../i18n/Rich.svelte';
	import type { ListPlan } from '../listplan.svelte.ts';
	import { mine, type SavedItem } from '../store.svelte.ts';
	import Icon from './Icon.svelte';
	import Needs from './Needs.svelte';
	import Stepper from './Stepper.svelte';
	import Which from './Which.svelte';
	/**
	 * One thing on the list: its name, what it costs at the cheapest store for the whole list, and how many.
	 * So the lines add up to the total below them. The rest (which product, a lower price elsewhere, any brand) opens on a tap.
	 */
	let { item, plan, open, onopen, onremove }: { item: SavedItem; plan: ListPlan; open: boolean; /** Which line is open now, if any. */ onopen: (key: string | null) => void; onremove: () => void } = $props();
	const line = $derived(plan.line.get(item.key));
	const here = $derived(plan.atBest.get(item.key));
	const pick = $derived(here ?? line?.pick);
	/** The word covers quite different things ("fruit"): no price until one is chosen. */
	const ask = $derived(item.done ? undefined : line?.ask);
	const note = $derived(item.want?.type === '' || !!line?.ask);
	let row = $state<HTMLLIElement>();
	async function chosen() {
		await tick();
		// Kept as a note there is nothing to open: then the line itself, never its bin.
		(row?.querySelector<HTMLElement>('button.open') ?? row)?.focus({ preventScroll: true });
	}
	/** Sold, but the price we saw no longer counts: not the same as "nobody has it". */
	const unseen = $derived(plan.answer?.nowhere.find((m) => m.key === item.key)?.unseen);
	const canSwap = $derived(!!line && (!!line.any || (!!item.want?.type && !!pick)));
	const href = $derived(item.productId !== undefined ? `/product?id=${item.productId}` : `/?q=${encodeURIComponent(findText(item.label, item.want))}`);
	function anyBrand() {
		if (item.productId !== undefined && line?.any) onopen(mine.replace(item.key, { want: line.any, count: item.count, label: line.any.text }));
		else if (pick) onopen(mine.replace(item.key, { productId: pick.productId, count: item.count, label: pick.name }));
	}
</script>

{#snippet summary()}
	<span class={['name', { short: !open && !note, 'text-muted': item.done }]}>{item.label}</span>
	<span class={['block text-[0.9375rem] leading-snug', { truncate: here && !open }]}>
		{#if ask}{tr().list.which}
		{:else if note && (line || plan.failed || !plan.busy)}<span class="text-muted">{tr().list.aNote}</span>
		{:else if item.done}<span class="text-muted">{tr().list.inTrolley}</span>
		{:else if here}<b>{rand(here.cost)}</b>{#if here.name !== item.label && !open}<span class="ml-2 text-muted">{here.packs > 1 && here.packs !== item.count ? `${here.packs} x ` : ''}{here.name}</span>{/if}
		{:else if line?.pick && plan.best}<Rich text={tr().list.notAt} values={{ here: storeName(plan.best.stores[0]!), price: rand(line.pick.cost) }} stores={{ store: line.pick.store }} />
		{:else if line?.ended}<span class="text-warn">{tr().fresh.endedAt(shortDay(line.ended.day, data.today), storeName(line.ended.store))}</span>
		{:else if line && unseen}<span class="text-warn">{tr().fresh.noNew(unseen.map(storeName).join(', '))}</span>
		{:else if line}<span class="text-bad">{tr().list.nowhere}</span>
		{:else if plan.busy && !plan.failed}<span class="coming" aria-hidden="true"></span>{/if}
	</span>
{/snippet}

<li class="item" tabindex="-1" bind:this={row}>
	{#if note}<div class="min-w-0 py-2 pl-9">{@render summary()}</div>
	{:else}
		<button class="open" aria-expanded={open} onclick={() => onopen(open ? null : item.key)}>
			<Icon name={item.done ? 'tick' : 'down'} size={18} class={open && !item.done ? 'rotate-180 text-muted' : 'text-muted'} />
			<span class="min-w-0">{@render summary()}</span>
		</button>
	{/if}
	<Stepper value={item.count} name={item.label} onchange={(n) => mine.setCount(item.key, n)} {onremove} />
	{#if ask}<div class="which"><Which {item} {ask} ondone={chosen} /></div>
	{:else if open && !note}
		<div class="inside">
			{#if pick}
				<p>{pick.grams ? `${pick.grams / 1000} kg ` : pick.packs > 1 ? `${pick.packs} x ` : ''}{pick.name}{line?.detail ? ` (${line.detail})` : ''}{line?.vat0 ? `, ${tr().list.noVat}` : ''} <Needs needs={pick.needs} class="block" /></p>
				{#if pick.apart}<p class="text-muted">{tr().list.noPlain}</p>{/if}
				{#if here && line?.pick && line.pick.cost < here.cost}<p><Rich text={tr().list.lower} values={{ price: rand(line.pick.cost) }} stores={{ store: line.pick.store }} /></p>{/if}
			{/if}
			<div class="flex flex-wrap items-center gap-x-5">
				{#if canSwap}<label class="inline-flex min-h-11 items-center gap-2 font-semibold"><input type="checkbox" class="size-5 accent-[var(--ink)]" checked={item.productId === undefined} onchange={anyBrand} />{tr().list.anyBrand}</label>{/if}
				<a class="inline-flex min-h-11 items-center font-semibold underline underline-offset-3" {href}>{tr().list.allPrices}</a>
				{#if item.count > 1}<button class="inline-flex min-h-11 items-center gap-1.5 font-semibold underline underline-offset-3" aria-label={tr().list.remove(item.label)} onclick={onremove}><Icon name="bin" size={18} />{tr().list.takeOff}</button>{/if}
			</div>
		</div>
	{/if}
</li>

<style>
	.item {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		align-items: center;
		column-gap: 0.5rem;
		padding-right: 0.5rem;
	}
	.open {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		gap: 0.5rem;
		min-height: 3.5rem;
		align-content: center;
		align-items: center;
		padding: 0.375rem 0 0.375rem 0.625rem;
		text-align: left;
	}
	.open:focus-visible {
		outline-offset: -3px;
	}
	.name {
		display: block;
		font-weight: 700;
		line-height: 1.2;
		overflow-wrap: anywhere;
	}
	/* A long name takes two lines; the whole of it is a tap away. */
	.short {
		display: -webkit-box;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 2;
		line-clamp: 2;
		overflow: hidden;
	}
	.coming {
		display: inline-block;
		width: 6.5rem;
		height: 0.75em;
		border-radius: 3px;
		background: var(--line);
	}
	.which {
		grid-column: 1 / -1;
		padding: 0 0 0.625rem 2.25rem;
	}
	.inside {
		grid-column: 1 / -1;
		padding: 0 0.5rem 0.375rem 2.25rem;
		font-size: 0.9375rem;
		line-height: 1.375;
	}
</style>
