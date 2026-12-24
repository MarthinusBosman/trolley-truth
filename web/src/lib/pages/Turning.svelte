<script lang="ts" generics="T">
	import type { Snippet } from 'svelte';
	import type { Later } from '../later.ts';
	/**
	 * A part of a page made in advance that changes when a special ends. What it says from a later day on waits in a <template>, which no reader and no
	 * search engine sees; static/theme.js puts it in place on that day. Without a script the page stays as it was made, and says until when a special holds.
	 */
	let { now, later = [], as = 'div', class: kind = 'contents', children }: {
		now: T; later?: Later<T>[]; as?: string; class?: string;
		/** \`ended\`: the last day of the special that ended, for what is shown after it. */ children: Snippet<[is: T, ended: string | null]>;
	} = $props();
	const before = (day: string) => new Date(Date.parse(day) - 86_400_000).toISOString().slice(0, 10);
</script>

<svelte:element this={as} class={kind}>{@render children(now, null)}{#each later as l (l.from)}<template data-from={l.from}>{@render children(l.is, before(l.from))}</template>{/each}</svelte:element>
