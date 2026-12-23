<script lang="ts">
	import { tr } from '../i18n/index.svelte.ts';
	/**
	 * Title, description and link-preview tags. `og` is the name of the picture in static/og. `alternates`: the same page per language.
	 * `hidden`: a tool for one person (my stores, one product by number), not for search engines. `facts`: structured data (schema.org), only what the page really says.
	 */
	let { title, description, path, og, alternates, hidden = false, facts }: {
		title: string; description: string; path: string; og: string; alternates?: Record<string, string>; hidden?: boolean; facts?: object[];
	} = $props();
	const site = 'https://trolleytruth.pages.dev';
	const full = $derived(title.includes('Trolley Truth') ? title : `${title} · Trolley Truth`);
	// "<" can't end the script tag early this way.
	const json = $derived(facts ? `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': facts }).replaceAll('<', '\\u003c')}<${'/'}script>` : '');
</script>

<svelte:head>
	<title>{full}</title>
	<meta name="description" content={description} />
	{#if hidden}<meta name="robots" content="noindex, follow" />{:else}<link rel="canonical" href="{site}{path}" />{/if}
	{#each Object.entries(alternates ?? {}) as [l, p] (l)}<link rel="alternate" hreflang="{l}-ZA" href="{site}{p}" />{/each}
	<meta property="og:type" content="website" />
	<meta property="og:site_name" content="Trolley Truth" />
	<meta property="og:locale" content={tr().og} />
	<meta property="og:title" content={full} />
	<meta property="og:description" content={description} />
	<meta property="og:url" content="{site}{path}" />
	<meta property="og:image" content="{site}/og/{og}.png" />
	<meta property="og:image:width" content="1200" />
	<meta property="og:image:height" content="630" />
	<meta property="og:image:alt" content="{full}. {description}" />
	<meta name="twitter:card" content="summary_large_image" />
	{@html json}
</svelte:head>
