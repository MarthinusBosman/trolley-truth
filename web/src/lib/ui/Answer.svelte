<script lang="ts">
	import { rand, shortDay, unitName } from '../i18n/format.ts';
	import { tr } from '../i18n/index.svelte.ts';
	import { oneBranch } from '../branch.ts';
	import { data, late, storeName } from '../data.svelte.ts';
	import type { StoreBest } from '../model.ts';
	import { forSize } from '../words.ts';
	import AddButton from './AddButton.svelte';
	import Needs from './Needs.svelte';
	import Price from './Price.svelte';
	import Store from './Store.svelte';
	/** The answer: a yellow price ticket with the price per litre big, what to buy under it, then the best buy at every other store. */
	let { title, stores, factor, unitLabel, day, asked = [], dear = [], rows = 9, count = 1, also = [] }: {
		title: string; /** cheapest first */ stores: StoreBest[]; factor: number; unitLabel: string; day: string;
		/** The stores that were looked in, to name the ones without an answer. */ asked?: string[];
		/** Stores that do sell it, at more than twice the best price. */ dear?: string[]; rows?: number;
		/** How many the shopper asked for ("2 x bread"). */ count?: number;
		/** Words typed that only another shop's title of the winner has. */ also?: string[];
	} = $props();
	const top = $derived(stores[0]!);
	const unit = (s: StoreBest) => (s.offer.unitPrice ?? 0) * factor;
	const without = $derived(asked.filter((id) => !dear.includes(id) && !stores.some((s) => s.offer.store === id)));
	/** Of these we have no prices of the last days. That is another thing than not selling it. */
	const old = $derived(data.stores.filter((s) => without.includes(s.id) && late(s)).map((s) => (s.lastDay ? `${s.name} (${shortDay(s.lastDay, data.today)})` : s.name)));
	const none = $derived(without.filter((id) => !data.stores.some((s) => s.id === id && late(s))).map(storeName));
	const branch = $derived(oneBranch(stores.slice(0, rows + 1).map((s) => s.offer.store)));
	/** Less than 1% apart is the same price to anyone with a trolley; "R0.01 more" is noise. */
	const extra = (s: StoreBest) => { const more = Math.round(unit(s)) - Math.round(unit(top)); return more * 100 >= unit(top) ? more : 0; };
</script>

<article class="answer" aria-label="{title}: {storeName(top.offer.store)}">
	{#key `${top.id}${top.offer.store}`}
		<div class="ticket">
			<p class="kicker">{title}</p>
			<p class="figure"><Price cents={unit(top)} raised /> <span class="per">{unitLabel}</span></p>
			<p class="at">{tr().row.at} <Store id={top.offer.store} strong /></p>
		</div>
	{/key}
	<div class="what">
		<div class="min-w-0 flex-1">
			<a href="/product?id={top.id}" class="link leading-tight font-bold">{top.name}</a>
			{#if also.length}<p class="mt-1 text-[0.9375rem] leading-snug text-muted">{tr().row.also(also.join(' '))}</p>{/if}
			<p class="mt-1 text-[0.9375rem] leading-snug">
				<b>{rand(top.offer.each)}</b>{#if top.offer.needs.buy && top.offer.needs.buy > 1}{' '}{tr().row.each}{/if} {top.offer.perKg ? unitName('per kg') : forSize(top.size)}
				<Needs needs={top.offer.needs} />
				{#if top.offer.onSpecial && top.offer.until}<span class="whitespace-nowrap">· {tr().product.ends(shortDay(top.offer.until, data.today))}</span>{/if}
				{#if count > 1 && !top.offer.needs.buy && !top.offer.perKg}<span class="font-semibold whitespace-nowrap">· {tr().home.forCount(rand(top.offer.each * count), count)}</span>{/if}
				{#if top.offer.seen}<span class="whitespace-nowrap text-muted">· {tr().row.seen(shortDay(top.offer.seen, data.today))}</span>{/if}
			</p>
		</div>
		<AddButton item={{ productId: top.id, count, label: top.name }} name={top.name} />
	</div>
	{#if stores.length > 1}
		<ul class="others" aria-label={tr().answer.rest}>
			{#each stores.slice(1, rows + 1) as s (s.offer.store)}
				<li>
					<a href="/product?id={s.id}" class="other">
						<span class="min-w-0">
							<span class="block leading-tight"><Store id={s.offer.store} strong /></span>
							<span class="detail">{s.name}, {rand(s.offer.each)}{#if s.offer.seen && s.offer.seen !== day}, {tr().row.seen(shortDay(s.offer.seen, data.today))}{/if} <Needs needs={s.offer.needs} />{#if s.offer.onSpecial && s.offer.until}, {tr().product.ends(shortDay(s.offer.until, data.today))}{/if}</span>
						</span>
						<span class="text-right"><Price cents={unit(s)} class="text-[1.625rem] leading-none" /><span class="block text-sm leading-tight text-muted">{extra(s) > 0 ? tr().answer.more(rand(extra(s))) : tr().answer.same}</span></span>
					</a>
				</li>
			{/each}
		</ul>
	{/if}
	{#if branch || ((none.length || dear.length || old.length) && data.stores.length)}<p class="border-t border-line px-4 py-2.5 text-sm text-muted">{#if dear.length}{tr().answer.dear(dear.map(storeName).join(', '))}{' '}{/if}{#if none.length}{tr().answer.none(none.join(', '))}{' '}{/if}{#if old.length}{tr().fresh.leftOut(old.join(', '))}{' '}{/if}{#if branch}{tr().fresh.oneBranch}{/if}</p>{/if}
</article>

<style>
	.answer {
		background: var(--paper);
		border-radius: 4px;
		clip-path: polygon(0 0, calc(100% - 1.75rem) 0, 100% 1.75rem, 100% 100%, 0 100%);
	}
	/* A swing ticket: one corner cut, a hole for the string. */
	.ticket {
		position: relative;
		padding: 0.75rem 1rem 0.875rem;
		background: var(--label);
		color: var(--label-ink);
		transform-origin: calc(100% - 1.8125rem) 1.8125rem;
		animation: hang 0.32s cubic-bezier(0.2, 0.9, 0.3, 1);
	}
	.ticket::after {
		content: '';
		position: absolute;
		top: 1.375rem;
		right: 1.375rem;
		width: 0.875rem;
		height: 0.875rem;
		border-radius: 50%;
		background: var(--rail);
		box-shadow: 0 0 0 2.5px var(--label-ink);
	}
	@keyframes hang {
		from {
			transform: rotate(-1.6deg) translateY(-3px);
		}
		60% {
			transform: rotate(0.5deg);
		}
	}
	.kicker {
		padding-right: 2.75rem;
		font-size: 1.0625rem;
		font-weight: 700;
		font-stretch: 88%;
		line-height: 1.2;
	}
	.figure {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		column-gap: 0.5rem;
		margin-top: 0.5rem;
		font-size: clamp(4.25rem, 22vw, 6.25rem);
		line-height: 0.82;
	}
	.per {
		font-size: 1.375rem;
		font-weight: 750;
		font-stretch: 78%;
		line-height: 1;
	}
	.at {
		margin-top: 0.625rem;
		font-size: 1.375rem;
		line-height: 1.15;
	}
	.what {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		padding: 0.75rem 0.75rem 0.75rem 1rem;
	}
	.others {
		border-top: 2px solid var(--ink);
	}
	.others li + li {
		border-top: 1px solid var(--line);
	}
	.other {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		align-items: center;
		gap: 1rem;
		min-height: 3.5rem;
		padding: 0.4375rem 1rem;
	}
	.other:hover {
		background: var(--sunk);
	}
	.detail {
		display: block;
		font-size: 0.875rem;
		line-height: 1.3;
		color: var(--muted);
	}
</style>
