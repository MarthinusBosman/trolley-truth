<script lang="ts">
	import { data, refresh } from '../data.svelte.ts';
	import Icon from './Icon.svelte';
	let { what = 'prices', again = refresh }: { what?: string; again?: () => void } = $props();
</script>

<div class="sheet flex flex-col items-start gap-3 p-5" role="alert">
	<Icon name="offline" size={32} />
	<h2>We could not load the {what}</h2>
	<p class="text-muted">
		{data.online ? 'Something went wrong on the way here. Nothing on your phone is lost.' : 'You are offline and this part is not saved on your phone yet.'}
	</p>
	<button class="btn btn-main" onclick={again}>Try again</button>
</div>
