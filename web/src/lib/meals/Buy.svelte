<script lang="ts">
	import { decimals, rand, shortDay, sizeText } from '../i18n/format.ts';
	import { tr } from '../i18n/index.svelte.ts';
	import Rich from '../i18n/Rich.svelte';
	import { oneBranch } from '../branch.ts';
	import { toItems } from '@tt/shared/meals/list';
	import type { Bill } from '@tt/shared/meals/price';
	import { data, storeName } from '../data.svelte.ts';
	import { mine } from '../store.svelte.ts';
	import { say } from '../toast.svelte.ts';
	import Icon from '../ui/Icon.svelte';
	import Needs from '../ui/Needs.svelte';
	import Store from '../ui/Store.svelte';
	import { kitchen } from './kitchen.svelte.ts';
	/** The till slip: what to buy at one store, and what the same costs at the others. */
	let { bills, title, chosen = $bindable(null) }: { bills: Bill[]; title: string; chosen?: string | null } = $props();
	const bill = $derived(bills.find((b) => b.store === chosen) ?? bills[0]!);
	/** A store that lacks half the things is no choice. */
	const shown = $derived(bills.filter((b) => b.missing.length <= 3));
	const name = (key: string) => tr().meals.cook?.names[key]?.name ?? kitchen.by.get(key)?.name ?? key;
	/** Goods by weight get a name of ours ("Beef mince, 500 g"), so that one goes on the list in the language on the screen. */
	const named = $derived(new Map([...kitchen.by].map(([key, i]) => [key, { want: i.want, name: name(key).replace(/, met been/, '') }])));
	const items = $derived(toItems(bill.buys, named).map((i) => (i.want ? { ...i, label: decimals(i.label), want: { ...i.want, text: decimals(i.want.text) } } : i)));
	const seen = $derived([...new Set(bill.buys.flatMap((b) => b.lines.map((l) => l.pack.seen)))].sort());
	const guess = $derived(bill.buys.some((b) => b.lines.some((l) => l.pack.guess)));
	function add() {
		const before = $state.snapshot(mine.items) as typeof mine.items;
		for (const i of items) mine.add(i);
		say(tr().meals.added(items.length), { label: tr().list.undo, run: () => mine.takeList(before, 'replace') });
	}
</script>

<section class="slip p-4 pb-7" aria-label={title}>
	<h2 class="mb-1">{title}</h2>
	{#if bill.buys.length}
		<p class="mb-2 text-[0.9375rem]"><Rich text={tr().meals.packsAt} stores={{ store: bill.store }} /></p>
		<ul class="border-y border-line">
			{#each bill.buys as b (b.key)}
				{#each b.lines as l (l.pack.id)}
					<li class="border-b border-line py-2 leading-tight last:border-b-0">
						<div class="flex items-end">
							<a class="min-w-0 font-semibold hover:underline" href="/product?id={l.pack.id}">{l.n > 1 ? `${l.n} x ` : ''}{l.pack.name}</a>
							<span class="leader" aria-hidden="true"></span><span class="font-semibold">{rand(l.cost)}</span>
						</div>
						<p class="text-sm text-muted">{l.grams != null ? tr().meals.loose(sizeText(l.grams, 'g'), rand(l.pack.price)) : ''}{tr().meals.forThe(name(b.key))}{l.pack.guess ? tr().meals.noSize : ''}<Needs needs={l.needs} class="block text-ink" /></p>
					</li>
				{/each}
			{/each}
		</ul>
		<p class="mt-3 flex items-end text-lg font-bold"><span>{tr().meals.till}</span><span class="leader" aria-hidden="true"></span><span class="fig text-3xl leading-none">{rand(bill.till)}</span></p>
	{:else}<p>{tr().meals.haveThis}</p>{/if}
	{#if bill.missing.length}<p class="mt-2 font-semibold text-bad">{tr().meals.lacks(storeName(bill.store), bill.missing.map(name).join(', '))}</p>{/if}
	{#if bill.home.length}<p class="mt-2 text-[0.9375rem] text-muted">{tr().meals.home(bill.home.map((b) => name(b.key)).join(', '), rand(bill.cupboard))}</p>{/if}
	{#if items.length}<button class="btn btn-main mt-3 w-full" onclick={add}><Icon name="plus" size={20} />{tr().meals.addAll(items.length)}</button>{/if}
	{#if shown.length > 1}
		<h3 class="mt-4 mb-1 font-bold">{tr().meals.eachStore}</h3>
		<div class="grid gap-1.5" role="group" aria-label={tr().specials.store}>
			{#each shown as b (b.store)}
				<button class="row" aria-pressed={b.store === bill.store} onclick={() => (chosen = b.store)}>
					<Store id={b.store} /><span class="leader" aria-hidden="true"></span>
					<span class="text-right">{#if b.missing.length}<span class="block text-sm">{tr().meals.without(b.missing.map(name).join(', '))}</span>{/if}<b>{rand(b.till)}</b></span>
				</button>
			{/each}
		</div>
	{/if}
	{#if seen.length}<p class="mt-3 text-sm text-muted">{seen.length > 1 ? tr().meals.seenFrom(shortDay(seen[0]!, data.today), shortDay(seen.at(-1)!, data.today)) : tr().meals.seenOn(shortDay(seen[0]!, data.today))} {tr().meals.tap}{guess ? ` ${tr().meals.guess}` : ''}{#if oneBranch([bill, ...shown].map((b) => b.store))}{' '}{tr().fresh.oneBranch}{/if}</p>{/if}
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
