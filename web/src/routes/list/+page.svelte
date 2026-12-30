<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { MediaQuery } from 'svelte/reactivity';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { data, readWant } from '#lib/data.svelte.ts';
	import { listPlan } from '#lib/listplan.svelte.ts';
	import { mine, packList, storageFailed, unpackList, type SavedItem } from '#lib/store.svelte.ts';
	import { brief, say } from '#lib/toast.svelte.ts';
	import { tr } from '#lib/i18n/index.svelte.ts';
	import { oneBranch } from '#lib/branch.ts';
	import DataNote from '#lib/ui/DataNote.svelte';
	import Head from '#lib/ui/Head.svelte';
	import Icon from '#lib/ui/Icon.svelte';
	import InStore from '#lib/ui/InStore.svelte';
	import ListDock from '#lib/ui/ListDock.svelte';
	import ListRow from '#lib/ui/ListRow.svelte';
	import QuickAdd from '#lib/ui/QuickAdd.svelte';
	import ShopPlan from '#lib/ui/ShopPlan.svelte';

	let mounted = $state(false);
	let shared = $state.raw<SavedItem[] | null>(null);
	let head = $state<HTMLHeadingElement>();
	let opened = $state<string | null>(null);
	const plan = listPlan();
	/** A wide screen has room for the list and the stores next to each other. */
	const wide = new MediaQuery('min-width: 768px');
	/** The address says what is on the screen, so the phone's own Back button goes back to the list. */
	const asked = $derived(mounted ? (page.shallow?.url ?? page.url).searchParams.get('view') : null);
	const view = $derived(!mine.items.length ? 'list' : asked === 'shop' ? 'shop' : asked === 'where' && !wide.current ? 'where' : 'list');

	onMount(() => {
		mounted = true;
		readHash();
	});
	function readHash() {
		if (!location.hash.startsWith('#l=')) return;
		const got = unpackList(location.hash.slice(3));
		goto('/list', { replace: true, shallow: true });
		if (got?.length) shared = got;
		else say(tr().list.damaged);
	}
	/** Set on the steps we made ourselves: only then does Back stay on this page. */
	const inside = () => (page.state as { inside?: true }).inside;
	async function show(v: 'where' | 'shop') {
		const at = page.state;
		opened = null;
		// From the comparison to the store is one step, so that Back always means "my list".
		await goto(`/list?view=${v}`, { replace: view !== 'list', shallow: true, state: view === 'list' ? { inside: true } : { ...at } });
		await arrive();
	}
	async function back() {
		if (!inside()) { await goto('/list', { replace: true, shallow: true }); return arrive(); }
		const gone = new Promise((ok) => addEventListener('popstate', ok, { once: true }));
		history.back(); // and the browser goes back to where you were on the list
		await gone;
		await tick();
		head?.focus({ preventScroll: true });
	}
	async function finish() {
		await back();
		mine.finishShop(data.today);
		scrollTo({ top: 0 });
	}
	// Without a list there is nothing to compare. The address must not wait for the first thing you type and then take the page away.
	$effect(() => { if (asked && !mine.items.length) void goto('/list', { replace: true, shallow: true }); });
	async function arrive() {
		await tick();
		scrollTo({ top: 0 });
		head?.focus({ preventScroll: true });
	}
	function shopAt(store: string) {
		mine.setAt(store);
		void show('shop');
	}
	/** What was added last is on top, next to where it was typed. */
	const rows = $derived(mine.items.toReversed());
	/** On a phone the list stands alone, with the prices of the best store and, where that has none, of another. Next to it "Where to shop" says it. */
	const branch = $derived(!wide.current && oneBranch([...(plan.best?.stores ?? []), ...plan.lines.flatMap((l) => { const here = plan.atBest.get(l.key); return plan.best && l.pick && (!here || (opened === l.key && l.pick.cost < here.cost)) ? [l.pick.store] : []; })]));
	const regulars = $derived(mine.regulars.filter((r) => !mine.items.some((i) => i.key === r.item.key)).sort((a, b) => b.times - a.times || b.last.localeCompare(a.last)).slice(0, 10));
	const undone = $derived(mine.before?.day === data.today ? mine.before : null);

	function remove(it: SavedItem) {
		const gone = mine.remove(it.key);
		if (gone) say(tr().list.removed(brief(it.label)), { label: tr().list.undo, run: () => mine.putBack(gone.item, gone.at) });
	}
	function take(how: 'add' | 'replace') {
		const items = shared!, old = $state.snapshot(mine.items) as SavedItem[];
		shared = null;
		if (how === 'replace') return mine.swapList(items, data.today);
		mine.takeList(items, 'add');
		if (old.length) say(tr().meals.added(items.length), { label: tr().list.undo, run: () => mine.takeList(old, 'replace') });
	}
	async function basics() {
		for (const t of ['cooking oil', 'sugar', 'maize meal', 'eggs', 'brown bread', 'full cream milk 2l']) { const w = await readWant(t).catch(() => null); if (w) mine.add(w); }
	}
	const link = () => `${location.origin}/list#l=${packList($state.snapshot(mine.items) as SavedItem[])}`;
	const asText = () => rows.map((i) => `${i.count > 1 ? `${i.count} x ` : ''}${i.label}`).join('\n');
	async function share() {
		const url = link();
		if (navigator.share) {
			try { await navigator.share({ title: tr().list.shareTitle, text: asText(), url }); return; } catch (e) { if ((e as Error).name === 'AbortError') return; }
		}
		try { await navigator.clipboard.writeText(url); say(tr().list.copied); } catch { say(tr().list.notCopied); }
	}
	function whatsapp() {
		open(`https://wa.me/?text=${encodeURIComponent(`${tr().list.shareText(asText())}\n\n${link()}`)}`, '_blank', 'noopener');
	}
</script>

<svelte:window onhashchange={readHash} />
<Head title={tr().list.title} description={tr().list.description} path="/list" og="list" />
<DataNote loud offline={view === 'shop' ? 'not' : 'too'} />

{#if shared}
	<section class="mb-6 rounded bg-label p-4 text-label-ink" aria-labelledby="got">
		<h2 id="got">{tr().list.shared}</h2>
		<p class="mt-1">{shared.slice(0, 8).map((i) => (i.count > 1 ? `${i.count} x ${i.label}` : i.label)).join(', ')}{shared.length > 8 ? tr().list.andMore(shared.length - 8) : ''}.</p>
		<div class="mt-3 flex flex-wrap gap-2">
			<button class="btn btn-main !border-label-ink !bg-label-ink !text-label" onclick={() => take('add')}>{mine.items.length ? tr().list.addToMine : tr().list.use}</button>
			{#if mine.items.length}<button class="btn !bg-transparent !text-label-ink !border-label-ink" onclick={() => take('replace')}>{tr().list.replace}</button>{/if}
			<button class="btn btn-quiet !text-label-ink" onclick={() => (shared = null)}>{tr().list.no}</button>
		</div>
	</section>
{/if}

{#if view !== 'list'}<button class="-mt-3 -ml-1 inline-flex min-h-11 items-center gap-1 pr-3 font-semibold underline underline-offset-3" onclick={back}><Icon name="back" size={18} />{tr().list.h1}</button>{/if}
<div class="mb-3 flex min-h-11 items-center justify-between gap-3">
	<h1 bind:this={head} tabindex="-1" class="outline-none">{view === 'list' ? tr().list.h1 : tr().list.views[view]}</h1>
	{#if mounted && view === 'list' && mine.items.length}<button class="btn" onclick={share}><Icon name="share" size={20} />{tr().list.share}</button>{/if}
</div>
{#if storageFailed()}<p class="mb-4 rounded bg-bad-bg px-4 py-2 font-semibold text-bad" role="alert">{tr().list.notSaved}</p>{/if}

{#if !mounted}
	<div class="skeleton h-64" aria-hidden="true"></div>
{:else if view === 'list'}
	<div class={['grid grid-cols-1 items-start gap-6', { 'md:grid-cols-2': mine.items.length }]}>
		<div class="max-w-2xl min-w-0">
			{#if undone}
				<div class="mb-3 flex items-center gap-1 rounded bg-info-bg pl-4 text-info">
					<p class="min-w-0 flex-1 py-2 leading-snug font-semibold" role="status">{tr().list.was[undone.what](undone.gone)}</p>
					<button class="min-h-11 px-3 font-bold whitespace-nowrap underline underline-offset-3" onclick={() => mine.takeBack()}>{tr().list.undo}</button>
					<button class="grid size-11 place-items-center" aria-label={tr().nav.close} onclick={() => mine.forgetBefore()}><Icon name="cross" size={18} /></button>
				</div>
			{/if}
			<div class="mb-3"><QuickAdd /></div>
			{#if mine.items.length}
				<ul class="sheet mb-3 divide-y divide-line"><!-- By place: "any brand" changes the key of a line, and it must stay open and keep the focus. -->
					{#each rows as it, i (rows.length - i)}<ListRow item={it} {plan} open={opened === it.key} onopen={(k) => (opened = k)} onremove={() => remove(it)} />{/each}</ul>
				{#if branch}<p class="mb-3 text-sm text-muted">{tr().fresh.oneBranch}</p>{/if}
				{#if !wide.current}<ListDock {plan} oncompare={() => show('where')} onshop={shopAt} />{/if}
				<div class="mt-3 flex flex-wrap gap-2">
					<button class="btn" onclick={whatsapp}>{tr().list.whatsapp}</button>
					<button class="btn btn-quiet" onclick={() => mine.swapList([], data.today)}>{tr().list.clear}</button>
				</div>
			{:else}
				<div class="sheet p-5">
					<h2>{tr().list.how}</h2>
					<p class="mt-1 text-muted">{tr().list.howText}</p>
					<div class="mt-3 flex flex-wrap gap-2">
						<button class="btn" onclick={basics}>{tr().list.basics}</button>
						<a class="btn btn-quiet" href="/settings#backup">{tr().list.bring}</a>
					</div>
				</div>
			{/if}
			{#if regulars.length}
				<section class="mt-8" aria-labelledby="again"><h2 id="again" class="mb-2">{tr().list.again}</h2>
					<div class="flex flex-wrap gap-2">{#each regulars as r (r.item.key)}<button class="chip max-w-full" onclick={() => mine.add(r.item)}><Icon name="plus" size={18} /><span class="truncate">{r.label}</span></button>{/each}</div>
				</section>
			{/if}
		</div>
		{#if wide.current && mine.items.length}<ShopPlan {plan} onshop={shopAt} />{/if}
	</div>
{:else if view === 'where'}
	<ShopPlan {plan} onshop={shopAt} />
{:else}
	<div class="max-w-2xl"><InStore {plan} ondone={finish} /><div class="mt-4"><DataNote loud offline="only" /></div></div>
{/if}
<p class="sr-only" role="status">{mounted ? tr().list.count(mine.items.length) : ''}</p>
