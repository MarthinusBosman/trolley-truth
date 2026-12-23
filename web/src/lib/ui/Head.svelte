<script lang="ts">
	import { tr } from '../i18n/index.svelte.ts';
	/** Title, description and link-preview tags. `og` is the name of the picture in static/og. */
	let { title, description, path, og }: { title: string; description: string; path: string; og: string } = $props();
	const site = 'https://trolleytruth.pages.dev';
	const full = $derived(title.includes('Trolley Truth') ? title : `${title} · Trolley Truth`);
</script>

<svelte:head>
	<title>{full}</title>
	<meta name="description" content={description} />
	<link rel="canonical" href="{site}{path}" />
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
</svelte:head>
