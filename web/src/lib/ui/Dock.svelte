<script lang="ts">
	import type { Snippet } from 'svelte';
	/** The dark bar that stays within reach of the thumb. `busy`: the figures on it are of a moment ago. */
	let { busy = false, children }: { busy?: boolean; children: Snippet } = $props();
</script>

<div class={['dock', { busy }]} aria-busy={busy}>{@render children()}</div>

<style>
	.dock {
		position: sticky;
		bottom: calc(4.5rem + env(safe-area-inset-bottom));
		z-index: 10;
		display: flex;
		align-items: center;
		gap: 0.75rem;
		min-height: 4.5rem;
		padding: 0.5rem 0.75rem 0.5rem 1rem;
		border-radius: 4px;
		background: var(--bar);
		color: var(--bar-ink);
		box-shadow: 0 0 0 1px color-mix(in oklab, var(--edge) 55%, transparent), 0 4px 20px rgb(0 0 0 / 0.25);
	}
	/* Not at once: most answers come within a blink. */
	.busy :global(.now) {
		opacity: 0.45;
		transition: opacity 0.2s 0.3s;
	}
	/* A message goes above the bar, and so does a line that the keyboard reaches. */
	:global(html:has(.dock)) {
		scroll-padding-bottom: 10.5rem;
	}
	:global(html:has(.dock) .toast-wrap) {
		bottom: calc(9.75rem + env(safe-area-inset-bottom));
	}
	@media (min-width: 768px) {
		.dock {
			bottom: 1rem;
		}
		:global(html:has(.dock) .toast-wrap) {
			bottom: 6.5rem;
		}
	}
</style>
