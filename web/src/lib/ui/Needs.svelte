<script lang="ts">
	import { cardName } from '../data.svelte.ts';
	import type { RowOffer } from '../model.ts';
	/** What you must do to pay this price. Nothing is shown when anyone can walk in and pay it. */
	let { needs, class: cls = '' }: { needs: RowOffer['needs']; class?: string } = $props();
	const text = $derived(
		[needs.buy && needs.buy > 1 ? `when you buy ${needs.buy}` : '', needs.card ? `with ${cardName(needs.card)}` : ''].filter(Boolean).join(', ')
	);
</script>

{#if text}<span class="font-semibold {cls}">{text}</span>{/if}
