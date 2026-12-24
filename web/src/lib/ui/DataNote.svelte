<script lang="ts">
	import { onMount } from 'svelte';
	import { daysBetween } from '@tt/shared/format';
	import { dayYear, shortDay } from '../i18n/format.ts';
	import { tr } from '../i18n/index.svelte.ts';
	import { span } from '@tt/shared/fresh';
	import { data, late, refresh } from '../data.svelte.ts';
	/**
	 * How fresh the prices are. `loud` = also a warning strip when they are old or we are offline.
	 * In the store the signal comes and goes, and a strip above the list would push the lines away under a thumb: there `offline` splits it in two.
	 */
	let { loud = false, offline = 'too' }: { loud?: boolean; offline?: 'too' | 'not' | 'only' } = $props();
	let mounted = $state(false);
	onMount(() => (mounted = true));
	const days = $derived(span(data.stores, data.day));
	const old = $derived(data.stores.filter(late).map((s) => s.name).join(', '));
	const day = $derived(data.meta ? shortDay(data.meta.day, data.today) : '');
</script>

{#if mounted && data.meta}
	{#if !loud}
		<p>
			{#if days && days.from !== days.to}{tr().fresh.span(shortDay(days.from, data.today), shortDay(days.to, data.today))}{:else}{tr().note.seen(Math.max(0, daysBetween(data.seen, data.today)), shortDay(data.seen, data.today))}{/if}
			{#if old}{tr().fresh.late(old)}{/if}
			{#if data.checking}{tr().note.looking}{:else if !data.online || data.checkFailed}{tr().note.offline}{/if}
			{tr().note.since(dayYear(data.meta.historyFrom))}
		</p>
	{:else if offline === 'only' && (data.age > 2 || data.oldFile)}<!-- said above the list already -->
	{:else if data.age > 2}
		<div class="mb-4 flex flex-wrap items-center gap-x-4 gap-y-1 rounded bg-warn-bg px-4 py-2 text-warn" role="status">
			<p class="flex-1 basis-60 font-semibold">{tr().note.old(data.age, day)}</p>
			<button class="min-h-11 font-bold underline underline-offset-3" onclick={refresh} disabled={data.checking}>{data.checking ? tr().note.lookingLong : tr().note.look}</button>
		</div>
	{:else if data.oldFile}
		<p class="mb-4 rounded bg-warn-bg px-4 py-2 font-semibold text-warn" role="status">{tr().note.oldPage(shortDay(data.oldFile, data.today))}</p>
	{:else if offline !== 'not' && (!data.online || data.checkFailed)}
		<p class="mb-4 rounded bg-sunk px-4 py-2 font-semibold" role="status">{tr().note.offlineDay(day)}</p>
	{/if}
{/if}
