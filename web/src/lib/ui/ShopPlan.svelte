<script lang="ts">
	import { oneBranch } from '../branch.ts';
	import { rand, shortDay } from '../i18n/format.ts';
	import { data, refresh, storeName } from '../data.svelte.ts';
	import { tr } from '../i18n/index.svelte.ts';
	import Rich from '../i18n/Rich.svelte';
	import type { ListPlan } from '../listplan.svelte.ts';
	import type { Plan } from '../model.ts';
	import { mine } from '../store.svelte.ts';
	import Icon from './Icon.svelte';
	import Needs from './Needs.svelte';
	import Price from './Price.svelte';
	import Store from './Store.svelte';
	/**
	 * Where to shop: every store in order, and whether a second stop pays. What to buy at a store opens on a tap.
	 * The big figure at the other stores is how much more they cost. Their own total would make a store with half of the list look cheap.
	 */
	let { plan, onshop }: { plan: ListPlan; onshop: (store: string) => void } = $props();
	let trip = $state(String(mine.prefs.tripCost / 100));
	const a = $derived(plan.answer);
	const best = $derived(plan.best);
	/** Things some store does have; the rest is listed under "None of your stores has". */
	const all = $derived(mine.items.length - (a?.nowhere.length ?? 0) - (a?.notes.length ?? 0));
	/** Lines that wait for a choice ("fruit"): in no total, and said so. */
	const open = $derived(mine.items.filter((i) => !i.done && plan.line.get(i.key)?.ask));
	/** Sold at a store, but the special we saw there is over: another thing than "none of your stores has it". */
	const over = $derived(a?.nowhere.filter((m) => plan.line.get(m.key)?.ended || m.unseen) ?? []);
	const gone = $derived(a?.nowhere.filter((m) => !over.includes(m)) ?? []);
	const endedAt = (key: string, store: string) => plan.line.get(key)?.over?.find((o) => o.store === store)?.day;
	const others = $derived(a?.singles.filter((p) => p !== a.best) ?? []);
	const real = $derived(others.filter((p) => p.picks.length * 2 >= all));
	const few = $derived(others.filter((p) => p.picks.length * 2 < all));
	const label = (key: string, text: string) => mine.items.find((i) => i.key === key)?.label ?? text;
	const names = (p: Plan) => tr().where.missing(p.missing.length, p.missing.length < 3 ? p.missing.map((m) => label(m.key, m.text)).join(', ') : '');
	/** What a store costs more than the best one. With something missing it is an estimate, so whole rands. */
	function dearer(p: Plan): string {
		const more = p.ranked - (best?.ranked ?? 0), sure = !p.missing.length && !best?.missing.length;
		if (sure) return more ? tr().where.more(rand(more)) : tr().where.same;
		return more < 100 ? tr().where.aboutSame : tr().where.aboutMore(rand(Math.round(more / 100) * 100).slice(0, -3));
	}
	function setTrip() {
		const n = Math.round(Number(trip.replace(/[^\d.,]/g, '').replace(',', '.')) * 100);
		if (n >= 0 && n <= 100_000) mine.setPrefs({ tripCost: n });
		trip = String(mine.prefs.tripCost / 100);
	}
	const splitWords = $derived.by(() => {
		const t = a?.two;
		if (!t || !best) return null;
		const [x, y] = t.stores;
		const extra = t.adds.length ? tr().where.extra(t.adds.join(', '), storeName(best.stores[0]!)) : '';
		if (t.worthIt && t.net > 0) return { yes: true, head: tr().where.yes(rand(t.net)), text: tr().where.yesText(storeName(x!), storeName(y!), rand(t.saving), rand(mine.prefs.tripCost)) + extra };
		if (t.worthIt) return { yes: true, head: tr().where.whole, text: tr().where.wholeText(rand(Math.max(0, t.saving)), rand(mine.prefs.tripCost)) + extra };
		return { yes: false, head: tr().where.no, text: tr().where.noText(storeName(x!), storeName(y!), rand(Math.max(0, t.saving)), rand(mine.prefs.tripCost)) + extra };
	});
</script>

{#snippet slip(p: Plan, big: boolean)}
	<ul class="grid grid-cols-1 gap-1.5">
		{#each p.picks as k (k.key)}
			<li>
				<div class="flex text-[0.9375rem] leading-snug"><span class="min-w-0">{k.grams ? `${k.grams / 1000} kg` : `${k.packs} x`} {k.name}</span><span class="leader" aria-hidden="true"></span><b class="self-end">{rand(k.cost)}</b></div>
				<p class="text-sm leading-tight text-muted">{#if big}<Store id={k.store} />{' '}{/if}<Needs needs={k.needs} />{#if k.apart}{' '}{tr().list.noPlain}{/if}</p>
			</li>
		{/each}
		{#each p.missing as m (m.key)}
			{const ended = $derived(p.stores.map((s) => endedAt(m.key, s)).find(Boolean))}
			<li class="text-[0.9375rem] leading-snug"><b class={ended || m.unseen ? 'text-warn' : 'text-bad'}>{ended ? tr().where.overHere(shortDay(ended, data.today)) : m.unseen ? tr().fresh.noNewHere : tr().where.notHere}</b> {label(m.key, m.text)}{#if m.standIn}<span class="block text-sm text-muted">{tr().where.closest(m.standIn.name, rand(m.standIn.cost))} {tr().where.notInTotal}</span>{/if}</li>
		{/each}
	</ul>
{/snippet}

{#snippet row(p: Plan)}
	<li>
		<details>
			<summary class="store">
				<Icon name="down" size={18} class="turn text-muted" />
				<span class="min-w-0 leading-snug"><Store id={p.stores[0]!} strong /><span class="block text-[0.9375rem]">{tr().where.forSome(rand(p.total), p.picks.length, mine.items.length)}{#if p.missing.length}<span class="block text-muted">{names(p)}</span>{/if}</span></span>
				<b class="text-right leading-tight">{dearer(p)}</b>
			</summary>
			<div class="border-t border-dashed border-edge px-4 py-3">{@render slip(p, false)}<button class="btn mt-3 w-full" onclick={() => onshop(p.stores[0]!)}>{tr().where.shopAt(storeName(p.stores[0]!))}</button></div>
		</details>
	</li>
{/snippet}

{#snippet unknown()}<h2>{tr().where.over}</h2><ul class="mt-1 list-inside list-disc">{#each over as m (m.key)}{const e = $derived(plan.line.get(m.key)?.ended)}<li>{label(m.key, m.text)}<span class="block text-muted">{e ? tr().fresh.endedAt(shortDay(e.day, data.today), storeName(e.store)) : tr().fresh.noNew(m.unseen!.map(storeName).join(', '))}</span></li>{/each}</ul>{/snippet}
{#snippet choose()}<h2>{tr().where.choose}</h2><p class="mt-1">{tr().where.chooseText(open.map((i) => i.label).join(', '))}</p>{/snippet}

{#if plan.failed}
	<div class="sheet p-5"><p>{tr().list.needPrices}</p><button class="btn btn-main mt-3" onclick={refresh}>{tr().failed.again}</button></div>
{:else if !a}
	<p class="mb-3 font-semibold" role="status">{tr().list.working}</p>
	<div class="skeleton h-72" aria-hidden="true"></div>
{:else if !best && open.length && !a.nowhere.length}
	<div class="sheet p-5">{@render choose()}</div>
{:else if !best && over.length && !gone.length}
	<div class="sheet p-5">{@render unknown()}</div>
{:else if !best}
	<div class="sheet p-5"><h2>{tr().where.none}</h2><p class="mt-1 text-muted"><Rich text={tr().where.noneText} /></p></div>
{:else}
	<div class={['grid grid-cols-1 gap-5', { busy: plan.busy }]} aria-busy={plan.busy}>
		<section aria-labelledby="one-store">
			<h2 id="one-store" class="mb-2">{tr().where.oneStop}</h2>
			<div class="first">
				<p class="flex flex-wrap items-end justify-between gap-x-4 gap-y-1"><span class="text-xl"><Store id={best.stores[0]!} strong /></span><Price cents={best.total} class="best-total text-5xl leading-none" raised /></p>
				<p class="mt-1 leading-snug">{tr().list.cheapestFor(best.picks.length, mine.items.length)}{#if best.missing.length}. {names(best)}{/if}</p>
				<button class="btn mt-3 w-full !border-label-ink !bg-label-ink !text-label" onclick={() => onshop(best.stores[0]!)}>{tr().where.shopAt(storeName(best.stores[0]!))}</button>
				<details class="mt-1"><summary class="flex min-h-11 items-center gap-1 font-semibold underline underline-offset-3">{tr().where.what}<Icon name="down" size={18} class="turn" /></summary><div class="mb-1 rounded-[3px] bg-paper p-3 text-ink">{@render slip(best, false)}</div></details>
			</div>
			{#if real.length}<ul class="sheet mt-2 divide-y divide-line">{#each real as p (p.stores[0])}{@render row(p)}{/each}</ul>{/if}
			{#if few.length}
				<details class="mt-1"><summary class="flex min-h-11 items-center gap-1 font-semibold underline underline-offset-3">{tr().where.few(few.length)}<Icon name="down" size={18} class="turn" /></summary><ul class="sheet divide-y divide-line">{#each few as p (p.stores[0])}{@render row(p)}{/each}</ul></details>
			{/if}
			{#if a.singles.some((p) => p.missing.length)}<p class="mt-2 text-sm text-muted">{tr().where.ranked}</p>{/if}
			{#if oneBranch(a.singles.flatMap((p) => p.stores))}<p class="mt-2 text-sm text-muted">{tr().fresh.oneBranch}</p>{/if}
		</section>
		<section class="sheet p-4" aria-labelledby="second">
			<p class="font-semibold text-muted">{tr().where.worth}</p>
			{#if splitWords && a.two}
				<h2 id="second" class="mt-0.5 {splitWords.yes ? 'text-good' : ''}">{splitWords.head}</h2>
				<p class="mt-1">{splitWords.text}</p>
				<details class="mt-2"><summary class="flex min-h-11 items-center gap-1 font-semibold underline underline-offset-3">{tr().where.split(rand(a.two.total))}<Icon name="down" size={18} class="turn" /></summary><div class="pt-1">{@render slip(a.two, true)}</div></details>
			{:else}<h2 id="second" class="mt-0.5">{tr().where.best}</h2>{/if}
			<label class="mt-3 flex items-center gap-2 border-t border-line pt-3">{tr().where.costs}<input class="field w-20" inputmode="decimal" bind:value={trip} onclick={(e) => e.currentTarget.select()} onchange={setTrip} aria-label={tr().where.costsLabel} /></label>
			<p class="mt-1 text-sm text-muted">{tr().where.costsNote}</p>
		</section>
		{#if open.length}<section class="sheet p-4">{@render choose()}</section>{/if}
		{#if over.length}<section class="sheet p-4">{@render unknown()}</section>{/if}
		{#if gone.length}
			<section class="sheet p-4"><h2>{tr().where.nowhere}</h2><ul class="mt-1 list-inside list-disc">{#each gone as m (m.key)}<li>{label(m.key, m.text)}{#if m.standIn}<span class="text-muted">{tr().where.closestAt(m.standIn.name, storeName(m.standIn.store))}</span>{/if}</li>{/each}</ul></section>
		{/if}
	</div>
{/if}

<style>
	.first {
		padding: 0.875rem 1rem 0.25rem;
		border-radius: 4px;
		background: var(--label);
		color: var(--label-ink);
	}
	.store {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr) minmax(0, max-content);
		align-items: center;
		gap: 0.625rem;
		min-height: 3.75rem;
		padding: 0.5rem 1rem 0.5rem 0.75rem;
		list-style: none;
	}
	.store::-webkit-details-marker {
		display: none;
	}
	.store:hover {
		background: var(--sunk);
	}
	.store:focus-visible {
		outline-offset: -3px;
	}
	details[open] > summary > :global(.turn) {
		rotate: 180deg;
	}
	.busy {
		opacity: 0.5;
		transition: opacity 0.2s 0.3s;
	}
</style>
