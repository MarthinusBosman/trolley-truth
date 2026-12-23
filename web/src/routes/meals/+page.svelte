<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { data } from '#lib/data.svelte.ts';
	import { kitchen } from '#lib/meals/kitchen.svelte.ts';
	import Meal from '#lib/meals/Meal.svelte';
	import Meals from '#lib/meals/Meals.svelte';
	import Week from '#lib/meals/Week.svelte';
	import DataNote from '#lib/ui/DataNote.svelte';
	import Failed from '#lib/ui/Failed.svelte';
	import Head from '#lib/ui/Head.svelte';

	let mounted = $state(false);
	let tries = $state(0);
	const q = $derived(mounted ? page.url.searchParams : new URLSearchParams());
	const id = $derived(q.get('m'));
	const view = $derived(q.get('view') === 'plan' ? 'plan' : 'meals');
	const given = $derived((q.get('p') ?? '').split(',').filter(Boolean).slice(0, 7));
	const recipe = $derived(id ? kitchen.recipe(id) : null);
	onMount(() => {
		kitchen.reread();
		// A shared link says for how many people it is.
		const n = Number(new URL(location.href).searchParams.get('n'));
		if (Number.isInteger(n) && n >= 1 && n <= 12) kitchen.save({ people: n });
		mounted = true;
	});
	$effect(() => {
		void tries;
		if (data.build) kitchen.load();
	});
	const failed = $derived(data.status === 'failed' || kitchen.failed);
</script>

<Head title={recipe ? recipe.name : view === 'plan' ? 'Suppers for the week' : 'What can we cook, and what will it cost?'} description="Weekday recipes from South African kitchens, priced from the latest shelf prices: what a serving costs, what you pay at the till, and a week of suppers for your money." path="/meals" og="meals" />
<DataNote loud />
{#if id && kitchen.file && recipe}
	{#key id}<Meal {recipe} />{/key}
{:else}
	<h1>{view === 'plan' ? 'Suppers for the week' : 'What can we cook tonight?'}</h1>
	{#if id && kitchen.file}<p class="mt-2 rounded bg-warn-bg px-4 py-2 font-semibold text-warn" role="status">We don’t have that meal, or no store has everything for it now.</p>{/if}
	<p class="mt-2 mb-4 max-w-prose text-muted">{view === 'plan' ? 'Say how much money you have and for how many people. You get the meals, one shopping list and the total at the till.' : 'Every meal has two prices: what one serving uses, and what you pay at the till, because stores sell whole packs.'}</p>
	<nav class="mb-5 flex gap-2" aria-label="Meals"><a class="chip" href="/meals" aria-current={view === 'meals' ? 'page' : undefined} data-on={view === 'meals'}>Meals</a><a class="chip" href="/meals?view=plan" aria-current={view === 'plan' ? 'page' : undefined} data-on={view === 'plan'}>Plan my week</a></nav>
	{#if failed}<Failed what="meals" again={() => { tries++; if (data.status === 'failed') location.reload(); }} />
	{:else if !mounted || !kitchen.file}<div class="grid gap-3 sm:grid-cols-2" aria-hidden="true">{#each { length: 6 } as _, i (i)}<div class="skeleton h-28"></div>{/each}</div>
	{:else if view === 'plan'}<Week {given} />
	{:else}<Meals />{/if}
{/if}
