<script lang="ts" module>
	import type { Verdict } from '@tt/shared/types';
	import type { IconName } from './icons.ts';
	export const VERDICTS: Record<Verdict, { name: string; icon: IconName; tone: string; help: string }> = {
		genuine: { name: 'Real saving', icon: 'tick', tone: 'bg-good-bg text-good', help: 'At least 5% under the usual price of the last 60 days.' },
		fake: { name: 'Fake special', icon: 'cross', tone: 'bg-bad-bg text-bad', help: 'No lower than the usual price, or put up first and then “cut”.' },
		weak: { name: 'Tiny saving', icon: 'wave', tone: 'bg-warn-bg text-warn', help: 'Lower than usual, but by less than 5%.' },
		beaten: { name: 'Cheaper elsewhere', icon: 'out', tone: 'bg-info-bg text-info', help: 'Another store’s normal price is lower right now.' },
		watching: { name: 'Still checking', icon: 'clock', tone: 'bg-sunk text-ink', help: 'We need 21 days of prices before we judge a special.' }
	};
</script>

<script lang="ts">
	import Icon from './Icon.svelte';
	let { verdict }: { verdict: Verdict } = $props();
	const v = $derived(VERDICTS[verdict]);
</script>

<span class="inline-flex items-center gap-1 rounded-[3px] px-1.5 py-0.5 text-sm font-bold whitespace-nowrap {v.tone}"><Icon name={v.icon} size={15} />{v.name}</span>
