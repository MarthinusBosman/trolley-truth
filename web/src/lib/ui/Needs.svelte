<script lang="ts">
	import { cardName } from '../data.svelte.ts';
	import { tr } from '../i18n/index.svelte.ts';
	import type { RowOffer } from '../model.ts';
	/** What you must do to pay this price. Nothing is shown when anyone can walk in and pay it. */
	let { needs, class: cls = '' }: { needs: RowOffer['needs']; class?: string } = $props();
	const text = $derived(
		[needs.buy && needs.buy > 1 ? tr().needs.buy(needs.buy) : '', needs.card ? tr().needs.card(cardName(needs.card)) : ''].filter(Boolean).join(', ')
	);
</script>

{#if text}<span class="font-semibold {cls}">{text}</span>{/if}
