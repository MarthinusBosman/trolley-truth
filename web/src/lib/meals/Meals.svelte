<script lang="ts">
	import { rand } from '@tt/shared/format';
	import { matches, passes, toBuy } from '@tt/shared/meals/sort';
	import { minutes } from '@tt/shared/meals/text';
	import { plural } from '../words.ts';
	import Price from '../ui/Price.svelte';
	import Store from '../ui/Store.svelte';
	import Filters from './Filters.svelte';
	import { kitchen, type Dish } from './kitchen.svelte.ts';
	import People from './People.svelte';

	const perRand = (d: Dish) => (d.food && d.serving ? d.food.protein / d.serving : -1);
	const rows = $derived.by(() => {
		const on = new Set(kitchen.filters), k = kitchen.kind;
		const list = kitchen.dishes.filter((d) => (k === 'all' || d.recipe.kind === k || (k === 'supper' && d.recipe.kind === 'soup')) && matches(d.recipe, kitchen.words, kitchen.by) && passes(d.recipe, on, kitchen.by, kitchen.have, d.serving));
		const by: Record<string, (d: Dish) => number> = { serving: (d) => d.serving ?? 1e9, till: (d) => d.best?.till ?? 1e9, time: (d) => d.recipe.mins + (d.recipe.ahead ? 1000 : 0), protein: (d) => -perRand(d) };
		return list.sort((a, b) => Number(!a.best) - Number(!b.best) || by[kitchen.sort]!(a) - by[kitchen.sort]!(b));
	});
	function clear() { kitchen.filters = []; kitchen.words = ''; kitchen.kind = 'all'; }
</script>

<div class="grid grid-cols-[minmax(0,1fr)] gap-3">
	<input class="field max-w-xl" type="search" bind:value={kitchen.words} placeholder="What do you have? Try mince cabbage" aria-label="Find a meal by name or ingredient" autocomplete="off" />
	<Filters />
	<div class="flex flex-wrap items-center gap-x-4 gap-y-2">
		<People />
		<div class="grid basis-full grid-cols-2 gap-2 sm:flex sm:basis-auto">
			<select class="field sm:w-48" bind:value={kitchen.kind} aria-label="Kind of meal"><option value="supper">Suppers and soups</option><option value="lunchbox">Lunchbox</option><option value="breakfast">Breakfast</option><option value="side">Sides and braai</option><option value="all">Everything</option></select>
			<select class="field sm:w-64" bind:value={kitchen.sort} aria-label="Order"><option value="serving">Cheapest serving</option><option value="till">Least to pay now</option><option value="time">Quickest</option><option value="protein">Most protein for the money</option></select>
		</div>
	</div>
</div>
<p class="mt-4 mb-2 text-muted" role="status">{plural(rows.length, 'meal')}</p>
{#if rows.length}
	<ul class="grid gap-3 sm:grid-cols-2">
		{#each rows.slice(0, kitchen.limit) as d (d.recipe.id)}
			{const n = $derived(toBuy(d.recipe, kitchen.have))}
			<li class="sheet relative grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 p-4 hover:bg-sunk">
				<div class="min-w-0">
					<a class="text-lg leading-tight font-bold after:absolute after:inset-0 hover:underline" href="/meals?m={d.recipe.id}">{d.recipe.name}</a>
					<p class="mt-1 text-[0.9375rem] text-muted">{minutes(d.recipe.mins)}{d.recipe.ahead ? ', soak the night before' : ''} · {n ? `${plural(n, 'thing')} to buy` : 'you have it all'}</p>
				</div>
				<div class="text-right">
					{#if d.serving != null}<p class="text-[1.75rem] leading-none"><Price cents={d.serving} /></p><p class="text-sm text-muted">a serving</p>{/if}
				</div>
				<p class="col-span-full mt-1.5 text-[0.9375rem]">
					{#if d.best}{#if d.best.till}<b>{rand(d.best.till)}</b> at the till, <Store id={d.best.store} />{/if}{#if kitchen.sort === 'protein' && d.food && d.serving}<span class="block text-muted">about {Math.round(perRand(d) * 1000)} g protein for R10</span>{/if}
					{:else}<span class="text-muted">None of your stores has everything for this.</span>{/if}
				</p>
			</li>
		{/each}
	</ul>
	{#if rows.length > kitchen.limit}<button class="btn mt-3 w-full" onclick={() => (kitchen.limit += 48)}>Show more ({rows.length - kitchen.limit} left)</button>{/if}
{:else}
	<div class="sheet p-5"><h2>No meals like that</h2><p class="mt-1 text-muted">Take a filter away, or search for one ingredient.</p><button class="btn mt-3" onclick={clear}>Show all meals</button></div>
{/if}
