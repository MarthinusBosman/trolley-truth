<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { rand } from '#lib/i18n/format.ts';
	import { data, listLines, shopper } from '#lib/data.svelte.ts';
	import type { ListLine } from '#lib/model.ts';
	import { mine, packList, storageFailed, unpackList, type SavedItem } from '#lib/store.svelte.ts';
	import { say } from '#lib/toast.svelte.ts';
	import { tr } from '#lib/i18n/index.svelte.ts';
	import Rich from '#lib/i18n/Rich.svelte';
	import DataNote from '#lib/ui/DataNote.svelte';
	import Head from '#lib/ui/Head.svelte';
	import Icon from '#lib/ui/Icon.svelte';
	import InStore from '#lib/ui/InStore.svelte';
	import Needs from '#lib/ui/Needs.svelte';
	import QuickAdd from '#lib/ui/QuickAdd.svelte';
	import Stepper from '#lib/ui/Stepper.svelte';
	import Store from '#lib/ui/Store.svelte';
	import WhereToShop from '#lib/ui/WhereToShop.svelte';

	type View = 'list' | 'where' | 'shop';
	const VIEWS: View[] = ['list', 'where', 'shop'];
	let mounted = $state(false);
	let view = $state<View>('list');
	let store = $state<string | null>(null);
	let lines = $state.raw<ListLine[]>([]);
	let shared = $state.raw<SavedItem[] | null>(null);

	onMount(() => {
		mounted = true;
		const v = new URL(location.href).searchParams.get('view');
		if (v === 'where' || v === 'shop') view = v;
		// A tab closed mid-shop comes back in the same store.
		try { store = sessionStorage.getItem('tt.at'); } catch { /* not allowed: choose the store again */ }
		readHash();
	});
	function readHash() {
		if (!location.hash.startsWith('#l=')) return;
		const got = unpackList(location.hash.slice(3));
		goto('/list', { replace: true, shallow: true });
		if (got?.length) shared = got;
		else say(tr().list.damaged);
	}
	function show(v: View) {
		view = v;
		goto(v === 'list' ? '/list' : `/list?view=${v}`, { replace: true, shallow: true });
		scrollTo({ top: 0 });
	}
	$effect(() => { if (store) try { sessionStorage.setItem('tt.at', store); } catch { /* full or not allowed: it is only remembered while this page is open */ } });
	$effect(() => {
		const items = $state.snapshot(mine.items), who = shopper();
		if (!data.build) return;
		listLines(items, who).then((l) => { lines = l; mine.rename(l.filter((x) => x.known)); }).catch(() => {});
	});
	const lineOf = (key: string) => lines.find((l) => l.key === key);
	const total = $derived(lines.reduce((s, l) => s + (l.pick?.cost ?? 0), 0));
	const regulars = $derived(mine.regulars.filter((r) => !mine.items.some((i) => i.key === r.item.key)).sort((a, b) => b.times - a.times || b.last.localeCompare(a.last)).slice(0, 10));

	function remove(it: SavedItem) {
		const gone = mine.remove(it.key);
		if (gone) say(tr().list.removed(it.label), { label: tr().list.undo, run: () => mine.putBack(gone.item, gone.at) });
	}
	function anyBrand(it: SavedItem, l: ListLine | undefined) {
		if (it.productId !== undefined && l?.any) mine.replace(it.key, { want: l.any, count: it.count, label: l.any.text });
		else if (l?.pick) mine.replace(it.key, { productId: l.pick.productId, count: it.count, label: l.pick.name });
	}
	const link = () => `${location.origin}/list#l=${packList($state.snapshot(mine.items) as SavedItem[])}`;
	const asText = () => mine.items.map((i) => `${i.count > 1 ? `${i.count} x ` : ''}${i.label}`).join('\n');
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
<DataNote loud />

{#if shared}
	<section class="mb-6 rounded bg-label p-4 text-label-ink" aria-labelledby="got">
		<h2 id="got">{tr().list.shared}</h2>
		<p class="mt-1">{shared.slice(0, 8).map((i) => (i.count > 1 ? `${i.count} x ${i.label}` : i.label)).join(', ')}{shared.length > 8 ? tr().list.andMore(shared.length - 8) : ''}.</p>
		<div class="mt-3 flex flex-wrap gap-2">
			<button class="btn btn-main !border-label-ink !bg-label-ink !text-label" onclick={() => { mine.takeList(shared!, 'add'); shared = null; }}>{mine.items.length ? tr().list.addToMine : tr().list.use}</button>
			{#if mine.items.length}<button class="btn !bg-transparent !text-label-ink !border-label-ink" onclick={() => { mine.takeList(shared!, 'replace'); shared = null; }}>{tr().list.replace}</button>{/if}
			<button class="btn btn-quiet !text-label-ink" onclick={() => (shared = null)}>{tr().list.no}</button>
		</div>
	</section>
{/if}

<h1 class="mb-3">{tr().list.h1}</h1>
{#if storageFailed()}<p class="mb-4 rounded bg-bad-bg px-4 py-2 font-semibold text-bad" role="alert">{tr().list.notSaved}</p>{/if}
{#if mounted && mine.items.length}
	<div class="views" role="group" aria-label={tr().list.view}>
		{#each VIEWS as v (v)}<button aria-pressed={view === v} onclick={() => show(v)}>{tr().list.views[v]}</button>{/each}
	</div>
{/if}

{#if !mounted}
	<div class="skeleton h-64" aria-hidden="true"></div>
{:else if view === 'list' || !mine.items.length}
	<div class="mb-4 max-w-2xl"><QuickAdd /></div>
	{#if mine.items.length}
		<div class="slip max-w-2xl pb-6">
			<ul class="divide-y divide-line">
				{#each mine.items as it (it.key)}
					{const l = $derived(lineOf(it.key))}
					<li class="item">
						<div class="min-w-0 pr-3">
							{#if it.productId !== undefined}<a class="leading-tight font-bold hover:underline" href="/product?id={it.productId}">{it.label}</a>
							{:else if it.want?.type}<a class="leading-tight font-bold hover:underline" href="/?q={encodeURIComponent(it.label.replace(',', ''))}">{it.label}</a>
							{:else}<span class="leading-tight font-bold">{it.label}</span>{/if}
							<p class="text-[0.9375rem] leading-snug">
								{#if l?.pick}
									<Rich text={tr().list.from} values={{ price: rand(l.pick.cost) }} stores={{ store: l.pick.store }} />
									{#if it.productId === undefined}<span class="block text-muted">{l.pick.packs > it.count ? `${l.pick.packs} x ` : ''}{l.pick.name}{l.detail ? ` (${l.detail})` : ''}{l.vat0 ? `, ${tr().list.noVat}` : ''}</span>
									{:else if l.vat0}<span class="text-muted">· {tr().list.noVat}</span>{/if}
									<Needs needs={l.pick.needs} class="block" />
								{:else if it.want?.type === ''}<span class="text-muted">{tr().list.aNote}</span>
								{:else if l}<span class="text-bad">{tr().list.nowhere}</span>{/if}
							</p>
						</div>
						<div class="flex items-center gap-1">
							{#if l && (l.any || (it.want?.type && l.pick))}
								<label class="mr-auto inline-flex min-h-11 items-center gap-2 text-[0.9375rem] font-semibold">
									<input type="checkbox" class="size-5 accent-[var(--ink)]" checked={it.productId === undefined} onchange={() => anyBrand(it, l)} />{tr().list.anyBrand}
								</label>
							{:else}<span class="mr-auto"></span>{/if}

							<Stepper value={it.count} name={it.label} onchange={(n) => mine.setCount(it.key, n)} />
							<button class="grid size-11 place-items-center text-muted hover:text-bad" aria-label={tr().list.remove(it.label)} onclick={() => remove(it)}><Icon name="bin" size={20} /></button>
						</div>
					</li>
				{/each}
			</ul>
			{#if total}
				<div class="mx-4 flex items-end border-t-2 border-dashed border-edge pt-3 text-lg font-bold">
					<span>{tr().list.total}</span><span class="leader" aria-hidden="true"></span><span class="fig text-3xl leading-none">{rand(total)}</span>
				</div>
			{/if}
		</div>
		<div class="mt-4 grid max-w-2xl gap-2 sm:flex sm:flex-wrap">
			<button class="btn btn-label" onclick={() => show('where')}><Icon name="shop" size={20} />{tr().list.which}</button>
			<button class="btn" onclick={whatsapp}>{tr().list.whatsapp}</button>
			<button class="btn" onclick={share}><Icon name="share" size={20} />{tr().list.share}</button>
		</div>
	{:else}
		<div class="sheet max-w-2xl p-5">
			<h2>{tr().list.how}</h2>
			<p class="mt-1 text-muted">{tr().list.howText}</p>
			<div class="mt-3 flex flex-wrap gap-2">
				<button class="btn" onclick={async () => { const { readWant } = await import('#lib/data.svelte.ts'); for (const t of ['full cream milk 2l', 'brown bread', 'eggs', 'maize meal', 'sugar', 'cooking oil']) { const w = await readWant(t); if (w) mine.add(w); } }}>{tr().list.basics}</button>
				<a class="btn btn-quiet" href="/settings#backup">{tr().list.bring}</a>
			</div>
		</div>
	{/if}
	{#if regulars.length}
		<section class="mt-8 max-w-2xl" aria-labelledby="again"><h2 id="again" class="mb-2">{tr().list.again}</h2>
			<div class="flex flex-wrap gap-2">{#each regulars as r (r.item.key)}<button class="chip" onclick={() => mine.add(r.item)}><Icon name="plus" size={18} />{r.label}</button>{/each}</div>
		</section>
	{/if}
{:else if view === 'where'}
	{#if data.status === 'failed'}<p class="sheet p-5">{tr().list.needPrices}</p>{:else}<WhereToShop onshop={(s) => { store = s; show('shop'); }} />{/if}
{:else}
	<div class="max-w-2xl"><InStore bind:store ondone={() => show('list')} /></div>
{/if}
<p class="sr-only" role="status">{mounted ? tr().list.count(mine.items.length) : ''}</p>

<style>
	.views {
		display: grid;
		grid-template-columns: 1fr 1.4fr 1.2fr;
		max-width: 42rem;
		margin-bottom: 1.25rem;
		border: 1.5px solid var(--ink);
		border-radius: 4px;
		overflow: clip;
		background: var(--paper);
	}
	.views button {
		min-height: 2.75rem;
		padding: 0 0.25rem;
		font-weight: 700;
		font-stretch: 90%;
		line-height: 1.1;
		border-left: 1.5px solid var(--ink);
	}
	.views button:first-child {
		border-left: 0;
	}
	.views button[aria-pressed='true'] {
		background: var(--ink);
		color: var(--paper);
	}
	.views button:focus-visible {
		outline-offset: -4px;
	}
	.item {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		gap: 0.5rem;
		padding: 0.75rem 0.25rem 0.5rem 1rem;
	}
	@media (max-width: 640px) {
		.item {
			grid-template-columns: minmax(0, 1fr);
			gap: 0.125rem;
		}
	}
</style>
