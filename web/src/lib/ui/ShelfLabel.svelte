<script lang="ts">
	import { rand, shortDay, unitName } from '../i18n/format.ts';
	import { data, storeName } from '../data.svelte.ts';
	import { tr } from '../i18n/index.svelte.ts';
	import type { Row } from '../model.ts';
	import { forSize } from '../words.ts';
	import AddButton from './AddButton.svelte';
	import Needs from './Needs.svelte';
	import Price from './Price.svelte';
	import Store from './Store.svelte';
	/** The answer: a yellow shelf label with the unit price big and the shelf price small. */
	let { row, factor, unitLabel, title, small = false, wide = false, count = 1 }: { /** How many the shopper asked for ("2 x bread"). */ count?: number; wide?: boolean; row: Row; factor: number; unitLabel: string; title: string; small?: boolean } = $props();
	const offer = $derived(row.offers[0]!);
	const unit = $derived((offer.unitPrice ?? 0) * factor);
</script>

<article class={['label', { small, wide }]} aria-label="{title}: {storeName(offer.store)}">
	<div class="top">
		<p class="kicker">{title}</p>
		<p class="figure"><Price cents={unit} raised /> <span class="per">{unitLabel}</span></p>
		<p class="at"><span class="font-medium">{tr().row.at}</span> <Store id={offer.store} strong /></p>
	</div>
	<div class="strip">
		<div class="min-w-0 flex-1">
			<a href="/product?id={row.id}" class="link leading-tight font-bold">{row.name}</a>
			<p class="mt-1 text-[0.9375rem] leading-snug text-muted">
				<Price cents={offer.each} class="text-lg text-ink" />{#if offer.needs.buy && offer.needs.buy > 1}{' '}{tr().row.each}{/if} {offer.perKg ? unitName('per kg') : forSize(row.size)}
				<Needs needs={offer.needs} class="text-ink" />
				{#if count > 1 && !offer.needs.buy && !offer.perKg}<span class="font-semibold whitespace-nowrap text-ink">· {tr().home.forCount(rand(offer.each * count), count)}</span>{/if}
				<span class="whitespace-nowrap">· {tr().row.seen(offer.seen ? shortDay(offer.seen, data.today) : '')}</span>
				{#if row.vat0}<span class="whitespace-nowrap">· {tr().row.noVat}</span>{/if}
			</p>
		</div>
		<AddButton item={{ productId: row.id, count, label: row.name }} name={row.name} />
	</div>
</article>

<style>
	.label {
		display: flex;
		flex-direction: column;
		border-radius: 5px;
		background: var(--label);
		color: var(--label-ink);
		box-shadow: var(--shadow);
		overflow: clip;
	}
	.top {
		flex: 1;
		padding: 0.75rem 1rem 0.875rem;
	}
	.kicker {
		font-weight: 750;
		font-stretch: 88%;
		font-size: 1.0625rem;
		line-height: 1.2;
	}
	.figure {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		column-gap: 0.5rem;
		margin-top: 0.375rem;
		font-size: clamp(4rem, 21vw, 6rem);
		line-height: 0.86;
	}
	.per {
		font-size: 1.375rem;
		font-weight: 750;
		font-stretch: 80%;
		line-height: 1;
	}
	.at {
		margin-top: 0.625rem;
		font-size: 1.375rem;
		line-height: 1.15;
	}
	.strip {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		margin: 0 4px 4px;
		padding: 0.625rem 0.625rem 0.625rem 0.75rem;
		border-radius: 3px;
		background: var(--paper);
		color: var(--ink);
	}
	@media (min-width: 768px) {
		.wide {
			flex-direction: row;
		}
		.wide .strip {
			flex: 0 0 44%;
			margin: 4px 4px 4px 0;
			padding: 1rem;
		}
	}
	.small {
		background: var(--paper);
		color: var(--ink);
	}
	.small .figure {
		font-size: 2.75rem;
	}
	.small .per,
	.small .at {
		font-size: 1.0625rem;
	}
	.small .strip {
		border-top: 1px solid var(--line);
		border-radius: 0;
		margin: 0;
	}
</style>
