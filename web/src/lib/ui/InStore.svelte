<script lang="ts">
	import { aisleName, rand } from '../i18n/format.ts';
	import { data, storeName } from '../data.svelte.ts';
	import { tr } from '../i18n/index.svelte.ts';
	import { oneBranch } from '../branch.ts';
	import type { ListPlan } from '../listplan.svelte.ts';
	import type { Buy } from '../model.ts';
	import { mine, type SavedItem } from '../store.svelte.ts';
	import Dock from './Dock.svelte';
	import Icon from './Icon.svelte';
	import Needs from './Needs.svelte';
	import Which from './Which.svelte';
	import { aisleIcon } from './icons.ts';
	/**
	 * The list while you walk: sorted by aisle, big ticks, works without signal, running total.
	 * A ticked line stays where it is, because a line that moves up under a thumb gets ticked by mistake. Hiding them is a tap of its own.
	 */
	let { plan, ondone }: { plan: ListPlan; ondone: () => void } = $props();
	let hide = $state(false);
	const choices = $derived(plan.answer?.singles.map((s) => s.stores[0]!) ?? []);
	const now = $derived(mine.at && choices.includes(mine.at) ? mine.at : (choices[0] ?? null));
	const here = $derived(plan.answer?.singles.find((s) => s.stores[0] === now));
	/** As most stores are laid out, with the frozen food last so that it stays frozen. */
	const ORDER = ['Fruit & vegetables', 'Bakery', 'Deli & ready meals', 'Meat, chicken & fish', 'Dairy & eggs', 'Breakfast & spreads', 'Food cupboard', 'Oils, sauces & spices', 'Tea & coffee', 'Snacks & sweets', 'Cold drinks', 'Baby', 'Toiletries', 'Health', 'Household & paper', 'Cleaning & laundry', 'Pets', 'Frozen', 'Other'];
	const place = (aisle: string) => { const i = ORDER.indexOf(aisle); return i < 0 ? ORDER.length : i; };
	const picks = $derived(new Map<string, Buy>(here?.picks.map((p) => [p.key, p]) ?? []));
	const standIns = $derived(new Map(here?.missing.map((m) => [m.key, m.standIn]) ?? []));
	const groups = $derived.by(() => {
		const m = new Map<string, SavedItem[]>();
		for (const item of mine.items) {
			const aisle = plan.line.get(item.key)?.aisle ?? 'Other';
			(m.get(aisle) ?? m.set(aisle, []).get(aisle)!).push(item);
		}
		return [...m].sort((x, y) => place(x[0]) - place(y[0]));
	});
	const shown = $derived(hide ? groups.map(([a, items]) => [a, items.filter((i) => !i.done)] as const).filter(([, items]) => items.length) : groups);
	const ticked = $derived(mine.items.filter((i) => i.done).length);
	const cost = (done: boolean) => mine.items.reduce((s, i) => s + (i.done === done ? (picks.get(i.key)?.cost ?? 0) : 0), 0);
	const left = $derived(cost(false));
</script>

<div class="mb-3 flex flex-wrap items-center gap-2">
	{#if choices.length}
		<label class="flex min-w-0 flex-[1_1_13.5rem] items-center gap-2 font-semibold whitespace-nowrap">{tr().shop.at}
			<select class="field min-w-0 flex-1 font-bold" value={now} onchange={(e) => mine.setAt(e.currentTarget.value)}>
				{#each choices as c (c)}<option value={c}>{storeName(c)}</option>{/each}
			</select>
		</label>
	{/if}
	<button class="chip" aria-pressed={hide} disabled={!ticked && !hide} onclick={() => (hide = !hide)}>{tr().shop.hide}</button>
</div>
<div class="sheet mb-3 overflow-clip">
	{#each shown as [aisle, items] (aisle)}
		<section aria-label={aisleName(aisle)}>
			<h2 class="aisle"><Icon name={aisleIcon(aisle)} size={18} />{aisleName(aisle)}</h2>
			<ul class="divide-y divide-line">
				{#each items as item (item.key)}
					{const pick = $derived(picks.get(item.key))}
					{const standIn = $derived(standIns.get(item.key))}
					{const ask = $derived(plan.line.get(item.key)?.ask)}
					<li>
						<label class="flex min-h-15 items-center gap-3 py-1.5 pr-4 pl-3 {item.done ? 'bg-sunk' : ''}">
							<input type="checkbox" class="sr-only" checked={item.done} onchange={(e) => mine.tick(item.key, e.currentTarget.checked)} />
							<span class="big-tick"><Icon name="tick" size={28} /></span>
							<span class="what min-w-0 flex-1 leading-snug">
								<span class="block text-lg leading-tight font-bold {item.done ? 'text-muted line-through' : ''}">{item.count > 1 ? `${item.count} x ` : ''}{item.label}</span>
								{#if pick}
									{#if pick.name !== item.label}<span class="block text-[0.9375rem]">{pick.packs !== item.count && pick.packs ? `${pick.packs} x ` : ''}{pick.name}</span>{/if}
									<Needs needs={pick.needs} class="block text-[0.9375rem]" />
									{#if pick.apart}<span class="block text-[0.9375rem] text-muted">{tr().list.noPlain}</span>{/if}
								{:else if ask}<!-- Below, where a tap does not tick the line. -->
								{:else if item.want?.type === ''}<span class="block text-[0.9375rem] text-muted">{tr().shop.notePrice}</span>
								{:else if here}<span class="block text-[0.9375rem] text-bad">{tr().shop.notSeen}</span>{#if standIn}<span class="block text-[0.9375rem] text-muted">{tr().where.closest(standIn.name, rand(standIn.cost))}</span>{/if}{/if}
							</span>
							{#if pick}<span class="fig text-xl">{rand(pick.cost)}</span>{/if}
						</label>
						{#if ask && !item.done}
							<details class="pr-4 pl-[4.25rem]"><summary class="-mt-2 flex min-h-11 items-center gap-1 text-[0.9375rem] font-semibold underline underline-offset-3">{tr().shop.which}<Icon name="down" size={16} /></summary><div class="pb-3"><Which {item} {ask} /></div></details>
						{/if}
					</li>
				{/each}
			</ul>
		</section>
	{:else}<p class="p-5 font-semibold">{tr().shop.allIn}</p>{/each}
</div>
{#if here?.picks.length && oneBranch(here.stores)}<p class="mb-3 text-sm text-muted">{tr().fresh.oneBranch}</p>{/if}
<Dock>
	<p class="total min-w-0 flex-1 leading-tight" role="status">
		{#if here}<span class="fig block text-3xl leading-none">{rand(cost(true))}</span>{:else if plan.failed}{tr().list.needPrices}{:else if plan.busy}{data.status === 'loading' ? tr().list.getting : tr().list.working}{/if}
		<span class="text-[0.9375rem]">{tr().shop.inTrolley(ticked, mine.items.length)}{left ? ` ${tr().shop.toGo(rand(left))}` : ''}</span>
	</p>
	<button class="btn btn-label" disabled={!ticked} onclick={ondone}>{tr().shop.done}</button>
</Dock>

<style>
	.aisle {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		min-height: 2rem;
		padding: 0 0.75rem;
		background: var(--line);
		font-size: 1rem;
	}
	.what {
		overflow-wrap: anywhere;
	}
	.big-tick {
		display: grid;
		place-items: center;
		flex: none;
		width: 2.75rem;
		height: 2.75rem;
		border: 2.5px solid var(--edge);
		border-radius: 4px;
		color: transparent;
	}
	:checked + .big-tick {
		background: var(--label);
		border-color: var(--label);
		color: var(--label-ink);
	}
	label:has(:focus-visible) {
		outline: 3px solid var(--info);
		outline-offset: -3px;
	}
	button:disabled {
		opacity: 0.45;
	}
</style>
