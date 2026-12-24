<script lang="ts">
	import { rand } from '../i18n/format.ts';
	import { tr } from '../i18n/index.svelte.ts';
	import Rich from '../i18n/Rich.svelte';
	import { isVeg } from '@tt/shared/meals/sort';
	import { amount } from '@tt/shared/meals/text';
	import type { Recipe } from '@tt/shared/meals/types';
	import { storeName } from '../data.svelte.ts';
	import Icon from '../ui/Icon.svelte';
	import Price from '../ui/Price.svelte';
	import Buy from './Buy.svelte';
	import { kitchen } from './kitchen.svelte.ts';
	import People from './People.svelte';
	import { share } from './share.ts';
	let { recipe }: { recipe: Recipe } = $props();
	let chosen = $state<string | null>(null);
	const people = $derived(kitchen.saved.people);
	const d = $derived(kitchen.dish(recipe));
	const bill = $derived(d.bills.find((b) => b.store === chosen) ?? d.bills[0]);
	const serving = $derived(bill && !bill.missing.length ? bill.used / people : null);
	const used = $derived(new Map([...(bill?.buys ?? []), ...(bill?.home ?? [])].map((b) => [b.key, b.used])));
	const facts = $derived([tr().meals.minutes(recipe.mins), recipe.ahead ? tr().meals.ahead : '', isVeg(recipe, kitchen.by) ? tr().meals.veg : ''].filter(Boolean).join(' · '));
	const send = () => share(recipe.name, tr().meals.shareText(recipe.name, people, serving ? rand(serving) : ''), `/meals?m=${recipe.id}&n=${people}`);
</script>

<a class="-ml-2 inline-flex min-h-11 items-center gap-1 px-2 font-semibold hover:underline" href="/meals"><Icon name="back" size={20} />{tr().meals.all}</a>
<h1 class="mt-1" lang="en">{recipe.name}</h1>
<p class="mt-1 text-muted">{facts}</p>
{#if tr().meals.inEnglish}<p class="mt-1 text-[0.9375rem] text-muted">{tr().meals.inEnglish}</p>{/if}
<div class="mt-4 grid grid-cols-[minmax(0,1fr)] items-start gap-6 md:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
	<div class="grid grid-cols-[minmax(0,1fr)] gap-6">
		<div class="rounded bg-label p-4 text-label-ink">
			{#if serving != null && bill}
				<div class="flex flex-wrap items-end gap-x-3"><span class="text-6xl leading-[0.85]"><Price cents={serving} raised /></span><span class="font-bold">{tr().meals.aServing}</span></div>
				<p class="mt-2">{tr().meals.partUsed} {bill.till ? tr().meals.whole(storeName(bill.store), rand(bill.till)) : tr().meals.haveAll}</p>
			{:else}<p class="font-bold">{tr().meals.noPrice}</p>{/if}
		</div>
		<section aria-labelledby="in">
			<div class="mb-2 flex flex-wrap items-center justify-between gap-2"><h2 id="in">{tr().meals.goesIn}</h2><People /></div>
			<ul class="sheet divide-y divide-line">
				{#each recipe.uses as u (u.key)}
					{const i = $derived(kitchen.by.get(u.key)!)}
					{const a = $derived(amount(u, i, people / recipe.serves, tr().meals.cook ?? undefined))}
					<li><label class="flex min-h-12 items-center gap-3 px-4 py-1.5 leading-tight">
						<input type="checkbox" class="size-5 shrink-0 accent-[var(--ink)]" checked={kitchen.have.has(u.key)} onchange={(e) => kitchen.setHave(u.key, e.currentTarget.checked)} />
						<span class="min-w-0 flex-1"><b>{a.much}</b> {a.what}</span>
						{#if used.has(u.key)}<span class="text-[0.9375rem] text-muted">{rand(used.get(u.key)!)}</span>{/if}
					</label></li>
				{/each}
			</ul>
			<p class="mt-2 text-[0.9375rem] text-muted">{tr().meals.tick}</p>
		</section>
		<section aria-labelledby="do">
			<h2 id="do" class="mb-2">{tr().meals.steps}</h2>
			{#if recipe.ahead}<p class="mb-2 rounded bg-info-bg px-4 py-2 font-semibold text-info">{tr().meals.dayBefore} <span lang="en">{recipe.ahead}</span></p>{/if}
			<ol class="steps" lang="en">{#each recipe.steps as s, i (i)}<li>{s}</li>{/each}</ol>
			{#if people !== recipe.serves}<p class="mt-3 text-[0.9375rem] text-muted">{tr().meals.scaled(recipe.serves)}</p>{/if}
			{#if recipe.tip}<p lang="en" class="mt-3 text-[0.9375rem] text-muted">{recipe.tip}</p>{/if}
		</section>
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

<style>
	.steps {
		counter-reset: step;
		display: grid;
		gap: 0.75rem;
	}
	.steps li {
		counter-increment: step;
		display: grid;
		grid-template-columns: 2rem minmax(0, 1fr);
		max-width: 65ch;
	}
	.steps li::before {
		content: counter(step);
		font-weight: 800;
		font-size: 1.25rem;
		line-height: 1.2;
	}
</style>
