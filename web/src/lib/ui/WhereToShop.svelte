<script lang="ts">
	import { rand } from '@tt/shared/format';
	import { data, plan, shopper, storeName } from '../data.svelte.ts';
	import type { Plan, ShopAnswer } from '../model.ts';
	import { mine } from '../store.svelte.ts';
	import { plural } from '../words.ts';
	import Needs from './Needs.svelte';
	import Price from './Price.svelte';
	import Store from './Store.svelte';
	/** Which store for this list: totals with what is missing by name, and whether a second stop pays. */
	let { onshop }: { onshop: (store: string) => void } = $props();
	let a = $state.raw<ShopAnswer | null>(null);
	let trip = $state(String(mine.prefs.tripCost / 100));
	$effect(() => {
		const items = $state.snapshot(mine.items).map((i) => ({ ...i, done: false })), who = shopper(), cost = mine.prefs.tripCost;
		if (!data.build) return;
		plan(items, who, cost).then((r) => (a = r)).catch(() => {});
	});
	/** Things some store does have; the rest is listed under "None of your stores has". */
	const all = $derived(mine.items.length - (a?.nowhere.length ?? 0));
	const best = $derived(a?.best);
	const second = $derived(a?.singles[1]);
	const label = (key: string, text: string) => mine.items.find((i) => i.key === key)?.label ?? text;
	function setTrip() {
		const n = Math.round(Number(trip.replace(/[^\d.,]/g, '').replace(',', '.')) * 100);
		if (n >= 0 && n <= 100_000) mine.setPrefs({ tripCost: n });
		trip = String(mine.prefs.tripCost / 100);
	}
	const splitWords = $derived.by(() => {
		const t = a?.two;
		if (!t || !best) return null;
		const [x, y] = t.stores;
		const extra = t.adds.length ? ` It also gets you ${t.adds.join(', ')}, which ${storeName(best.stores[0]!)} does not have.` : '';
		if (t.worthIt && t.net > 0) return { yes: true, head: `Yes, a second stop saves you ${rand(t.net)}`, text: `Shopping at both ${storeName(x!)} and ${storeName(y!)} is ${rand(t.saving)} cheaper, less ${rand(mine.prefs.tripCost)} for the extra trip.${extra}` };
		if (t.worthIt) return { yes: true, head: 'A second stop gets you the whole list', text: `It saves ${rand(Math.max(0, t.saving))} on what both have, and the extra trip costs ${rand(mine.prefs.tripCost)}.${extra}` };
		return { yes: false, head: 'No, one store is enough', text: `Going to both ${storeName(x!)} and ${storeName(y!)} saves only ${rand(Math.max(0, t.saving))}, and the extra trip costs you ${rand(mine.prefs.tripCost)}.${extra}` };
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
			<li class="text-[0.9375rem] leading-snug"><b class="text-bad">Not here:</b> {label(m.key, m.text)}{#if m.standIn}<span class="block text-sm text-muted">Closest: {m.standIn.name}, {rand(m.standIn.cost)} (not in the total)</span>{/if}</li>
		{/each}
	</ul>
{/snippet}

{#if !a}
	<div class="skeleton h-72" aria-hidden="true"></div>
{:else if !best}
	<div class="sheet p-5"><h2>No prices for this list yet</h2><p class="mt-1 text-muted">None of your stores has these items. Try plainer words, or add more stores under <a class="link" href="/settings">My stores</a>.</p></div>
{:else}
	<div class="grid items-start gap-6 md:grid-cols-2">
		<section aria-labelledby="one-store">
			<div class="slip p-4 pb-7">
				<h2 id="one-store">Cheapest in one stop</h2>
				<p class="mt-2 text-xl"><Store id={best.stores[0]!} strong /></p>
				<p class="mt-1 text-[3.5rem] leading-none"><Price cents={best.total} raised /></p>
				<p class="mt-1 text-muted">
					{best.missing.length ? `for ${best.picks.length} of your ${plural(all, 'item')}. ${plural(best.missing.length, 'item')} missing, named below.` : a.nowhere.length ? `for the ${plural(all, 'item')} we have prices for.` : `for all ${plural(all, 'item')}.`}
					{#if second && !second.missing.length && !best.missing.length && second.total > best.total}{' '}{rand(second.total - best.total)} less than {storeName(second.stores[0]!)}.{/if}
				</p>
				<div class="mt-4 border-t-2 border-dashed border-edge pt-3">{@render slip(best, false)}</div>
				<button class="btn btn-label mt-4 w-full" onclick={() => onshop(best.stores[0]!)}>Shop this list at {storeName(best.stores[0]!)}</button>
			</div>
		</section>
		<div class="grid gap-6">
			{#if a.nowhere.length}
				<section class="sheet p-4"><h2>None of your stores has</h2><ul class="mt-1 list-inside list-disc">{#each a.nowhere as m (m.key)}<li>{label(m.key, m.text)}{#if m.standIn}<span class="text-muted">, closest is {m.standIn.name} at {storeName(m.standIn.store)}</span>{/if}</li>{/each}</ul></section>
			{/if}
			<section class="sheet p-4" aria-labelledby="second">
				<p class="font-semibold text-muted">Is a second stop worth it?</p>
				{#if splitWords && a.two}
					<h2 id="second" class="mt-0.5 {splitWords.yes ? 'text-good' : ''}">{splitWords.head}</h2>
					<p class="mt-1">{splitWords.text}</p>
					<details class="mt-2"><summary class="flex min-h-11 items-center font-semibold underline underline-offset-3">What to buy where, {rand(a.two.total)} in all</summary><div class="pt-1">{@render slip(a.two, true)}</div></details>
				{:else}<h2 id="second" class="mt-0.5">No, one store has the best of everything</h2>{/if}
				<label class="mt-3 flex items-center gap-2 border-t border-line pt-3">An extra stop costs me R<input class="field w-20" inputmode="decimal" bind:value={trip} onchange={setTrip} aria-label="Cost of an extra stop in rand" /></label>
				<p class="mt-1 text-sm text-muted">Petrol and your time. Change it to what it is worth to you.</p>
			</section>
			{#if a.singles.length > 1}
				<section aria-labelledby="others">
					<h2 id="others" class="mb-2">The other stores</h2>
					<ul class="sheet divide-y divide-line">
						{#each a.singles.slice(1) as p (p.stores[0])}
							<li><details><summary class="flex min-h-14 list-none items-center gap-3 px-4 py-2"><span class="min-w-0 flex-1 leading-snug"><Store id={p.stores[0]!} /><span class="block text-[0.9375rem] {p.missing.length ? 'text-bad' : 'text-muted'}">{p.missing.length ? `${p.missing.length === 1 ? 'Not here' : `${p.missing.length} not here`}: ${p.missing.map((m) => label(m.key, m.text)).join(', ')}` : 'Has everything'}</span></span><Price cents={p.total} class="text-2xl" /></summary>
								<div class="border-t border-dashed border-edge px-4 py-3">{@render slip(p, false)}<button class="btn mt-3 w-full" onclick={() => onshop(p.stores[0]!)}>Shop this list here</button></div></details></li>
						{/each}
					</ul>
					<p class="mt-2 text-sm text-muted">Stores are ranked as if a missing item costs its highest price elsewhere, so a store never looks cheap because it lacks things.</p>
				</section>
			{/if}
		</div>
	</div>
{/if}
