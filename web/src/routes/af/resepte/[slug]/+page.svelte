<script lang="ts">
	import Page from '#lib/meals/RecipePage.svelte';
	let { data } = $props();
</script>

<Page {data} />
