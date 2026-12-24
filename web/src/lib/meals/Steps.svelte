<script lang="ts">
	import { tr } from '../i18n/index.svelte.ts';
	/** What to do, the tip, and what to say about eating safely. The same in the app and on the page made in advance. */
	let { ahead, steps, tip, care, scaled }: { ahead?: string; steps: string[]; tip?: string; care: (keyof ReturnType<typeof tr>['meals']['care'])[]; /** Shown when the amounts are for another number of people than the steps. */ scaled?: string[] } = $props();
</script>

<section aria-labelledby="do">
	<h2 id="do" class="mb-2">{tr().meals.steps}</h2>
	{#if ahead}<p class="mb-3 rounded bg-info-bg px-4 py-2 font-semibold text-info">{tr().meals.dayBefore} {ahead}</p>{/if}
	<ol class="steps">{#each steps as s, i (i)}<li>{s}</li>{/each}</ol>
	{#if scaled?.length}
		<div class="mt-3 max-w-prose rounded bg-info-bg px-4 py-2 text-[0.9375rem] text-info">{#each scaled as s (s)}<p class="my-1">{s}</p>{/each}</div>
	{/if}
	{#if tip}<p class="mt-3 max-w-prose text-[0.9375rem] text-muted">{tip}</p>{/if}
	{#if care.length}
		<h3 class="mt-4 font-bold">{tr().meals.safe}</h3>
		<ul class="mt-1 max-w-prose list-disc pl-5 text-[0.9375rem]">{#each care as c (c)}<li class="mt-1">{tr().meals.care[c]}</li>{/each}</ul>
	{/if}
</section>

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
