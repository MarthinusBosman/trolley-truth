<script lang="ts">
	import Page from '#lib/pages/GroceryIndex.svelte';
	let { data } = $props();
</script>

<Page {data} />
