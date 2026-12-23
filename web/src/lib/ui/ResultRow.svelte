<script lang="ts">
	import { rand, shortDay, unitName } from '../i18n/format.ts';
	import { data } from '../data.svelte.ts';
	import { tr } from '../i18n/index.svelte.ts';
	import type { Row } from '../model.ts';
	import { forSize } from '../words.ts';
	import AddButton from './AddButton.svelte';
	import Needs from './Needs.svelte';
	import Price from './Price.svelte';
	import Store from './Store.svelte';
	let { row, factor, unitLabel, showKind = false }: { row: Row; factor: number; unitLabel: string; showKind?: boolean } = $props();
	const offer = $derived(row.offers[0]!);
	const others = $derived(row.offers.length - 1);
</script>

<li class="row">
	<p class="unit">
		{#if offer.unitPrice !== null}<Price cents={offer.unitPrice * (row.show?.factor ?? factor)} class="text-[1.625rem] leading-none" /><span class="block text-sm leading-tight text-muted">{row.show?.label ?? unitLabel}</span>
		{:else}<span class="block text-sm leading-tight text-muted">{tr().size.Unknown}</span>{/if}
	</p>
	<a href="/product?id={row.id}" class="name">{row.name}</a>
	<div class="where">
		<p class=" text-[0.9375rem] leading-snug">
			<Store id={offer.store} />
			{#if others > 0}<span class="text-muted">{tr().row.andMore(others)}</span>{/if}
			<span class="whitespace-nowrap text-muted">· {offer.seen ? shortDay(offer.seen, data.today) : ''}</span>
			{#if row.vat0}<span class="whitespace-nowrap text-muted">· {tr().row.noVat}</span>{/if}
			{#if showKind && row.typeName}<span class="whitespace-nowrap text-muted">· {row.typeName}</span>{/if}
			{#if offer.special && !offer.needs.card && !offer.needs.buy}<span class="ml-1 rounded-[3px] bg-label px-1 text-sm font-bold text-label-ink">{tr().row.special}</span>{/if}
			{#if !offer.inStock}<span class="font-semibold text-bad">{tr().row.out}</span>{/if}
			{#if offer.stale}<span class="font-semibold text-warn">{tr().row.older}</span>{/if}
		</p>
		{#if row.unsure.length}<span class="block text-[0.9375rem] leading-snug text-warn">{row.unsure.join(', ')}</span>{/if}
		<Needs needs={offer.needs} class="block text-[0.9375rem] leading-snug" />
	</div>
	<p class="shelf"><b>{rand(offer.each)}</b> <span class="text-muted">{offer.perKg ? unitName('per kg') : forSize(row.size)}</span></p>
	<AddButton item={{ productId: row.id, count: 1, label: row.name }} name={row.name} />
</li>

<style>
	.row {
		position: relative;
		display: grid;
		grid-template: 'unit name add' auto 'unit shelf add' auto 'unit where add' auto / 4.75rem minmax(0, 1fr) 2.75rem;
		align-items: center;
		column-gap: 0.75rem;
		padding: 0.75rem 0.75rem;
		border-top: 1px solid var(--line);
	}
	.row:first-child {
		border-top: 0;
	}
	.row:hover {
		background: var(--sunk);
	}
	.unit {
		grid-area: unit;
	}
	.where {
		grid-area: where;
		min-width: 0;
	}
	.shelf {
		grid-area: shelf;
		font-size: 0.9375rem;
		line-height: 1.3;
	}
	.name {
		grid-area: name;
		font-weight: 650;
		line-height: 1.25;
		display: block;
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
		grid-area: add;
		position: relative;
		z-index: 1;
	}
	@media (min-width: 640px) {
		.row {
			grid-template: 'unit name shelf add' auto 'unit where shelf add' auto / 6rem minmax(0, 1fr) 7.5rem 2.75rem;
			column-gap: 1rem;
			padding-inline: 1rem;
		}
		.shelf {
			text-align: right;
			font-size: 1rem;
		}
		.shelf > span {
			display: block;
			font-size: 0.875rem;
		}
	}
</style>
