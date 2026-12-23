<script lang="ts">
	import Page from '#lib/pages/GroceryPage.svelte';
	let { data } = $props();
</script>

<Page {data} />
