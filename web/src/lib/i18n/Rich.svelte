<script lang="ts">
	/**
	 * A text from the language files with a little markup: **bold**, [a link](/address) and {name}, which is filled in from `values`.
	 * `{store}` can be a store id in `stores`; it is shown with its colour. Values are always plain text, so a product name can never add a link.
	 */
	import Store from '../ui/Store.svelte';
	let { text, values = {}, stores = {} }: { text: string; values?: Record<string, string>; stores?: Record<string, string> } = $props();
	type Bit = { kind: 'text' | 'bold' | 'link'; text: string; href?: string };
	const bits = $derived(
		text.split(/(\*\*.+?\*\*|\[[^\]]+\]\([^)]+\))/).filter(Boolean).map((s): Bit => {
			if (s.startsWith('**')) return { kind: 'bold', text: s.slice(2, -2) };
			const m = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(s);
			return m ? { kind: 'link', text: m[1]!, href: m[2]! } : { kind: 'text', text: s };
		})
	);
	const parts = (s: string) => s.split(/(\{\w+\})/).filter(Boolean);
	const name = (s: string) => /^\{(\w+)\}$/.exec(s)?.[1];
</script>

{#snippet inside(s: string)}{#each parts(s) as p, i (i)}{const n = $derived(name(p))}{#if n && stores[n]}<Store id={stores[n]} />{:else}{n ? (values[n] ?? '') : p}{/if}{/each}{/snippet}
{#each bits as b, i (i)}{#if b.kind === 'bold'}<b>{@render inside(b.text)}</b>{:else if b.kind === 'link'}<a class="link" href={b.href} rel={b.href?.startsWith('http') ? 'noopener' : undefined}>{b.text}</a>{:else}{@render inside(b.text)}{/if}{/each}
