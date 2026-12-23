<script lang="ts">
	import { aisleName, rand } from '../i18n/format.ts';
	import { data, listLines, plan, shopper, storeName } from '../data.svelte.ts';
	import { tr } from '../i18n/index.svelte.ts';
	import type { ListLine, Buy, ShopAnswer } from '../model.ts';
	import { mine, type SavedItem } from '../store.svelte.ts';
	import { say } from '../toast.svelte.ts';
	import Icon from './Icon.svelte';
	import Needs from './Needs.svelte';
	import { aisleIcon } from './icons.ts';
	/** The list while you walk: sorted by aisle, big ticks, works without signal, running total. */
	let { store = $bindable(null), ondone }: { store: string | null; ondone: () => void } = $props();
	let a = $state.raw<ShopAnswer | null>(null);
	let lines = $state.raw<ListLine[]>([]);
	$effect(() => {
		const items = $state.snapshot(mine.items).map((i) => ({ ...i, done: false })), who = shopper();
		if (!data.build) return;
		plan(items, who, 0).then((r) => (a = r)).catch(() => {});
		listLines(items, who).then((l) => (lines = l)).catch(() => {});
	});
	const choices = $derived(a?.singles.map((s) => s.stores[0]!) ?? []);
	const now = $derived(store && choices.includes(store) ? store : (choices[0] ?? null));
	const here = $derived(a?.singles.find((s) => s.stores[0] === now));
	const ORDER = ['Fruit', 'Bak', 'Meat', 'Dairy', 'Food', 'Pantry', 'Snack', 'Drink', 'House', 'Clean', 'Health', 'Baby', 'Pet', 'Frozen', 'Other'];
	const place = (aisle: string) => { const i = ORDER.findIndex((o) => aisle.startsWith(o)); return i < 0 ? ORDER.length - 2 : i; };
	const groups = $derived.by(() => {
		const m = new Map<string, { item: SavedItem; pick: Buy | undefined; miss: boolean; standIn: Buy | null }[]>();
		for (const item of mine.items) {
			const aisle = lines.find((l) => l.key === item.key)?.aisle ?? 'Other', miss = here?.missing.find((x) => x.key === item.key);
			(m.get(aisle) ?? m.set(aisle, []).get(aisle)!).push({ item, pick: here?.picks.find((p) => p.key === item.key), miss: !!here && !here.picks.some((p) => p.key === item.key), standIn: miss?.standIn ?? null });
		}
		return [...m].sort((x, y) => place(x[0]) - place(y[0]) || x[0].localeCompare(y[0]));
	});
	const cost = (done: boolean) => here?.picks.filter((p) => !!mine.items.find((i) => i.key === p.key)?.done === done).reduce((s, p) => s + p.cost, 0) ?? 0;
	const ticked = $derived(mine.items.filter((i) => i.done).length);
	const inTrolley = $derived(cost(true));
	const left = $derived(cost(false));
	function finish() {
		mine.finishShop(data.today);
		say(mine.items.length ? tr().shop.doneSome : tr().shop.doneAll);
		if (!mine.items.length) ondone();
	}
</script>

{#if choices.length}
	<label class="mb-4 flex flex-wrap items-center gap-2 font-semibold">{tr().shop.at}
		<select class="field w-auto min-w-44 font-bold" value={now} onchange={(e) => (store = e.currentTarget.value)}>
			{#each choices as c (c)}<option value={c}>{storeName(c)}</option>{/each}
		</select>
	</label>
{/if}
{#each groups as [aisle, rows] (aisle)}
	<section class="mb-5" aria-label={aisleName(aisle)}>
		<h2 class="mb-1.5 flex items-center gap-2 text-base"><Icon name={aisleIcon(aisle)} size={20} />{aisleName(aisle)}</h2>
		<ul class="sheet divide-y divide-line">
			{#each rows as r (r.item.key)}
				<li>
					<label class="flex min-h-16 items-center gap-3.5 py-2 pr-4 pl-3 {r.item.done ? 'bg-sunk' : ''}">
						<input type="checkbox" class="sr-only" checked={r.item.done} onchange={(e) => mine.tick(r.item.key, e.currentTarget.checked)} />
						<span class="big-tick"><Icon name="tick" size={28} /></span>
						<span class="min-w-0 flex-1 leading-snug">
							<span class="block text-lg leading-tight font-bold {r.item.done ? 'text-muted line-through' : ''}">{r.item.count > 1 ? `${r.item.count} x ` : ''}{r.item.label}</span>
							{#if r.pick}
								{#if r.pick.name !== r.item.label}<span class="block text-[0.9375rem]">{r.pick.packs !== r.item.count && r.pick.packs ? `${r.pick.packs} x ` : ''}{r.pick.name}</span>{/if}
								<Needs needs={r.pick.needs} class="block text-[0.9375rem]" />
							{:else if r.miss}<span class="block text-[0.9375rem] text-bad">{r.item.want?.type === '' ? tr().shop.notePrice : tr().shop.notSeen}{#if r.standIn}<span class="block text-muted">{tr().where.closest(r.standIn.name, rand(r.standIn.cost))}</span>{/if}</span>{/if}
						</span>
						{#if r.pick}<span class="fig text-xl">{rand(r.pick.cost)}</span>{/if}
					</label>
				</li>
			{/each}
		</ul>
	</section>
{/each}
<div class="total">
	<p class="min-w-0 flex-1 leading-tight" role="status"><span class="fig block text-3xl leading-none">{rand(inTrolley)}</span><span class="text-[0.9375rem]">{tr().shop.inTrolley(ticked, mine.items.length)} {left ? tr().shop.toGo(rand(left)) : ''}</span></p>
	<button class="btn btn-label" disabled={!ticked} onclick={finish}>{tr().shop.done}</button>
</div>

<style>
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
	.total {
		position: sticky;
		bottom: calc(4.75rem + env(safe-area-inset-bottom));
		display: flex;
		align-items: center;
		gap: 1rem;
		padding: 0.75rem 0.75rem 0.75rem 1rem;
		border-radius: 4px;
		background: var(--bar);
		color: var(--bar-ink);
		box-shadow: 0 4px 20px rgb(0 0 0 / 0.25);
	}
	.total .btn:disabled {
		opacity: 0.4;
	}
	@media (min-width: 768px) {
		.total {
			bottom: 1rem;
		}
	}
</style>
