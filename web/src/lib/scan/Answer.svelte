<script lang="ts">
	import type { Level } from '@tt/shared/shelf/judge';
	import { tr } from '../i18n/index.svelte.ts';
	import Icon from '../ui/Icon.svelte';
	import type { IconName } from '../ui/icons.ts';
	/** The answer in one glance: a word, a colour and a sign, then the reason. */
	let { level, why, unit = '' }: { level: Level; why: string; unit?: string } = $props();
	const LOOK: Record<Level, { icon: IconName; tone: string }> = {
		good: { icon: 'tick', tone: 'bg-good-bg text-good' },
		normal: { icon: 'wave', tone: 'bg-info-bg text-info' },
		better: { icon: 'down2', tone: 'bg-warn-bg text-warn' },
		unknown: { icon: 'clock', tone: 'bg-paper text-ink' }
	};
	const look = $derived(LOOK[level]);
</script>

<div class="rounded px-4 py-4 {look.tone}" role="status" data-level={level}>
	<p class="flex items-center gap-2.5 text-[2rem] leading-none font-extrabold [font-stretch:78%]"><Icon name={look.icon} size={34} />{tr().scan.levels[level]}</p>
	<p class="mt-2 text-lg leading-snug text-ink">{why}</p>
	{#if unit}<p class="mt-1 text-ink">{unit}</p>{/if}
</div>
