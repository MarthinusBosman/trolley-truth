<script lang="ts">
	import { rand } from '@tt/shared/format';
	import { data, plan, shopper, storeName } from '../data.svelte.ts';
	import type { Plan, ShopAnswer } from '../model.ts';
	import { mine } from '../store.svelte.ts';
	import { t } from '../text.ts';
	import { plural } from '../words.ts';
	import Needs from './Needs.svelte';
	import Price from './Price.svelte';
	import Store from './Store.svelte';
	/** Where to shop: first every store with its total, then the slip of the one you tap, then whether a second stop pays. */
	let { onshop }: { onshop: (store: string) => void } = $props();
	let a = $state.raw<ShopAnswer | null>(null);
	let chosen = $state<string | null>(null);
	let trip = $state(String(mine.prefs.tripCost / 100));
	$effect(() => {
		const items = $state.snapshot(mine.items).map((i) => ({ ...i, done: false })), who = shopper(), cost = mine.prefs.tripCost;
		if (!data.build) return;
		plan(items, who, cost).then((r) => (a = r)).catch(() => {});
	});
	/** Things some store does have; the rest is listed under "None of your stores has". */
	const all = $derived(mine.items.length - (a?.nowhere.length ?? 0));
	const best = $derived(a?.best);
	const real = $derived(a?.singles.filter((p) => p === a?.best || p.picks.length * 2 >= all) ?? []);
	/** A pharmacy with three of your twelve things has a small total, not a good one. */
	const few = $derived(a?.singles.filter((p) => !real.includes(p)) ?? []);
	const shown = $derived(a?.singles.find((p) => p.stores[0] === chosen) ?? best);
	const next = $derived(real.find((p) => p !== best && !p.missing.length));
	const label = (key: string, text: string) => mine.items.find((i) => i.key === key)?.label ?? text;
	const missingText = (p: Plan) => (p.missing.length ? (p.missing.length === 1 ? `${t().plan.notHere} ${label(p.missing[0]!.key, p.missing[0]!.text)}` : t().plan.missing(p.missing.length)) : t().plan.everything);
	function setTrip() {
		const n = Math.round(Number(trip.replace(/[^\d.,]/g, '').replace(',', '.')) * 100);
		if (n >= 0 && n <= 100_000) mine.setPrefs({ tripCost: n });
		trip = String(mine.prefs.tripCost / 100);
	}
	const splitWords = $derived.by(() => {
		const s = a?.two;
		if (!s || !best) return null;
		const [x, y] = s.stores;
		const extra = s.adds.length ? ` It also gets you ${s.adds.join(', ')}, which ${storeName(best.stores[0]!)} does not have.` : '';
		if (s.worthIt && s.net > 0) return { yes: true, head: `Yes, a second stop saves you ${rand(s.net)}`, text: `Shopping at both ${storeName(x!)} and ${storeName(y!)} is ${rand(s.saving)} cheaper, less ${rand(mine.prefs.tripCost)} for the extra trip.${extra}` };
		if (s.worthIt) return { yes: true, head: 'A second stop gets you the whole list', text: `It saves ${rand(Math.max(0, s.saving))} on what both have, and the extra trip costs ${rand(mine.prefs.tripCost)}.${extra}` };
		return { yes: false, head: 'No, one store is enough', text: `Going to both ${storeName(x!)} and ${storeName(y!)} saves only ${rand(Math.max(0, s.saving))}, and the extra trip costs you ${rand(mine.prefs.tripCost)}.${extra}` };
	});
</script>

{#snippet slip(p: Plan, big: boolean)}
	<ul class="grid gap-1.5">
		{#each p.picks as k (k.key)}
			<li>
				<div class="flex text-[0.9375rem] leading-snug"><span class="min-w-0">{k.grams ? `${k.grams / 1000} kg` : `${k.packs} x`} {k.name}</span><span class="leader" aria-hidden="true"></span><b class="self-end">{rand(k.cost)}</b></div>
				<p class="text-sm leading-tight text-muted">{#if big}<Store id={k.store} />{' '}{/if}<Needs needs={k.needs} /></p>
			</li>
		{/each}
		{#each p.missing as m (m.key)}
			<li class="text-[0.9375rem] leading-snug"><b class="text-bad">{t().plan.notHere}</b> {label(m.key, m.text)}{#if m.standIn}<span class="block text-sm text-muted">{t().plan.closest(m.standIn.name, rand(m.standIn.cost))}</span>{/if}</li>
		{/each}
	</ul>
{/snippet}
{#snippet row(p: Plan)}
	{const id = $derived(p.stores[0]!)}
	<li>
		<button class={['store', { first: p === best }]} aria-pressed={shown === p} onclick={() => (chosen = id)}>
			<span class="min-w-0 leading-snug"><span class={p === best ? 'text-xl' : 'text-lg'}><Store {id} strong /></span><span class="block text-[0.9375rem]">{missingText(p)}</span></span>
			<Price cents={p.total} class={p === best ? 'text-5xl leading-none' : 'text-[1.75rem] leading-none'} raised={p === best} />
		</button>
	</li>
{/snippet}

{#if !a}
	<p class="mb-3 font-semibold" role="status">{t().list.working}</p>
	<div class="skeleton h-72" aria-hidden="true"></div>
{:else if !best || !shown}
	<div class="sheet p-5"><h2>No prices for this list yet</h2><p class="mt-1 text-muted">None of your stores has these items. Try plainer words, or add more stores under <a class="link" href="/settings">Stores and cards</a>.</p></div>
{:else}
	<div class="grid items-start gap-7 md:grid-cols-2">
		<div class="grid min-w-0 gap-7">
			<section aria-labelledby="one-store">
				<h2 id="one-store" class="mb-2">{t().plan.one}</h2>
				<ul class="sheet overflow-clip">
					{#each real as p (p.stores[0])}{@render row(p)}{/each}
				</ul>
				{#if next && !best.missing.length && next.total > best.total}<p class="mt-2">{t().plan.less(rand(next.total - best.total), storeName(next.stores[0]!))}.</p>{/if}
				{#if few.length}
					<details class="mt-1"><summary class="flex min-h-11 items-center font-semibold underline underline-offset-3">{t().plan.few(few.length)}</summary><ul class="sheet overflow-clip">{#each few as p (p.stores[0])}{@render row(p)}{/each}</ul></details>
				{/if}
				{#if a.singles.some((p) => p.missing.length)}<p class="mt-2 text-sm text-muted">{t().plan.fair}</p>{/if}
			</section>
			{#if a.nowhere.length}
				<section class="sheet p-4"><h2>{t().plan.nowhere}</h2><ul class="mt-1 list-inside list-disc">{#each a.nowhere as m (m.key)}<li>{label(m.key, m.text)}{#if m.standIn}<span class="text-muted">, {t().plan.closestAt(m.standIn.name, storeName(m.standIn.store))}</span>{/if}</li>{/each}</ul></section>
			{/if}
			<section class="sheet order-last p-4 md:order-none" aria-labelledby="second">
				<p class="font-semibold text-muted">Is a second stop worth it?</p>
				{#if splitWords && a.two}
					<h2 id="second" class="mt-0.5 {splitWords.yes ? 'text-good' : ''}">{splitWords.head}</h2>
					<p class="mt-1">{splitWords.text}</p>
					<details class="mt-2"><summary class="flex min-h-11 items-center font-semibold underline underline-offset-3">What to buy where, {rand(a.two.total)} in all</summary><div class="pt-1">{@render slip(a.two, true)}</div></details>
				{:else}<h2 id="second" class="mt-0.5">No, one store has the best of everything</h2>{/if}
				<label class="mt-3 flex items-center gap-2 border-t border-line pt-3">An extra stop costs me R<input class="field w-20" inputmode="decimal" bind:value={trip} onchange={setTrip} aria-label="Cost of an extra stop in rand" /></label>
				<p class="mt-1 text-sm text-muted">Petrol and your time. Change it to what it is worth to you.</p>
			</section>
		</div>
		<section class="slip p-4 pb-7" aria-labelledby="slip" aria-live="polite">
			<h2 id="slip">{t().plan.at(storeName(shown.stores[0]!))}</h2>
			<p class="mt-1 text-muted"><b class="fig text-2xl text-ink">{rand(shown.total)}</b> {shown.missing.length ? t().plan.some(shown.picks.length, all) : a.nowhere.length ? t().plan.priced(all) : t().plan.full(all)}</p>
			<div class="my-3 border-y-2 border-dashed border-edge py-3">{@render slip(shown, false)}</div>
			<button class="btn btn-label w-full" onclick={() => onshop(shown!.stores[0]!)}>{t().plan.shop(storeName(shown.stores[0]!))}</button>
			{#if all < mine.items.length}<p class="mt-2 text-sm text-muted">{plural(mine.items.length - all, 'thing')} on your list without a price.</p>{/if}
		</section>
	</div>
{/if}

<style>
	li + li .store {
		border-top: 1px solid var(--line);
	}
	.store {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		align-items: center;
		gap: 0.75rem;
		width: 100%;
		min-height: 4rem;
		padding: 0.5rem 1rem;
		text-align: left;
	}
	.store:hover {
		background: var(--sunk);
	}
	.store[aria-pressed='true'] {
		box-shadow: inset 0 0 0 2.5px var(--ink);
	}
	.first,
	.first:hover {
		background: var(--label);
		color: var(--label-ink);
	}
	.first[aria-pressed='true'] {
		box-shadow: inset 0 0 0 2.5px var(--label-ink);
	}
	.store:focus-visible {
		outline-offset: -4px;
	}
</style>
