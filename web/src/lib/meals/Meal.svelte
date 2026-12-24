<script lang="ts">
	import { dayYear, rand } from '../i18n/format.ts';
	import { lang, tr } from '../i18n/index.svelte.ts';
	import Rich from '../i18n/Rich.svelte';
	import { careOf } from '@tt/shared/meals/care';
	import { changes, sizeNotes } from '@tt/shared/meals/more';
	import { isVeg } from '@tt/shared/meals/sort';
	import { amount } from '@tt/shared/meals/text';
	import type { Recipe } from '@tt/shared/meals/types';
	import { usualBill } from '@tt/shared/meals/usual';
	import type { UsualFile } from '@tt/shared/types';
	import { data, storeName, usualPrices } from '../data.svelte.ts';
	import Icon from '../ui/Icon.svelte';
	import Price from '../ui/Price.svelte';
	import { recipePath } from './address.ts';
	import Buy from './Buy.svelte';
	import { kitchen } from './kitchen.svelte.ts';
	import People from './People.svelte';
	import { share } from './share.ts';
	import Steps from './Steps.svelte';
	let { recipe }: { recipe: Recipe } = $props();
	let chosen = $state<string | null>(null);
	const said = $derived(tr().meals.recipe(recipe));
	const people = $derived(kitchen.saved.people);
	const d = $derived(kitchen.dish(recipe));
	const bill = $derived(d.bills.find((b) => b.store === chosen) ?? d.bills[0]);
	const serving = $derived(bill && !bill.missing.length ? bill.used / people : null);
	/** Nothing is asked for, and nothing shows, before there are three weeks of prices. */
	let usuals = $state.raw<UsualFile | null>(null);
	$effect(() => { void data.build; usualPrices().then((u) => (usuals = u), () => {}); });
	const usual = $derived(bill && serving != null ? usualBill(bill, kitchen.by, usuals) : null);
	const usualLine = $derived.by(() => {
		if (!usual || serving == null) return '';
		const each = usual.usual / people;
		return Math.abs(each / serving - 1) < 0.02 ? tr().meals.usualSame(dayYear(usual.from)) : tr().meals.usual(rand(Math.round(each)), dayYear(usual.from));
	});
	const factor = $derived(people / recipe.serves);
	const scaled = $derived.by(() => {
		if (factor === 1) return [];
		const m = tr().meals, list = changes(recipe, factor, m.cook ?? undefined);
		return [m.scaled(recipe.serves), ...(list.length ? [m.inSteps(people, list)] : []), ...sizeNotes(recipe, factor).map((k) => m.bigger[k])];
	});
	const used = $derived(new Map([...(bill?.buys ?? []), ...(bill?.home ?? [])].map((b) => [b.key, b.used])));
	const facts = $derived([tr().meals.minutes(recipe.mins), recipe.ahead ? tr().meals.ahead : '', isVeg(recipe, kitchen.by) ? tr().meals.veg : ''].filter(Boolean).join(' · '));
	/** The page of its own: it opens without the app, and shows a preview in WhatsApp. */
	const send = () => share(said.name, tr().meals.shareText(said.name), recipePath(recipe, lang()));
</script>

<a class="-ml-2 inline-flex min-h-11 items-center gap-1 px-2 font-semibold hover:underline" href="/meals"><Icon name="back" size={20} />{tr().meals.all}</a>
<h1 class="mt-1">{said.name}</h1>
<p class="mt-1 text-muted">{facts}</p>
<div class="mt-4 grid grid-cols-[minmax(0,1fr)] items-start gap-6 md:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
	<div class="grid grid-cols-[minmax(0,1fr)] gap-6">
		<div class="rounded bg-label p-4 text-label-ink">
			{#if serving != null && bill}
				<div class="flex flex-wrap items-end gap-x-3"><span class="text-6xl leading-[0.85]"><Price cents={serving} raised /></span><span class="font-bold">{tr().meals.aServing}</span></div>
				<p class="mt-2">{tr().meals.partUsed} {bill.till ? tr().meals.whole(storeName(bill.store), rand(bill.till)) : tr().meals.haveAll}</p>
				{#if usualLine}<p class="mt-1 text-[0.9375rem]">{usualLine}</p>{/if}
			{:else}<p class="font-bold">{tr().meals.noPrice}</p>{/if}
		</div>
		<section aria-labelledby="in">
			<div class="mb-2 flex flex-wrap items-center justify-between gap-2"><h2 id="in">{tr().meals.goesIn}</h2><People /></div>
			<ul class="sheet divide-y divide-line">
				{#each recipe.uses as u (u.key)}
					{const i = $derived(kitchen.by.get(u.key)!)}
					{const a = $derived(amount(u, i, factor, tr().meals.cook ?? undefined))}
					<li><label class="flex min-h-12 items-center gap-3 px-4 py-1.5 leading-tight">
						<input type="checkbox" class="size-5 shrink-0 accent-[var(--ink)]" checked={kitchen.have.has(u.key)} onchange={(e) => kitchen.setHave(u.key, e.currentTarget.checked)} />
						<span class="min-w-0 flex-1"><b>{a.much}</b> {a.what}</span>
						{#if used.has(u.key)}<span class="text-[0.9375rem] text-muted">{rand(used.get(u.key)!)}</span>{/if}
					</label></li>
				{/each}
			</ul>
			<p class="mt-2 text-[0.9375rem] text-muted">{tr().meals.tick}</p>
		</section>
		<Steps ahead={said.ahead} steps={said.steps} tip={said.tip} care={careOf(recipe, factor)} {scaled} />
		{#if d.food}
			<section aria-labelledby="food">
				<h2 id="food">{tr().meals.food}</h2>
				<p class="mt-1">{tr().meals.foodText(Math.round(d.food.protein), Math.round(d.food.kj / 100) * 100)}{#if serving}{' '}{tr().meals.foodRand(Math.round((d.food.protein / serving) * 1000))}{/if}</p>
				<p class="mt-1 text-sm text-muted"><Rich text={tr().meals.foodNote} /></p>
			</section>
		{/if}
		<button class="btn justify-self-start" onclick={send}><Icon name="share" size={20} />{tr().meals.share}</button>
	</div>
	{#if d.bills.length}<Buy bills={d.bills} title={tr().meals.buyFor(people)} bind:chosen />{/if}
</div>
