<script lang="ts">
	import { page } from '$app/state';
	import { tr } from '#lib/i18n/index.svelte.ts';
</script>

<svelte:head><title>{page.status === 404 ? tr().error.notFound : tr().error.wrong} · Trolley Truth</title><meta name="robots" content="noindex" /></svelte:head>
<h1>{page.status === 404 ? tr().error.empty : tr().error.wrong}</h1>
<p class="mt-2 max-w-prose text-muted">{page.status === 404 ? tr().error.emptyText : tr().error.wrongText}</p>
<a href="/" class="btn btn-main mt-4">{tr().error.search}</a>
