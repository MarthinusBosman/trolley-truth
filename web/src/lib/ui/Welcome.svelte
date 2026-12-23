<script lang="ts">
	import { data } from '../data.svelte.ts';
	import { mine } from '../store.svelte.ts';
	import { plural } from '../words.ts';
	import StorePicker from './StorePicker.svelte';
	/** First visit: one small step, never in the way of the search box. */
	let open = $state(false);
</script>

{#if data.stores.length}
	<section class="sheet px-4 py-3" aria-labelledby="welcome">
		<div class="flex flex-wrap items-center gap-x-3 gap-y-2">
			<p id="welcome" class="min-w-0 flex-1 basis-60 leading-snug"><b>You see prices from all {plural(data.stores.length, 'store')}.</b> Pick yours, and your loyalty cards, for prices you can really pay.</p>
			{#if !open}
				<div class="flex gap-1"><button class="btn btn-main" aria-expanded="false" onclick={() => (open = true)}>Pick my stores</button><button class="btn btn-quiet" onclick={() => mine.setPrefs({ welcomed: true })}>Skip</button></div>
			{/if}
		</div>
		{#if open}
			<div class="mt-4"><StorePicker /></div>
			<button class="btn btn-main mt-4 mb-1" onclick={() => mine.setPrefs({ welcomed: true })}>Done</button>
		{/if}
	</section>
{/if}
