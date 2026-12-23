<script lang="ts">
	import { data } from '../data.svelte.ts';
	/** Store name with its colour. The name is always there in text, so the colour is only a help. */
	let { id, strong = false }: { id: string; strong?: boolean } = $props();
	const store = $derived(data.stores.find((s) => s.id === id));
</script>

<span class="inline-flex min-w-0 items-baseline gap-1.5 {strong ? 'font-bold' : 'font-semibold'}">
	<span class="dot" style:background-color={store?.colour ?? 'var(--edge)'} aria-hidden="true"></span><span class="min-w-0">{store?.name ?? id}</span>
</span>

<style>
	.dot {
		flex: none;
		width: 0.7em;
		height: 0.7em;
		margin-left: 2px;
		border-radius: 2px;
		box-shadow: 0 0 0 1px var(--paper), 0 0 0 2px color-mix(in oklab, currentColor 45%, transparent);
	}
</style>
