<script lang="ts">
	import { aisleName, longDay, rand, shortDay, unitName } from '../i18n/format.ts';
	import { tr } from '../i18n/index.svelte.ts';
	import Rich from '../i18n/Rich.svelte';
	import { oneBranch } from '../branch.ts';
	import { data as live, storeName } from '../data.svelte.ts';
	import Head from '../ui/Head.svelte';
	import { pageFacts } from './facts.ts';
	import { basicsLead, pairLead } from './lead.ts';
	import { thousands as n } from './number.ts';
	import Turning from './Turning.svelte';
	let { data }: { data: ReturnType<typeof import('../server/made.ts').pairData> } = $props();
	const w = $derived(tr().pages);
	const p = $derived(data.now.pair);
	const a = $derived(storeName(p.a));
	const b = $derived(storeName(p.b));
	const day = $derived(longDay(data.day));
	const title = $derived(w.pairTitle(a, b, day));
	const description = $derived(w.pairDescription(a, b, n(p.shared), n(p.aCheaper), n(p.bCheaper), day));
	const named = (x: 'a' | 'b' | null) => (x === 'a' ? a : x === 'b' ? b : null);
	const days = $derived([p.a, p.b].map((id) => { const s = live.stores.find((x) => x.id === id); return s?.lastDay ? `${s.name} ${shortDay(s.lastDay)}` : ''; }).filter(Boolean).join(', '));
	const facts = $derived(pageFacts({ title, description, path: data.path, html: tr().html, day: data.changed, crumbs: [[w.compareH1, data.root], [w.pairH1(a, b), data.path]] }));
	const first = (s: string) => s[0]!.toUpperCase() + s.slice(1);
</script>

<Head {title} {description} path={data.path} og={tr().html === 'af-ZA' ? 'af-compare' : 'compare'} alternates={data.alternates} {facts} />
<h1>{w.pairH1(a, b)}</h1>
<Turning now={data.now} later={data.later}>
{#snippet children(is: typeof data.now | null, ended)}
{#if ended}<p class="mt-3 max-w-prose rounded bg-warn-bg px-4 py-3 text-warn">{is ? w.pairEnded(longDay(ended)) : w.pairTooFew(longDay(ended))}</p>{/if}
{#if is}
{const p = $derived(is.pair)}
{const lead = $derived(named(pairLead(p)))}
{const basics = $derived(named(basicsLead(p)))}
<section class="mt-4 max-w-3xl rounded-[5px] bg-label p-4 text-label-ink" aria-labelledby="answer">
	<h2 id="answer" class="text-2xl">{lead && basics && basics !== lead ? w.split(lead, basics) : lead ? w.moreOften(lead) : w.close}</h2>
	<p class="mt-1.5 text-lg leading-snug"><Rich text={w.counted(p.same)} values={{ a, b, shared: n(p.shared), x: n(p.aCheaper), y: n(p.bCheaper), same: n(p.same) }} /> {w.gap(Math.round(p.gap * 100))}</p>
	{#if p.basket}<p class="mt-2 leading-snug"><Rich text={w.basket} values={{ a, b, n: String(p.basket.things), x: rand(p.basket.a).replace(' ', '\u00a0'), y: rand(p.basket.b).replace(' ', '\u00a0') }} /></p>{/if}
</section>
{#if p.a === 'checkers' && p.b === 'shoprite'}<p class="mt-3 max-w-prose">{w.sameCompany}</p>{/if}

<section class="mt-8 max-w-3xl" aria-labelledby="aisles">
	<h2 id="aisles" class="mb-2">{w.aisles}</h2>
	<table class="sheet w-full">
		<thead><tr><th scope="col">{w.aisle}</th><th scope="col">{w.cheaperAt(a)}</th><th scope="col">{w.cheaperAt(b)}</th><th scope="col">{w.same}</th></tr></thead>
		<tbody>{#each p.aisles as r (r.aisle)}<tr><th scope="row">{aisleName(r.aisle)}</th><td><span class={{ low: r.aCheaper > r.bCheaper }}>{n(r.aCheaper)}</span></td><td><span class={{ low: r.bCheaper > r.aCheaper }}>{n(r.bCheaper)}</span></td><td>{n(r.same)}</td></tr>{/each}</tbody>
	</table>
</section>

<section class="mt-8 max-w-3xl" aria-labelledby="everyday">
	<h2 id="everyday" class="mb-1">{w.everyday}</h2>
	<p class="mb-2 text-muted">{w.everydayNote}</p>
	<table class="sheet w-full">
		<thead><tr><th scope="col">{w.item}</th><th scope="col">{a}</th><th scope="col">{b}</th></tr></thead>
		<tbody>
			{#each is.groceries as g (g.href)}
				{const x = $derived(Math.round(g.a))}
				{const y = $derived(Math.round(g.b))}
				<tr><th scope="row"><a class="link" href={g.href}>{first(g.name)}</a> <span class="text-sm font-normal text-muted">{unitName(g.unitLabel)}</span></th><td><span class={{ low: x < y }}>{rand(x)}</span></td><td><span class={{ low: y < x }}>{rand(y)}</span></td></tr>
			{/each}
		</tbody>
	</table>
	<p class="mt-3 text-sm text-muted"><Rich text={w.pairNote} values={{ days }} />{#if !ended && data.until}{' '}{w.pairUntil(longDay(data.until))}{/if}{#if oneBranch([p.a, p.b])}{' '}{tr().fresh.oneBranch}{/if}</p>
</section>
{/if}
{/snippet}
</Turning>

<nav class="mt-8 max-w-3xl" aria-label={w.compareH1}>
	<ul class="flex flex-wrap gap-2">{#each data.others as o (o.href)}<li><a class="chip" href={o.href}>{storeName(o.a)} / {storeName(o.b)}</a></li>{/each}</ul>
	<p class="mt-2"><a class="link inline-flex min-h-11 items-center font-semibold" href={data.root}>{w.compareH1}</a></p>
</nav>

<style>
	th,
	td {
		padding: 0.5rem;
		text-align: right;
		vertical-align: top;
		border-top: 1px solid var(--line);
		line-height: 1.3;
	}
	th:first-child {
		padding-left: 1rem;
		text-align: left;
		font-weight: 600;
	}
	td:last-child,
	th:last-child {
		padding-right: 1rem;
	}
	thead th {
		border-top: 0;
		font-size: 0.875rem;
		font-weight: 600;
		color: var(--muted);
		vertical-align: bottom;
	}
	.low {
		padding: 0 0.25rem;
		border-radius: 3px;
		background: var(--label);
		color: var(--label-ink);
		font-weight: 700;
	}
</style>
