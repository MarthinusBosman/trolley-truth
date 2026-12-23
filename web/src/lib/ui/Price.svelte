<script lang="ts">
	import { rand } from '@tt/shared/format';
	/** Cents, set the way shelf labels do it: big rands, small raised cents. Reads as plain "R16.50" to machines and people. */
	let { cents, raised = false, class: cls = '' }: { cents: number; raised?: boolean; class?: string } = $props();
	const text = $derived(rand(cents));
</script>

{#if raised}<span class="fig {cls}">{text.slice(0, -3)}<span class="cents">{text.slice(-3)}</span></span>{:else}<span class="fig {cls}">{text}</span>{/if}

<style>
	.cents {
		font-size: 0.5em;
		vertical-align: 0.72em;
		line-height: 0;
	}
</style>
