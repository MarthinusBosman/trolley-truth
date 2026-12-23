<script lang="ts">
	import { page } from '$app/state';
	import { lang, LANGUAGES, setLang } from './index.svelte.ts';
	/** The other language, by its own name. A page made in advance has its translation at another address (`data.other`), so there it is a link. */
	const others = $derived(LANGUAGES.filter((l) => l.id !== lang()));
	const there = $derived(page.data.other as string | undefined);
</script>

{#each others as l (l.id)}
	{#if there}<a class="switch" href={there} hreflang={l.id} lang={l.id} data-lang={l.id} data-sveltekit-reload>{l.name}</a>
	{:else}<button class="switch" lang={l.id} onclick={() => setLang(l.id)}>{l.name}</button>{/if}
{/each}

<style>
	.switch {
		display: inline-flex;
		align-items: center;
		min-height: 2.75rem;
		padding: 0 0.5rem;
		font-weight: 700;
		text-decoration: underline;
		text-underline-offset: 3px;
	}
</style>
