<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { data } from '#lib/data.svelte.ts';
	import { lang, tr } from '#lib/i18n/index.svelte.ts';
	import { RECIPES_AT } from '#lib/meals/address.ts';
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

<Head title={recipe ? kitchen.name(recipe) : view === 'plan' ? tr().meals.planTitle : tr().meals.title} description={tr().meals.description} path="/meals" og="meals" />
<DataNote loud />
{#if id && kitchen.file && recipe}
	{#key id}<Meal {recipe} />{/key}
{:else}
	<h1>{view === 'plan' ? tr().meals.planTitle : tr().meals.h1}</h1>
	{#if id && kitchen.file}<p class="mt-2 rounded bg-warn-bg px-4 py-2 font-semibold text-warn" role="status">{tr().meals.gone}</p>{/if}
	<p class="mt-2 mb-4 max-w-prose text-muted">{view === 'plan' ? tr().meals.planLead : tr().meals.lead}</p>
	<nav class="mb-5 flex gap-2" aria-label={tr().meals.meals}><a class="chip" href="/meals" aria-current={view === 'meals' ? 'page' : undefined} data-on={view === 'meals'}>{tr().meals.meals}</a><a class="chip" href="/meals?view=plan" aria-current={view === 'plan' ? 'page' : undefined} data-on={view === 'plan'}>{tr().meals.plan}</a></nav>
	{#if failed}<Failed what="meals" again={() => { tries++; if (data.status === 'failed') location.reload(); }} />
	{:else if !mounted || !kitchen.file}<div class="grid gap-3 sm:grid-cols-2" aria-hidden="true">{#each { length: 6 } as _, i (i)}<div class="skeleton h-28"></div>{/each}</div>
	{:else if view === 'plan'}<Week {given} around={q.get('with')} />
	{:else}<Meals />{/if}
	{#if view === 'meals'}<p class="mt-6"><a class="link inline-flex min-h-11 items-center font-semibold" href={RECIPES_AT[lang()]} data-sveltekit-reload>{tr().meals.allRecipes}</a></p>{/if}
{/if}
