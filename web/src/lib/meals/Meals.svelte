<script lang="ts">
	import { onMount } from 'svelte';
	import { rand } from '../i18n/format.ts';
	import { tr } from '../i18n/index.svelte.ts';
	import Rich from '../i18n/Rich.svelte';
	import { oneBranch } from '../branch.ts';
	import { matches, passes, toBuy } from '@tt/shared/meals/sort';
	import Price from '../ui/Price.svelte';
	import Filters from './Filters.svelte';
	import { kitchen, type Dish } from './kitchen.svelte.ts';
	import People from './People.svelte';

	const perRand = (d: Dish) => (d.food && d.serving ? d.food.protein / d.serving : -1);
	const rows = $derived.by(() => {
		const on = new Set(kitchen.filters), k = kitchen.kind;
		const list = kitchen.dishes.filter((d) => (k === 'all' || d.recipe.kind === k || (k === 'supper' && d.recipe.kind === 'soup')) && matches(d.recipe, kitchen.words, kitchen.by, kitchen.other) && passes(d.recipe, on, kitchen.by, kitchen.have, d.serving));
		const by: Record<string, (d: Dish) => number> = { serving: (d) => d.serving ?? 1e9, till: (d) => d.best?.till ?? 1e9, time: (d) => d.recipe.mins + (d.recipe.ahead ? 1000 : 0), protein: (d) => -perRand(d) };
		return list.sort((a, b) => Number(!a.best) - Number(!b.best) || by[kitchen.sort]!(a) - by[kitchen.sort]!(b));
	});
	onMount(() => kitchen.loadNames());
	function clear() { kitchen.filters = []; kitchen.words = ''; kitchen.kind = 'all'; }
</script>

<div class="grid grid-cols-[minmax(0,1fr)] gap-3">
	<input class="field max-w-xl" type="search" bind:value={kitchen.words} placeholder={tr().meals.find} aria-label={tr().meals.findLabel} autocomplete="off" />
	<Filters />
	<div class="flex flex-wrap items-center gap-x-4 gap-y-2">
		<People />
		<div class="grid basis-full grid-cols-2 gap-2 sm:flex sm:basis-auto">
			<select class="field sm:w-48" bind:value={kitchen.kind} aria-label={tr().meals.kind}>{#each Object.entries(tr().meals.kinds) as [k, name] (k)}<option value={k}>{name}</option>{/each}</select>
			<select class="field sm:w-64" bind:value={kitchen.sort} aria-label={tr().meals.order}>{#each Object.entries(tr().meals.orders) as [k, name] (k)}<option value={k}>{name}</option>{/each}</select>
		</div>
	</div>
</div>
<p class="mt-4 mb-2 text-muted" role="status">{tr().meals.count(rows.length)}{#if oneBranch(rows.slice(0, kitchen.limit).flatMap((d) => d.best?.store ?? []))}{' '}{tr().fresh.oneBranch}{/if}</p>
{#if rows.length}
	<ul class="grid gap-3 sm:grid-cols-2">
		{#each rows.slice(0, kitchen.limit) as d (d.recipe.id)}
			{const n = $derived(toBuy(d.recipe, kitchen.have))}
			<li class="sheet relative grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 p-4 hover:bg-sunk">
				<div class="min-w-0">
					<a class="text-lg leading-tight font-bold after:absolute after:inset-0 hover:underline" href="/meals?m={d.recipe.id}">{kitchen.name(d.recipe)}</a>
					<p class="mt-1 text-[0.9375rem] text-muted">{tr().meals.minutes(d.recipe.mins)}{d.recipe.ahead ? `, ${tr().meals.soak}` : ''} · {tr().meals.toBuy(n)}</p>
				</div>
				<div class="text-right">
					{#if d.serving != null}<p class="text-[1.75rem] leading-none"><Price cents={d.serving} /></p><p class="text-sm text-muted">{tr().meals.aServing}</p>{/if}
				</div>
				<p class="col-span-full mt-1.5 text-[0.9375rem]">
					{#if d.best}{#if d.best.till}<Rich text={tr().meals.atTill} values={{ price: rand(d.best.till) }} stores={{ store: d.best.store }} />{/if}{#if kitchen.sort === 'protein' && d.food && d.serving}<span class="block text-muted">{tr().meals.proteinFor(Math.round(perRand(d) * 1000))}</span>{/if}
					{:else}<span class="text-muted">{tr().meals.noStore}</span>{/if}
				</p>
			</li>
		{/each}
	</ul>
	{#if rows.length > kitchen.limit}<button class="btn mt-3 w-full" onclick={() => (kitchen.limit += 48)}>{tr().meals.more(rows.length - kitchen.limit)}</button>{/if}
{:else}
	<div class="sheet p-5"><h2>{tr().meals.none}</h2><p class="mt-1 text-muted">{tr().meals.noneText}</p><button class="btn mt-3" onclick={clear}>{tr().meals.showAll}</button></div>
{/if}
