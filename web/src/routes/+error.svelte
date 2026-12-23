<script lang="ts">
	import { page } from '$app/state';
</script>

<svelte:head><title>{page.status === 404 ? 'Page not found' : 'Something went wrong'} · Trolley Truth</title><meta name="robots" content="noindex" /></svelte:head>
<h1>{page.status === 404 ? 'That shelf is empty' : 'Something went wrong'}</h1>
<p class="mt-2 max-w-prose text-muted">{page.status === 404 ? 'There is no page at this address. It may have moved, or the link is broken.' : 'Try again in a moment. Your list is safe on this phone.'}</p>
<a href="/" class="btn btn-main mt-4">Search prices</a>
