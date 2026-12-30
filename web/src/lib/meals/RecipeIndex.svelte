<script lang="ts">
	import { longDay, rand } from '../i18n/format.ts';
	import { tr } from '../i18n/index.svelte.ts';
	import { oneBranch } from '../branch.ts';
	import { pageFacts } from '../pages/facts.ts';
	import Head from '../ui/Head.svelte';
	import Turning from '../pages/Turning.svelte';
	/** Every recipe, with a link to its own page. */
	let { data }: { data: ReturnType<typeof import('../server/recipes.ts').recipeIndex> } = $props();
	const w = $derived(tr().recipes);
	const m = $derived(tr().meals);
	const day = $derived(data.day ? longDay(data.day) : '');
	const title = $derived(w.title(data.count));
	const description = $derived(w.description(data.count, day));
	const facts = $derived(data.day ? pageFacts({ title, description, path: data.path, html: tr().html, day: data.changed, crumbs: [[w.h1, data.path]] }) : undefined);
</script>

<Head {title} {description} path={data.path} og="meals" alternates={data.alternates} {facts} />
<h1>{w.h1}</h1>
<p class="mt-2 max-w-prose text-muted">{w.intro(data.count, day)}<Turning now={data.until} later={data.later} as="span">{#snippet children(until)}{#if until}{' '}{w.until(longDay(until))}{/if}{/snippet}</Turning>{#if oneBranch(data.stores)}{' '}{tr().fresh.oneBranch}{/if}</p>
<p class="mt-3 mb-6 flex flex-wrap gap-2"><a class="btn btn-main" href="/meals">{w.search}</a><a class="btn" href="/meals?view=plan">{m.plan}</a></p>
{#each data.kinds as k (k.kind)}
	<section class="mb-7" aria-labelledby={k.kind}>
		<h2 id={k.kind} class="mb-1.5">{m.kinds[k.kind]}</h2>
		<ul class="sheet cols">
			{#each k.recipes as r (r.href)}
				<li><a href={r.href} class="flex min-h-14 items-center justify-between gap-3 px-4 py-2 hover:bg-sunk"><span class="min-w-0 leading-snug"><span class="font-semibold underline decoration-1 underline-offset-3">{r.name}</span><span class="block text-sm text-muted">{m.minutes(r.mins)}{r.soak ? `, ${m.soak}` : ''}</span></span><Turning now={r.serving} later={r.later} as="span" class="text-right leading-tight">{#snippet children(s)}{#if s != null}<b class="fig text-xl">{rand(s)}</b><span class="block text-sm whitespace-nowrap text-muted">{m.aServing}</span>{/if}{/snippet}</Turning></a></li>
			{/each}
		</ul>
	</section>
{/each}

<style>
	li {
		break-inside: avoid;
		border-bottom: 1px solid var(--line);
	}
	@media (min-width: 768px) {
		.cols {
			columns: 2;
			column-gap: 0;
		}
	}
</style>
