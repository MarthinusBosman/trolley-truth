<script lang="ts">
	import { data } from '../data.svelte.ts';
	import { tr } from '../i18n/index.svelte.ts';
	import { mine } from '../store.svelte.ts';
	import Store from '../ui/Store.svelte';
	import { here } from './here.svelte.ts';
	/** `has`: shops where we know a price; they come first. */
	let { has = [], onpick }: { has?: string[]; onpick?: () => void } = $props();
	const mineFirst = (id: string) => Number(has.includes(id)) * 2 + Number(mine.prefs.stores.includes(id));
	const shops = $derived([...data.stores].sort((a, b) => mineFirst(b.id) - mineFirst(a.id)));
	function pick(id: string) {
		here.set(here.store === id ? null : id);
		onpick?.();
	}
</script>

<fieldset class="min-w-0">
	<legend class="mb-1 font-bold">{tr().scan.shop}</legend>
	<div class="-mx-4 md:mx-0"><div class="rail-scroll px-4 md:flex-wrap md:px-0">
		{#each shops as s (s.id)}<button type="button" class="chip" aria-pressed={here.store === s.id} onclick={() => pick(s.id)}><Store id={s.id} /></button>{/each}
	</div></div>
</fieldset>
