<script lang="ts">
	import { basketWeeks, sameCost, type Week } from '@tt/shared/trend';
	import { pct } from '@tt/shared/format';
	import type { BasketFile } from '@tt/shared/types';
	import { data, storeName } from '../data.svelte.ts';
	import { dayYear, rand, shortDay } from '../i18n/format.ts';
	import { tr } from '../i18n/index.svelte.ts';
	/** One line a week on what the basics cost. Nothing at all until there are 21 days of prices with two full weeks in them. */
	let { file }: { file: BasketFile } = $props();
	const w = $derived(basketWeeks(file, data.since));
	const first = $derived(w?.weeks[0]), last = $derived(w?.weeks.at(-1));
	const day = (x: Week) => shortDay(x.from, data.today);
	const head = $derived.by(() => {
		if (!first || !last) return '';
		const t = tr().basket, by = rand(Math.abs(last.cost - first.cost)), share = pct(last.cost / first.cost - 1).replace('less than 1%', t.under1);
		return sameCost(last.cost, first.cost) ? t.weeksSame(day(last), rand(last.cost), day(first)) : t[last.cost > first.cost ? 'weeksMore' : 'weeksLess'](day(last), rand(last.cost), by, share, day(first));
	});
	const step = (x: Week, before: Week) => (sameCost(x.cost, before.cost) ? tr().basket.weekSame : tr().basket[x.cost > before.cost ? 'weekMore' : 'weekLess'](rand(Math.abs(x.cost - before.cost))));
</script>

{#if w}
	<section class="mt-9 max-w-xl" aria-labelledby="weeks">
		<h2 id="weeks" class="mb-2">{tr().basket.weeks}</h2>
		<p class="mb-3">{head}</p>
		<ol class="sheet divide-y divide-line">
			{#each w.weeks.toReversed() as x, i (x.from)}
				{const before = $derived(w.weeks[w.weeks.length - 2 - i])}
				<li class="flex items-baseline justify-between gap-4 px-4 py-3">
					<span class="min-w-0 leading-snug"><b class="font-[650]">{tr().basket.weekOf(day(x))}</b>{#if before}<span class="block text-[0.9375rem] text-muted">{step(x, before)}</span>{/if}</span>
					<b class="fig text-2xl leading-none">{rand(x.cost)}</b>
				</li>
			{/each}
		</ol>
		<p class="mt-2 text-sm text-muted">{tr().basket.weeksNote(w.goods, w.stores.map(storeName).join(', '), dayYear(w.since), w.days)}</p>
	</section>
{/if}
