<script lang="ts">
	import { rand } from '@tt/shared/format';
	import type { ListLine } from '../model.ts';
	import { mine, type SavedItem } from '../store.svelte.ts';
	import { t } from '../text.ts';
	import Icon from './Icon.svelte';
	import Needs from './Needs.svelte';
	import Stepper from './Stepper2.svelte';
	import Store from './Store.svelte';
	/** One thing on the list: name, cheapest price and how many. The rest (which product, any brand, other prices) opens on a tap. */
	let { item, line, waiting, onremove }: { item: SavedItem; line: ListLine | undefined; /** no prices yet */ waiting: boolean; onremove: () => void } = $props();
	let open = $state(false);
	const pick = $derived(line?.pick);
	const note = $derived(item.want?.type === '');
	const canSwap = $derived(!!line && (!!line.any || (!!item.want?.type && !!pick)));
	const href = $derived(item.productId !== undefined ? `/product?id=${item.productId}` : `/?q=${encodeURIComponent(item.label.replace(',', ''))}`);
	function anyBrand() {
		if (item.productId !== undefined && line?.any) mine.replace(item.key, { want: line.any, count: item.count, label: line.any.text });
		else if (pick) mine.replace(item.key, { productId: pick.productId, count: item.count, label: pick.name });
	}
</script>

{#snippet summary()}
	<span class="block leading-tight font-bold">{item.label}</span>
	<span class="mt-0.5 block text-[0.9375rem] leading-snug">
		{#if pick}<b>{rand(pick.cost)}</b> {t().answer.at} <Store id={pick.store} />
		{:else if note}<span class="text-muted">{t().list.note}</span>
		{:else if waiting}<span class="text-muted">{t().list.loading}</span>
		{:else if line}<span class="text-bad">{t().list.nowhere}</span>{/if}
	</span>
{/snippet}

<li class="item">
	{#if note}<div class="py-2 pl-4">{@render summary()}</div>
	{:else}
		<button class="open" aria-expanded={open} onclick={() => (open = !open)}>
			<Icon name="down" size={18} class="mt-0.5 text-muted transition-transform {open ? 'rotate-180' : ''}" />
			<span class="min-w-0">{@render summary()}</span>
		</button>
	{/if}
	<Stepper value={item.count} name={item.label} onchange={(n) => mine.setCount(item.key, n)} {onremove} />
	{#if open}
		<div class="inside">
			{#if pick}
				<p class="text-[0.9375rem] leading-snug">{#if pick.packs > 1}{pick.packs} x {/if}{pick.name}{line?.detail ? ` (${line.detail})` : ''}{line?.vat0 ? `, ${t().list.noVat}` : ''} <Needs needs={pick.needs} class="block" /></p>
			{/if}
			<div class="flex flex-wrap items-center gap-x-5">
				{#if canSwap}<label class="inline-flex min-h-11 items-center gap-2 font-semibold"><input type="checkbox" class="size-5 accent-[var(--ink)]" checked={item.productId === undefined} onchange={anyBrand} />{t().list.anyBrand}</label>{/if}
				<a class="inline-flex min-h-11 items-center font-semibold underline underline-offset-3" {href}>{t().list.prices}</a>
				<button class="inline-flex min-h-11 items-center gap-1.5 font-semibold underline underline-offset-3" onclick={onremove}><Icon name="bin" size={18} />Remove</button>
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
		min-height: 3.75rem;
		align-content: center;
		padding: 0.5rem 0 0.5rem 0.75rem;
		text-align: left;
	}
	.open:focus-visible {
		outline-offset: -3px;
	}
	.inside {
		grid-column: 1 / -1;
		padding: 0 0.5rem 0.375rem 2.375rem;
	}
</style>
