<script lang="ts">
	import { rand } from '@tt/shared/format';
	import { data, plan, shopper } from '../data.svelte.ts';
	import type { ShopAnswer } from '../model.ts';
	import { mine } from '../store.svelte.ts';
	import { t } from '../text.ts';
	import Store from './Store.svelte';
	/** The answer to "where do I shop?" under the list, before anyone has to ask. */
	let { oncompare }: { oncompare: () => void } = $props();
	let a = $state.raw<ShopAnswer | null>(null);
	$effect(() => {
		const items = $state.snapshot(mine.items).map((i) => ({ ...i, done: false })), who = shopper(), cost = mine.prefs.tripCost;
		if (!data.build) return;
		plan(items, who, cost).then((r) => (a = r)).catch(() => {});
	});
	const best = $derived(a?.best);
</script>

{#if data.status !== 'failed' && (!a || best)}
	<div class="dock">
		<p class="min-w-0 flex-1 leading-tight" role="status">
			{#if best}
				<span class="flex flex-wrap items-baseline gap-x-2"><span class="fig text-[1.75rem] leading-none">{rand(best.total)}</span><Store id={best.stores[0]!} strong /></span>
				<span class="text-[0.9375rem]">{t().list.best(best.picks.length, mine.items.length)}</span>
			{:else}{t().list.working}{/if}
		</p>
		<button class="btn btn-label" onclick={oncompare}>{t().list.compare}</button>
	</div>
{/if}
