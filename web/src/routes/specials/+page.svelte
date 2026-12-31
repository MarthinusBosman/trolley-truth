<script lang="ts">
	import { onMount } from 'svelte';
	import { beforeNavigate, goto } from '$app/navigation';
	import { aisleName, dayYear, rand, shortDay, unitName } from '#lib/i18n/format.ts';
	import { tr } from '#lib/i18n/index.svelte.ts';
	import { oneBranch } from '#lib/branch.ts';
	import { daysBetween } from '@tt/shared/format';
	import { ALWAYS_ON_DAYS } from '@tt/shared/truth';
	import type { SpecialRow } from '@tt/shared/types';
	import { cardName, data, search, shopper, specials, typeAisles } from '#lib/data.svelte.ts';
	import type { Row } from '#lib/model.ts';
	import { mine } from '#lib/store.svelte.ts';
	import { onlyClaimed } from '#lib/traps.ts';
	import DataNote from '#lib/ui/DataNote.svelte';
	import Failed from '#lib/ui/Failed.svelte';
	import Head from '#lib/ui/Head.svelte';
	import Icon from '#lib/ui/Icon.svelte';
	import Needs from '#lib/ui/Needs.svelte';
	import Price from '#lib/ui/Price.svelte';
	import PriceRow from '#lib/ui/PriceRow.svelte';
	import Store from '#lib/ui/Store.svelte';
	import Verdict, { VERDICTS } from '#lib/ui/Verdict.svelte';
	import { filterFrom, labelOf, whyOf, type Label } from '#lib/verdict.ts';

	let all = $state.raw<SpecialRow[] | null>(null);
	let aisles = $state.raw<Record<string, string>>({});
	let failed = $state(false);
	let tries = $state(0);
	let verdict = $state<Label | ''>('');
	let store = $state('');
	let aisle = $state('');
	let q = $state('');
	let limit = $state(50);
	let mounted = $state(false);
	/** Somebody tapped a link: a late change of the address would cancel that and leave them here. */
	let leaving = false;
	beforeNavigate(({ to }) => { leaving = !!to && to.url.pathname !== '/specials'; });
	onMount(() => {
		const p = new URL(location.href).searchParams;
		const v = p.get('verdict');
		if (v && v in VERDICTS) verdict = v as Label;
		store = p.get('store') ?? '';
		aisle = p.get('aisle') ?? '';
		q = p.get('q') ?? '';
		mounted = true;
	});
	$effect(() => {
		void tries;
		if (!data.build) return;
		specials().then((s) => {
			// A store can list one product twice; the first is the better special.
			const seen = new Set<string>();
			const once = s.filter((x) => { const k = `${x.id} ${x.store}`; return !seen.has(k) && seen.add(k); });
			// What we can judge first. The order inside each half stays: most saved on top.
			all = [...once.filter((x) => x.truth.verdict !== 'watching'), ...once.filter((x) => x.truth.verdict === 'watching')];
			verdict = filterFrom(verdict, all.map((x) => x.truth));
			failed = false;
		}, () => (failed = !all));
		typeAisles().then((a) => (aisles = a)).catch(() => {});
	});
	$effect(() => {
		if (!mounted) return;
		const p = new URLSearchParams(Object.entries({ verdict, store, aisle, q: q.trim() }).filter(([, v]) => v));
		const to = p.size ? `/specials?${p}` : '/specials';
		const wait = setTimeout(() => { if (!leaving && location.pathname === '/specials' && location.pathname + location.search !== to) goto(to, { replace: true, shallow: true }); }, 200);
		return () => clearTimeout(wait);
	});
	const who = $derived(shopper());
	/** Past the first three weeks, but specials from before we started can't be judged yet. */
	const early = $derived(!!data.since && !data.young && daysBetween(data.since, data.day) <= ALWAYS_ON_DAYS);
	const aisleOf = (s: SpecialRow) => aisles[s.type ?? ''] ?? 'Other';
	const fold = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
	const words = $derived(fold(q).split(/\s+/).filter(Boolean));
	/** Over since the files were made. One with an earlier day was still on when we saw it after that day. */
	const over = (s: SpecialRow) => !!s.ends && s.ends >= data.day && s.ends < data.now;
	const mineOnly = $derived((all ?? []).filter((s) => !over(s) && (!who.stores.length || who.stores.includes(s.store))));
	const near = $derived(mineOnly.filter((s) => (!store || s.store === store) && (!aisle || aisleOf(s) === aisle) && (!words.length || words.every((w) => fold(s.name).includes(w)))));
	const rows = $derived(near.filter((s) => !verdict || labelOf(s.truth) === verdict));
	/** The file has the biggest specials only. For a name, look through every price, so we never say "none" about a special that is there. */
	let found = $state.raw<Row[]>([]);
	let unit = $state.raw({ factor: 1, label: '' });
	let looking = $state(false);
	$effect(() => {
		const text = q.trim(), me = shopper(), at = store;
		let old = false;
		if (text.length < 2 || !data.build) { found = []; looking = false; return; }
		looking = true;
		search(text, {}, me, 300).then((a) => {
			if (old) return;
			unit = { factor: a.factor, label: a.unitLabel };
			// On special somewhere is what puts it in the list; the price shown is the best one there is for this shopper.
			// When a word fits nothing, the search gives the nearest things. Here that would call something else "your" special.
			found = a.missing.length ? [] : a.rows.flatMap((r) => { const offers = r.offers.filter((o) => !at || o.store === at); return offers.some((o) => o.special) ? [{ ...r, offers }] : []; });
			looking = false;
		}).catch(() => { if (!old) looking = false; });
		return () => { old = true; };
	});
	const others = $derived(verdict || aisle ? [] : found.filter((r) => !rows.some((s) => s.id === r.id)).slice(0, 30));
	const count = (v: Label) => near.filter((s) => labelOf(s.truth) === v).length;
	const stores = $derived(data.stores.filter((s) => mineOnly.some((x) => x.store === s.id)));
	const aisleNames = $derived([...new Set(mineOnly.map(aisleOf))].sort());
	const each = (s: SpecialRow) => (s.deal ? Math.min(s.price, s.deal.total / s.deal.n) : s.price);
	const UNITS = { ml: 'per litre', g: 'per kg', each: 'per item' } as const;
	const saved = (s: SpecialRow) => (s.savePct > 0 && s.truth.verdict !== 'fake' ? (onlyClaimed(s) ? tr().specials.claims(Math.round(s.savePct)) : tr().specials.off(Math.round(s.savePct))) : '');
	const small = (s: SpecialRow) => [saved(s), s.was && s.was > s.price ? tr().specials.sign(rand(s.was)) : '', s.ends ? tr().specials.ends(shortDay(s.ends, data.today)) : ''].filter(Boolean).join(', ');
</script>

<Head title={tr().specials.title} description={tr().specials.description} path="/specials" og="specials" />
<DataNote loud />
<h1>{tr().specials.h1}</h1>
<p class="mt-2 mb-4 max-w-prose text-muted">{tr().specials.lead}{#if data.young}{' '}{tr().specials.young(dayYear(data.since))}{:else if early}{' '}{tr().specials.early(dayYear(data.since))}{/if}</p>

{#if data.status === 'failed' || failed}<Failed what="specials" again={() => { tries++; if (data.status === 'failed') location.reload(); }} />
{:else if !all}<div aria-hidden="true" class="grid gap-2">{#each { length: 7 } as _, i (i)}<div class="skeleton h-20"></div>{/each}</div>
{:else}
	<div class="relative mb-3">
		<Icon name="search" size={22} class="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2" />
		<input class="field h-13 !pl-11 text-lg font-semibold" type="search" enterkeyhint="search" autocomplete="off" value={q} oninput={(e) => { q = e.currentTarget.value; limit = 50; }} placeholder={tr().specials.find} aria-label={tr().specials.find} />
	</div>
	<div class="mb-3 grid grid-cols-2 gap-2 sm:flex">
		<select class="field sm:w-52" bind:value={store} aria-label={tr().specials.store}><option value="">{tr().specials.allStores}</option>{#each stores as s (s.id)}<option value={s.id}>{s.name}</option>{/each}</select>
		<select class="field sm:w-52" bind:value={aisle} aria-label={tr().specials.aisle}><option value="">{tr().specials.allAisles}</option>{#each aisleNames as a (a)}<option value={a}>{aisleName(a)}</option>{/each}</select>
	</div>
	<div class="-mx-4 md:mx-0"><div class="rail-scroll px-4 md:flex-wrap md:overflow-visible md:px-0" role="group" aria-label={tr().specials.show}>
		<button class="chip" aria-pressed={verdict === ''} onclick={() => (verdict = '')}>{tr().specials.all} <span class="text-sm opacity-75">{near.length}</span></button>
		{#each Object.entries(VERDICTS) as [v, x] (v)}
			{const n = $derived(count(v as Label))}
			{#if n || verdict === v}<button class="chip" aria-pressed={verdict === v} onclick={() => { verdict = verdict === v ? '' : (v as Label); limit = 50; }}><Icon name={x.icon} size={16} />{x.name} <span class="text-sm opacity-75">{n}</span></button>{/if}
		{/each}
	</div></div>
	<p class="mt-2 mb-2 text-muted" role="status">{rows.length ? tr().specials.count(rows.length, others.length > 0) : ''}{rows.length && verdict ? `. ${VERDICTS[verdict].help}` : ''}</p>
	{#if oneBranch([...rows.slice(0, limit).map((s) => s.store), ...others.map((r) => r.offers[0]!.store)])}<p class="mb-2 text-sm text-muted">{tr().fresh.oneBranch}</p>{/if}
	{#if rows.length}
		<ol class="sheet divide-y divide-line">
			{#each rows.slice(0, limit) as s (`${s.id} ${s.store}`)}
				<li class="relative px-4 py-3.5 hover:bg-sunk">
					<div class="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4">
						<div class="min-w-0">
							<a class="block leading-tight font-[650] after:absolute after:inset-0 hover:underline" href="/product?id={s.id}">{s.name}</a>
							<p class="mt-1"><Store id={s.store} /></p>
						</div>
						<div class="text-right">
							<p class="text-[2rem] leading-none"><Price cents={each(s)} /></p>
							{#if s.unitPrice && s.unit}<p class="text-sm text-muted">{rand(s.unitPrice)} {unitName(UNITS[s.unit])}</p>{/if}
							<Needs needs={{ card: s.card, buy: s.deal && s.deal.n > 1 ? s.deal.n : null }} class="block max-w-36 text-sm leading-tight" />
						</div>
					</div>
					<p class="why mt-2 max-w-prose leading-snug"><Verdict label={labelOf(s.truth)} /> {tr().evidence(whyOf(s.truth))}</p>
					{#if small(s)}<p class="mt-1 text-sm text-muted">{small(s)}</p>{/if}
					{#if s.card && !mine.prefs.cards.includes(s.card)}<p class="mt-0.5 text-sm font-semibold">{tr().specials.need(cardName(s.card))}</p>{/if}
				</li>
			{/each}
		</ol>
		{#if rows.length > limit}<button class="btn mt-3 w-full" onclick={() => (limit += 100)}>{tr().specials.more(rows.length - limit)}</button>{/if}
	{:else if looking}<div class="skeleton h-40" aria-hidden="true"></div>
	{:else if !others.length}
		<div class="sheet p-5"><h2>{tr().specials.none}</h2>
			{#if q.trim()}<p class="mt-1 text-muted">{tr().specials.noneText}</p>{/if}
			<div class="mt-3 flex flex-wrap gap-2">
				{#if q.trim()}<a class="btn btn-main" href="/?q={encodeURIComponent(q.trim())}">{tr().specials.search}</a>{/if}
				<button class="btn" onclick={() => { verdict = ''; store = ''; aisle = ''; q = ''; }}>{tr().specials.showAll}</button>
			</div>
		</div>
	{/if}
	{#if others.length}
		<h2 class={rows.length ? 'mt-8' : 'mt-2'}>{rows.length ? tr().specials.alsoOn : tr().specials.on}</h2>
		<p class="mb-2 text-muted">{tr().specials.open}</p>
		<ol class="sheet">{#each others as r (r.id)}<PriceRow row={r} factor={unit.factor} unitLabel={unit.label} day={data.meta?.day ?? ''} />{/each}</ol>
		<a class="btn mt-3 w-full" href="/?q={encodeURIComponent(q.trim())}">{tr().specials.search}</a>
	{/if}
{/if}
