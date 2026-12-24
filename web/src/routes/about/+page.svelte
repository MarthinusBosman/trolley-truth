<script lang="ts">
	import { dayYear, shortDay } from '#lib/i18n/format.ts';
	import { data, late, storeNote } from '#lib/data.svelte.ts';
	import { FRONT } from '#lib/front.ts';
	import { tr } from '#lib/i18n/index.svelte.ts';
	import Rich from '#lib/i18n/Rich.svelte';
	import Head from '#lib/ui/Head.svelte';
	import Store from '#lib/ui/Store.svelte';
	import Verdict, { VERDICTS } from '#lib/ui/Verdict.svelte';
	import type { Verdict as V } from '@tt/shared/types';
	const n = (x: number) => String(x).replace(/\B(?=(\d{3})+$)/g, ' ');
	const newest = $derived(data.stores.filter((s) => s.lastDay && s.lastDay === data.seen).map((s) => s.name).join(', '));
	const since = $derived(data.meta?.historyFrom ?? FRONT?.historyFrom ?? '');
</script>

<Head title={tr().about.title} description={tr().about.description} path="/about" og="about" />
<div class="prose">
	<h1>{tr().about.h1}</h1>
	<p class="lead">{tr().about.lead}</p>

	<h2>{tr().about.from}</h2>
	<p>{tr().about.fromText}</p>
	{#if data.stores.length}
		<ul class="sheet not-prose my-4 divide-y divide-line">
			{#each data.stores as s (s.id)}
				<li class="flex flex-wrap items-baseline justify-between gap-x-4 px-4 py-2.5"><Store id={s.id} /><span class="text-[0.9375rem] text-muted">{tr().about.products(n(s.items))} · {s.lastDay ? tr().row.seen(shortDay(s.lastDay, data.today)) : tr().about.notRead}</span>{#if storeNote(s)}<span class={['w-full text-[0.9375rem]', late(s) ? 'text-warn' : 'text-muted']}>{storeNote(s)}</span>{/if}</li>
			{/each}
		</ul>
		{#if newest}<p class="mb-4">{tr().fresh.read(shortDay(data.seen, data.today), newest)}{#if !data.stores.some(late)}{' '}{tr().fresh.all}{/if}</p>{/if}
	{/if}
	<p>{tr().about.online}</p>

	<h2>{tr().about.compare}</h2>
	<p><Rich text={tr().about.compareText} /></p>
	<p>{tr().about.unsure}</p>

	<h2 id="specials">{tr().about.judge}</h2>
	<dl>
		{#each Object.entries(VERDICTS) as [v, x] (v)}<dt><Verdict verdict={v as V} /></dt><dd>{x.help}</dd>{/each}
	</dl>
	{#if since}<p>{tr().about.since(dayYear(since))}</p>{/if}

	<h2>{tr().about.wrong}</h2>
	<p>{tr().about.wrongText}</p>

	<h2 id="privacy">{tr().about.privacy}</h2>
	<p><Rich text={tr().about.privacyText} /></p>

	<h2>{tr().about.owner}</h2>
	<p><Rich text={tr().about.ownerText} /></p>

	<h2>{tr().about.code}</h2>
	<p><Rich text={tr().about.codeText} /></p>
</div>

<style>
	.prose {
		max-width: 42rem;
	}
	.prose h2 {
		margin-top: 2.25rem;
	}
	.prose > p {
		margin-top: 0.625rem;
		font-size: 1.0625rem;
	}
	.lead {
		font-size: 1.25rem !important;
		line-height: 1.35;
	}
	dl {
		display: grid;
		gap: 0.25rem 1rem;
		margin-top: 0.75rem;
	}
	dd {
		margin-bottom: 0.5rem;
	}
	@media (min-width: 640px) {
		dl {
			grid-template-columns: max-content 1fr;
		}
	}
</style>
