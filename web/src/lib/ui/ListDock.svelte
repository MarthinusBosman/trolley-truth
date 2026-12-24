<script lang="ts">
	import { rand } from '../i18n/format.ts';
	import { data, refresh, storeName } from '../data.svelte.ts';
	import { tr } from '../i18n/index.svelte.ts';
	import type { ListPlan } from '../listplan.svelte.ts';
	import { mine } from '../store.svelte.ts';
	import Dock from './Dock.svelte';
	import Icon from './Icon.svelte';
	import Store from './Store.svelte';
	/** Which store is the cheapest for this list, before anyone has to ask. A tap on it compares the stores. */
	let { plan, oncompare, onshop }: { plan: ListPlan; oncompare: () => void; onshop: (store: string) => void } = $props();
	const best = $derived(plan.best);
	const started = $derived(mine.items.some((i) => i.done));
	const store = $derived((started && mine.at) || best?.stores[0] || '');
</script>

{#if plan.failed}
	<Dock><p class="min-w-0 flex-1 text-[0.9375rem] leading-snug" role="status">{tr().list.needPrices}</p><button class="btn btn-label" onclick={refresh}>{tr().failed.again}</button></Dock>
{:else if best}
	<Dock busy={plan.busy}>
		<button class="now min-h-11 min-w-0 flex-1 text-left leading-tight" onclick={oncompare}>
			<span class="flex flex-wrap items-baseline gap-x-2.5"><span class="best-total fig text-[1.75rem] leading-none">{rand(best.total)}</span><Store id={best.stores[0]!} strong /></span>
			<span class="mt-1 flex items-center text-[0.9375rem] underline underline-offset-3">{tr().list.cheapestFor(best.picks.length, mine.items.length)}<Icon name="next" size={16} /></span>
		</button>
		<button class="btn btn-label px-5" aria-label={tr().where.shopAt(storeName(store))} onclick={() => onshop(store)}>{started ? tr().list.goOn : tr().list.shop}</button>
	</Dock>
{:else if plan.busy}
	<Dock><p class="waiting font-semibold" role="status">{data.status === 'loading' ? tr().list.getting : tr().list.working}</p></Dock>
{/if}

<style>
	.waiting {
		animation: wait 1.2s ease-in-out infinite alternate;
	}
	@keyframes wait {
		to {
			opacity: 0.6;
		}
	}
</style>
