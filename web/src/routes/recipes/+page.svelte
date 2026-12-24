<script lang="ts">
	import Page from '#lib/meals/RecipeIndex.svelte';
	let { data } = $props();
</script>

<Page {data} />
