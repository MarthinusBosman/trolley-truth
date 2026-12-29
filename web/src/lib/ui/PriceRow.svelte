<script lang="ts">
	import { rand, shortDay, unitName } from '../i18n/format.ts';
	import { tr } from '../i18n/index.svelte.ts';
	import { data, late } from '../data.svelte.ts';
	import type { Row } from '../model.ts';
	import { forSize } from '../words.ts';
	import AddButton from './AddButton.svelte';
	import Needs from './Needs.svelte';
	import Price from './Price.svelte';
	import Store from './Store.svelte';
	/** One product in the list of results: the price per litre first, then what it is, what you pay and where. */
	let { row, factor, unitLabel, day, showKind = false }: { row: Row; factor: number; unitLabel: string; /** the day of the list; only another day is shown */ day: string; showKind?: boolean } = $props();
	const offer = $derived(row.offers[0]!);
	const others = $derived(new Set(row.offers.map((o) => o.store)).size - 1);
	/** `seen` is the day of the store. A product that was not in its list that day was seen earlier; when, stands on its own page. */
	const lost = $derived(offer.stale && !data.stores.some((s) => s.id === offer.store && late(s)));
	/** The special is over and we don't know what it costs now. */
	const unknown = $derived(!!offer.ended && !offer.normal);
	const otherDay = $derived(offer.seen && offer.seen !== day && !lost ? offer.seen : null);
</script>

<li class="row">
	<p class="unit">
		{#if unknown}<span class="block text-sm leading-tight text-muted">{tr().fresh.unknown}</span>
		{:else if offer.unitPrice !== null}<Price cents={offer.unitPrice * (row.show?.factor ?? factor)} class="text-[1.75rem] leading-none" /><span class="block text-sm leading-tight text-muted">{row.show?.label ?? unitLabel}</span>
		{:else}<span class="block text-sm leading-tight text-muted">{tr().size.Unknown}</span>{/if}
	</p>
	<div class="min-w-0">
		<a href="/product?id={row.id}" class="name">{row.name}</a>
		<p class="shelf">{#if !unknown}<b>{rand(offer.each)}</b>{' '}{/if}{offer.perKg ? unitName('per kg') : forSize(row.size)} {tr().row.at} <Store id={offer.store} />{#if others > 0}<span class="text-muted">{' '}{tr().row.andMore(others)}</span>{/if}</p>
		{#if !unknown}<Needs needs={offer.needs} class="block text-[0.9375rem] leading-snug" />{/if}
		{#if (showKind && row.typeName) || row.unsure.length || !offer.inStock || offer.stale || otherDay || row.also}
			<p class="text-[0.9375rem] leading-snug">
				{#if !offer.inStock}<span class="font-semibold text-bad">{tr().row.out}.</span>{/if}
				{#if offer.ended}<span class="font-semibold text-warn">{tr().fresh.ended(shortDay(offer.ended, data.today))}</span>{#if offer.normal}{' '}<span class="text-muted">{tr().fresh.normal}</span>{/if}
				{:else if offer.stale}<span class="font-semibold text-warn">{tr().row.older}.</span>{/if}
				{#if row.unsure.length}<span class="text-warn">{row.unsure.join(', ')}.</span>{/if}
				{#if row.also}<span class="text-muted">{tr().row.also(row.also.join(' '))}</span>{/if}
				{#if showKind && row.typeName}<span class="text-muted">{row.typeName}</span>{/if}
				{#if otherDay}<span class="whitespace-nowrap text-muted">{tr().row.seen(shortDay(otherDay, data.today))}</span>{/if}
			</p>
		{/if}
	</div>
	<AddButton item={{ productId: row.id, count: 1, label: row.name }} name={row.name} />
</li>

<style>
	.row {
		position: relative;
		display: grid;
		grid-template-columns: 5rem minmax(0, 1fr) 2.75rem;
		align-items: center;
		column-gap: 0.75rem;
		padding: 0.75rem;
		border-top: 1px solid var(--line);
	}
	.row:first-child {
		border-top: 0;
	}
	.row:hover {
		background: var(--sunk);
	}
	.unit {
		align-self: start;
		padding-top: 0.125rem;
	}
	.shelf {
		margin-top: 0.125rem;
		font-size: 0.9375rem;
		line-height: 1.35;
	}
	.name {
		display: block;
		font-weight: 650;
		line-height: 1.25;
	}
	.name::after {
		content: '';
		position: absolute;
		inset: 0;
	}
	.name:hover {
		text-decoration: underline;
		text-underline-offset: 3px;
	}
	.row :global(.btn) {
		position: relative;
		z-index: 1;
	}
	@media (min-width: 640px) {
		.row {
			grid-template-columns: 6rem minmax(0, 1fr) 2.75rem;
			padding-inline: 1rem;
		}
	}
</style>
