<script lang="ts">
	import type { Filter } from '@tt/shared/meals/sort';
	import { kitchen } from './kitchen.svelte.ts';
	const NAMES: { id: Filter; name: string }[] = [
		{ id: 'cheap', name: 'Under R20 a serving' }, { id: 'quick', name: '30 minutes' }, { id: 'veg', name: 'No meat or fish' }, { id: 'nopork', name: 'No pork' }, { id: 'few', name: '6 things to buy or fewer' }
	];
	const flip = (f: Filter) => { kitchen.filters = kitchen.filters.includes(f) ? kitchen.filters.filter((x) => x !== f) : [...kitchen.filters, f]; kitchen.limit = 24; };
</script>

<div class="-mx-4 md:mx-0"><div class="rail-scroll px-4 md:flex-wrap md:overflow-visible md:px-0" role="group" aria-label="Only show">
	{#each NAMES as f (f.id)}<button class="chip" aria-pressed={kitchen.filters.includes(f.id)} onclick={() => flip(f.id)}>{f.name}</button>{/each}
</div></div>
{#if kitchen.filters.includes('nopork')}<p class="mt-2 max-w-prose text-[0.9375rem] text-muted">“No pork” leaves out pork and things that often contain it, such as wors, viennas and polony. It does not mean halaal certified: look for the mark on the pack.</p>{/if}
{#if kitchen.filters.includes('veg')}<p class="mt-2 max-w-prose text-[0.9375rem] text-muted">These meals use no meat, fish or meat stock. Some use eggs, milk or cheese.</p>{/if}
