<script lang="ts">
	import { rand, shortDay, sizeText } from '@tt/shared/format';
	import { toItems } from '@tt/shared/meals/list';
	import type { Bill } from '@tt/shared/meals/price';
	import { data, storeName } from '../data.svelte.ts';
	import { mine } from '../store.svelte.ts';
	import { say } from '../toast.svelte.ts';
	import { plural } from '../words.ts';
	import Icon from '../ui/Icon.svelte';
	import Needs from '../ui/Needs.svelte';
	import Store from '../ui/Store.svelte';
	import { kitchen } from './kitchen.svelte.ts';
	/** The till slip: what to buy at one store, and what the same costs at the others. */
	let { bills, title, chosen = $bindable(null) }: { bills: Bill[]; title: string; chosen?: string | null } = $props();
	const bill = $derived(bills.find((b) => b.store === chosen) ?? bills[0]!);
	/** A store that lacks half the things is no choice. */
	const shown = $derived(bills.filter((b) => b.missing.length <= 3));
	const name = (key: string) => kitchen.by.get(key)?.name ?? key;
	const items = $derived(toItems(bill.buys, kitchen.by));
	const seen = $derived([...new Set(bill.buys.flatMap((b) => b.lines.map((l) => l.pack.seen)))].sort());
	const guess = $derived(bill.buys.some((b) => b.lines.some((l) => l.pack.guess)));
	function add() {
		const before = $state.snapshot(mine.items) as typeof mine.items;
		for (const i of items) mine.add(i);
		say(`${plural(items.length, 'thing')} added to your list`, { label: 'Undo', run: () => mine.takeList(before, 'replace') });
	}
</script>

<section class="slip p-4 pb-7" aria-label={title}>
	<h2 class="mb-1">{title}</h2>
	{#if bill.buys.length}
		<p class="mb-2 text-[0.9375rem]">Whole packs at <Store id={bill.store} strong /></p>
		<ul class="border-y border-line">
			{#each bill.buys as b (b.key)}
				{#each b.lines as l (l.pack.id)}
					<li class="border-b border-line py-2 leading-tight last:border-b-0">
						<div class="flex items-end">
							<a class="min-w-0 font-semibold hover:underline" href="/product?id={l.pack.id}">{l.n > 1 ? `${l.n} x ` : ''}{l.pack.name}</a>
							<span class="leader" aria-hidden="true"></span><span class="font-semibold">{rand(l.cost)}</span>
						</div>
						<p class="text-sm text-muted">{l.grams != null ? `${sizeText(l.grams, 'g')} at ${rand(l.pack.price)} per kg, ` : ''}for the {name(b.key)}{l.pack.guess ? ', size not on the label' : ''}<Needs needs={l.needs} class="block text-ink" /></p>
					</li>
				{/each}
			{/each}
		</ul>
		<p class="mt-3 flex items-end text-lg font-bold"><span>At the till</span><span class="leader" aria-hidden="true"></span><span class="fig text-3xl leading-none">{rand(bill.till)}</span></p>
	{:else}<p>You have everything for this.</p>{/if}
	{#if bill.missing.length}<p class="mt-2 font-semibold text-bad">{storeName(bill.store)} has no {bill.missing.map(name).join(', ')} that we can price.</p>{/if}
	{#if bill.home.length}<p class="mt-2 text-[0.9375rem] text-muted">Not in this total, because you have it: {bill.home.map((b) => name(b.key)).join(', ')}. Buying all of that would cost {rand(bill.cupboard)} more.</p>{/if}
	{#if items.length}<button class="btn btn-main mt-3 w-full" onclick={add}><Icon name="plus" size={20} />Add {plural(items.length, 'thing')} to my list</button>{/if}
	{#if shown.length > 1}
		<h3 class="mt-4 mb-1 font-bold">The same at each store</h3>
		<div class="grid gap-1.5" role="group" aria-label="Store">
			{#each shown as b (b.store)}
				<button class="row" aria-pressed={b.store === bill.store} onclick={() => (chosen = b.store)}>
					<Store id={b.store} /><span class="leader" aria-hidden="true"></span>
					<span class="text-right">{#if b.missing.length}<span class="block text-sm">without {b.missing.map(name).join(', ')}</span>{/if}<b>{rand(b.till)}</b></span>
				</button>
			{/each}
		</div>
	{/if}
	{#if seen.length}<p class="mt-3 text-sm text-muted">Prices seen {seen.length > 1 ? `from ${shortDay(seen[0]!, data.today)} to ${shortDay(seen.at(-1)!, data.today)}` : `on ${shortDay(seen[0]!, data.today)}`}. Tap a product to see it at the store.{guess ? ' Where the label has no size we use a careful guess.' : ''}</p>{/if}
</section>

<style>
	.row {
		display: flex;
		align-items: center;
		min-height: 2.75rem;
		padding: 0.25rem 0.75rem;
		border: 1.5px solid var(--line);
		border-radius: 4px;
		text-align: left;
		line-height: 1.2;
	}
	.row:hover {
		border-color: var(--ink);
	}
	.row[aria-pressed='true'] {
		border-color: var(--ink);
		box-shadow: inset 4px 0 0 var(--label);
	}
</style>
