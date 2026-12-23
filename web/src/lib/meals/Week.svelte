<script lang="ts">
	import { onMount, tick, untrack } from 'svelte';
	import Have from './Have.svelte';
	import { rand, sizeText } from '@tt/shared/format';
	import { planWeek, type Plan } from '@tt/shared/meals/plan';
	import { needsOf } from '@tt/shared/meals/price';
	import { minutes } from '@tt/shared/meals/text';
	import { mine } from '../store.svelte.ts';
	import { plural } from '../words.ts';
	import Icon from '../ui/Icon.svelte';
	import Stepper from '../ui/Stepper.svelte';
	import Buy from './Buy.svelte';
	import Filters from './Filters.svelte';
	import { kitchen } from './kitchen.svelte.ts';
	import People from './People.svelte';
	import { share } from './share.ts';
	/** `given`: meals from a shared link. */
	let { given = [] }: { given?: string[] } = $props();

	let plan = $state.raw<Plan | null>(null);
	let none = $state(false);
	let busy = $state(false);
	let chosen = $state<string | null>(null);
	let seed = $state(1);
	let locked = $state<string[]>([]);
	let result = $state<HTMLElement | null>(null);
	/** Cents given when this plan was made: typing a new amount changes nothing until you plan again. */
	let limit = $state<number | null>(null);
	/** Rands as typed; empty = no limit. */
	let money = $state<number | null>(untrack(() => kitchen.saved.budget || null));

	const ask = (keep: string[], skip: string[], days = kitchen.saved.days, filters = kitchen.filters) => ({
		people: kitchen.saved.people, days, budget: money && money > 0 ? Math.round(money * 100) : null, filters: new Set(filters), stores: kitchen.stores, cards: [...mine.prefs.cards], have: kitchen.have, keep, skip: new Set(skip), seed
	});
	async function make(keep: string[], skip: string[] = [], days?: number, filters?: typeof kitchen.filters, go = false) {
		if (!kitchen.file) return;
		busy = true;
		await tick();
		await new Promise((r) => setTimeout(r, 30)); // lets the button show that it is working
		plan = planWeek(kitchen.file.ingredients, kitchen.file.recipes, ask(keep, skip, days, filters));
		none = !plan;
		limit = money && money > 0 ? Math.round(money * 100) : null;
		madeFor = basis;
		chosen = null;
		busy = false;
		if (plan) kitchen.save({ plan: plan.meals, budget: money && money > 0 ? Math.round(money) : 0 });
		if (go) { await tick(); result?.scrollIntoView({ block: 'start' }); result?.focus({ preventScroll: true }); }
	}
	onMount(() => {
		const known = (given.length ? given : kitchen.saved.plan).filter((id) => kitchen.recipe(id));
		if (known.length) { if (given.length) kitchen.save({ days: Math.max(2, known.length) }); void make(known, [], known.length, []); }
	});
	/** Other people at the table, other stores or something you turn out to have: the same meals, priced again. */
	const basis = $derived([kitchen.saved.people, [...kitchen.have].sort().join(), kitchen.stores.join(), mine.prefs.cards.join()].join('|'));
	let madeFor = '';
	$effect(() => {
		const now = basis;
		untrack(() => { if (plan && !busy && now !== madeFor) void make([...plan.meals], [], plan.meals.length, []); });
	});
	const swap = (id: string) => { seed++; void make(plan!.meals.filter((m) => m !== id), [id], plan!.meals.length); };
	const fresh = () => void make(locked, [], undefined, undefined, true);
	const another = () => { seed++; void make(locked.filter((id) => plan?.meals.includes(id)), [], undefined, undefined, true); };
	const lock = (id: string) => (locked = locked.includes(id) ? locked.filter((x) => x !== id) : [...locked, id]);
	const name = (key: string) => kitchen.by.get(key)?.name ?? key;
	const bill = $derived(plan ? (plan.others.find((b) => b.store === chosen) ?? plan.bill) : null);
	const left = $derived(plan?.left.filter((l) => l.soon && l.worth >= 200) ?? []);
	const kept = $derived(plan?.left.filter((l) => !l.soon) ?? []);
	/** What the same meals cost when every one is bought for by itself. */
	const alone = $derived(plan ? plan.meals.reduce((a, id) => a + kitchen.till.bill(needsOf(kitchen.recipe(id)!, kitchen.saved.people), plan!.store).till, 0) : 0);
	const freeze = $derived(plan?.meals.slice(2).some((id) => kitchen.recipe(id)!.uses.some((u) => kitchen.by.get(u.key)?.keeps === 60 && kitchen.by.get(u.key)?.diet === 'meat')) ?? false);
	const send = () => share('Meals for the week', plan!.meals.map((id) => kitchen.recipe(id)!.name).join('\n'), `/meals?view=plan&p=${plan!.meals.join(',')}&n=${kitchen.saved.people}`);
</script>

<!-- Not a form: the plus, minus and filter buttons would send it, and each tap would make another plan. -->
<section class="sheet grid grid-cols-[minmax(0,1fr)] gap-4 p-4" aria-label="Your week">
	<div class="flex flex-wrap items-end gap-x-6 gap-y-3">
		<label class="grid gap-1 font-bold">Money for these meals<span class="relative"><span class="absolute top-1/2 left-3 -translate-y-1/2 font-normal" aria-hidden="true">R</span><input class="field !w-36 !pl-7" type="number" inputmode="numeric" min="0" max="20000" step="1" bind:value={money} onkeydown={(e) => { if (e.key === 'Enter') fresh(); }} placeholder="no limit" /></span></label>
		<div class="flex min-h-11 items-center gap-3"><span class="font-bold">Suppers</span><Stepper value={kitchen.saved.days} name="suppers" onchange={(n) => kitchen.save({ days: Math.max(2, Math.min(7, n)) })} /></div>
		<People />
	</div>
	<div class="min-w-0"><Filters /></div>
	<Have />
	<button class="btn btn-label sm:justify-self-start" disabled={busy} onclick={fresh}><Icon name="pot" size={20} />{busy ? 'Working it out…' : 'Plan my week'}</button>
	<p class="text-[0.9375rem] text-muted">One shop at one store. The plan picks meals that use up each other’s packs, so less goes to waste.</p>
</section>

{#if none}
	<div class="sheet mt-5 p-5" role="alert"><h2>We can’t fill that many days</h2><p class="mt-1 text-muted">No single store of yours has everything for {plural(kitchen.saved.days, 'different supper')} with these filters. Take a filter away or plan fewer days.</p></div>
{:else if plan && bill}
	<div class="mt-6 grid grid-cols-[minmax(0,1fr)] items-start gap-6 outline-none md:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]" bind:this={result} tabindex="-1">
		<div class="grid grid-cols-[minmax(0,1fr)] gap-5">
			{#if plan.over}
				<p class="rounded bg-warn-bg px-4 py-3 font-semibold text-warn" role="status">This is the cheapest plan we could find, and it is still {rand(plan.over)} over your money. Try fewer suppers, or tick what you have at home.</p>
			{:else}
				<p class="rounded bg-good-bg px-4 py-3 text-good" role="status"><b>{plural(plan.meals.length, 'supper')} for {kitchen.saved.people}: {rand(plan.bill.till)}</b>{limit ? `, ${rand(limit - plan.bill.till)} under your money` : ''}. That is {rand(plan.bill.till / plan.meals.length / kitchen.saved.people)} a person a meal.{alone > plan.bill.till ? ` Buying for each meal by itself would cost ${rand(alone)}.` : ''}</p>
			{/if}
			<section aria-labelledby="meals">
				<h2 id="meals" class="mb-2">Cook them in this order</h2>
				<ol class="sheet divide-y divide-line">
					{#each plan.meals as id, i (id)}
						{const r = $derived(kitchen.recipe(id)!)}
						<li class="flex flex-wrap items-center gap-x-2 py-2 pr-2 pl-4">
							<span class="fig w-6 text-2xl text-muted">{i + 1}</span>
							<div class="min-w-0 flex-1 basis-44 leading-tight"><a class="font-bold hover:underline" href="/meals?m={id}">{r.name}</a><p class="text-[0.9375rem] text-muted">{minutes(r.mins)}{r.ahead ? ', soak the night before' : ''}</p></div>
							<div class="ml-auto flex gap-2"><button class="chip" aria-pressed={locked.includes(id)} onclick={() => lock(id)} aria-label="Keep {r.name}">Keep</button><button class="chip" disabled={busy} onclick={() => swap(id)} aria-label="Swap {r.name} for another meal">Swap</button></div>
						</li>
					{/each}
				</ol>
				<p class="mt-2 text-[0.9375rem] text-muted">What spoils first comes first.{freeze ? ' Freeze the meat for later in the week, and take it out the night before.' : ''}</p>
				<div class="mt-3 flex flex-wrap gap-2"><button class="btn" disabled={busy} onclick={another}>{locked.length ? 'Change the rest' : 'Another plan'}</button><button class="btn" onclick={send}><Icon name="share" size={20} />Share this plan</button></div>
			</section>
			{#if plan.shared.length}
				<section aria-labelledby="shared"><h2 id="shared" class="mb-1">Used in more than one meal</h2>
					<ul class="list-disc pl-5">{#each plan.shared.slice(0, 8) as s (s.key)}<li>{name(s.key)}: {s.meals.length} meals</li>{/each}</ul>
				</section>
			{/if}
			<section aria-labelledby="left"><h2 id="left" class="mb-1">What is left over</h2>
				{#if left.length}<ul class="list-disc pl-5">{#each left as l (l.key)}<li>{sizeText(l.amount < 20 ? l.amount : Math.round(l.amount / 10) * 10, kitchen.by.get(l.key)!.unit)}{kitchen.by.get(l.key)!.unit === 'each' ? ' x' : ''} {name(l.key)}, worth {rand(l.worth)}. Use it within {l.days} days.</li>{/each}</ul>
				{:else}<p>Almost nothing that spoils.</p>{/if}
				{#if kept.length}<p class="mt-1 text-[0.9375rem] text-muted">Keeps for next time: {kept.map((l) => name(l.key)).join(', ')}.</p>{/if}
			</section>
		</div>
		<Buy bills={plan.others} title="What to buy for the week" bind:chosen />
	</div>
{/if}
