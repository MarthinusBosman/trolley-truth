<script lang="ts">
	import { rand } from '@tt/shared/format';
	import { isVeg } from '@tt/shared/meals/sort';
	import { amount, minutes } from '@tt/shared/meals/text';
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
	const facts = $derived([minutes(recipe.mins), recipe.ahead ? 'start the night before' : '', isVeg(recipe, kitchen.by) ? 'no meat or fish' : ''].filter(Boolean).join(' · '));
	const send = () => share(recipe.name, `${recipe.name} for ${people}${serving ? `, about ${rand(serving)} a serving` : ''}`, `/meals?m=${recipe.id}&n=${people}`);
</script>

<a class="-ml-2 inline-flex min-h-11 items-center gap-1 px-2 font-semibold hover:underline" href="/meals"><Icon name="back" size={20} />All meals</a>
<h1 class="mt-1">{recipe.name}</h1>
<p class="mt-1 text-muted">{facts}</p>
<div class="mt-4 grid grid-cols-[minmax(0,1fr)] items-start gap-6 md:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
	<div class="grid grid-cols-[minmax(0,1fr)] gap-6">
		<div class="rounded bg-label p-4 text-label-ink">
			{#if serving != null && bill}
				<div class="flex flex-wrap items-end gap-x-3"><span class="text-6xl leading-[0.85]"><Price cents={serving} raised /></span><span class="font-bold">a serving</span></div>
				<p class="mt-2">That is for the part you use. {bill.till ? `At ${storeName(bill.store)} you pay ${rand(bill.till)} for whole packs.` : 'You have everything already.'}</p>
			{:else}<p class="font-bold">None of your stores has everything for this, so we can’t give one price.</p>{/if}
		</div>
		<section aria-labelledby="in">
			<div class="mb-2 flex flex-wrap items-center justify-between gap-2"><h2 id="in">What goes in</h2><People /></div>
			<ul class="sheet divide-y divide-line">
				{#each recipe.uses as u (u.key)}
					{const i = $derived(kitchen.by.get(u.key)!)}
					{const a = $derived(amount(u, i, people / recipe.serves))}
					<li><label class="flex min-h-12 items-center gap-3 px-4 py-1.5 leading-tight">
						<input type="checkbox" class="size-5 shrink-0 accent-[var(--ink)]" checked={kitchen.have.has(u.key)} onchange={(e) => kitchen.setHave(u.key, e.currentTarget.checked)} />
						<span class="min-w-0 flex-1"><b>{a.much}</b> {a.what}</span>
						{#if used.has(u.key)}<span class="text-[0.9375rem] text-muted">{rand(used.get(u.key)!)}</span>{/if}
					</label></li>
				{/each}
			</ul>
			<p class="mt-2 text-[0.9375rem] text-muted">Tick what you have. We already ticked what most kitchens have; salt, pepper and water are not counted.</p>
		</section>
		<section aria-labelledby="do">
			<h2 id="do" class="mb-2">What to do</h2>
			{#if recipe.ahead}<p class="mb-2 rounded bg-info-bg px-4 py-2 font-semibold text-info">The day before: {recipe.ahead}</p>{/if}
			<ol class="steps">{#each recipe.steps as s, i (i)}<li>{s}</li>{/each}</ol>
			{#if people !== recipe.serves}<p class="mt-3 text-[0.9375rem] text-muted">The steps are written for {recipe.serves} people. Change the water in the steps in the same way as the rest, and use a pot that fits.</p>{/if}
			{#if recipe.tip}<p class="mt-3 text-[0.9375rem] text-muted">{recipe.tip}</p>{/if}
		</section>
		{#if d.food}
			<section aria-labelledby="food">
				<h2 id="food">In one serving, roughly</h2>
				<p class="mt-1">{Math.round(d.food.protein)} g protein and {Math.round(d.food.kj / 100) * 100} kJ.{#if serving}{' '}That is about {Math.round((d.food.protein / serving) * 1000)} g protein for every R10.{/if}</p>
				<p class="mt-1 text-sm text-muted">Worked out from raw weights with the food tables of the US Department of Agriculture (<a class="link" href="https://fdc.nal.usda.gov/" rel="noopener">FoodData Central</a>, SR Legacy 2018). Our food differs a little, so this is a guide, not diet advice.</p>
			</section>
		{/if}
		<button class="btn justify-self-start" onclick={send}><Icon name="share" size={20} />Share this meal</button>
	</div>
	{#if d.bills.length}<Buy bills={d.bills} title="What to buy for {people}" bind:chosen />{/if}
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
