<script lang="ts">
	import { onMount } from 'svelte';
	import { shortDay } from '@tt/shared/format';
	import { data, refresh } from '../data.svelte.ts';
	/** How fresh the prices are. `loud` = also a warning strip when they are old or we are offline. */
	let { loud = false }: { loud?: boolean } = $props();
	let mounted = $state(false);
	onMount(() => (mounted = true));
	const day = $derived(data.meta ? shortDay(data.meta.day, data.today) : '');
	const old = $derived(data.age === 0 ? 'today' : data.age === 1 ? 'yesterday' : `${data.age} days ago`);
</script>

{#if mounted && data.meta}
	{#if !loud}
		<p>
			Prices seen {old}, {day}.
			{#if data.checking}Looking for newer ones…{:else if !data.online || data.checkFailed}You are offline, so these are the prices saved on this phone.{/if}
			We have watched prices since {shortDay(data.meta.historyFrom)} {data.meta.historyFrom.slice(0, 4)}.
		</p>
	{:else if data.age > 2}
		<div class="mb-4 flex flex-wrap items-center gap-x-4 gap-y-1 rounded bg-warn-bg px-4 py-2 text-warn" role="status">
			<p class="flex-1 basis-60 font-semibold">These prices are {data.age} days old (from {day}). Check the shelf before you count on them.</p>
			<button class="min-h-11 font-bold underline underline-offset-3" onclick={refresh} disabled={data.checking}>{data.checking ? 'Looking for newer prices…' : 'Look for newer prices'}</button>
		</div>
	{:else if data.oldFile}
		<p class="mb-4 rounded bg-warn-bg px-4 py-2 font-semibold text-warn" role="status">You are offline. This page was saved on {shortDay(data.oldFile, data.today)}; prices may have changed since.</p>
	{:else if !data.online || data.checkFailed}
		<p class="mb-4 rounded bg-sunk px-4 py-2 font-semibold" role="status">You are offline. These are the prices of {day}, saved on this phone.</p>
	{/if}
{/if}
