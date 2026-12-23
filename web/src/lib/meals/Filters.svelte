<script lang="ts">
	import { FILTERS, type Filter } from '@tt/shared/meals/sort';
	import { tr } from '../i18n/index.svelte.ts';
	import { kitchen } from './kitchen.svelte.ts';
	const flip = (f: Filter) => { kitchen.filters = kitchen.filters.includes(f) ? kitchen.filters.filter((x) => x !== f) : [...kitchen.filters, f]; kitchen.limit = 24; };
</script>

<div class="-mx-4 md:mx-0"><div class="rail-scroll px-4 md:flex-wrap md:overflow-visible md:px-0" role="group" aria-label={tr().meals.filters}>
	{#each FILTERS as f (f)}<button class="chip" aria-pressed={kitchen.filters.includes(f)} onclick={() => flip(f)}>{tr().meals.filter[f]}</button>{/each}
</div></div>
{#if kitchen.filters.includes('nopork')}<p class="mt-2 max-w-prose text-[0.9375rem] text-muted">{tr().meals.noporkNote}</p>{/if}
{#if kitchen.filters.includes('veg')}<p class="mt-2 max-w-prose text-[0.9375rem] text-muted">{tr().meals.vegNote}</p>{/if}
