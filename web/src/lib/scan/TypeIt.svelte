<script lang="ts" module>
	export interface Start { kind?: string; price?: string; size?: string }
</script>

<script lang="ts">
	import { untrack } from 'svelte';
	import { judgeKind } from '@tt/shared/shelf/judge';
	import { readPackSize, readShelfPrice } from '@tt/shared/shelf/read';
	import { inGrams } from '@tt/shared/taxonomy/compare';
	import { usualKind } from '@tt/shared/trend';
	import type { UsualFile } from '@tt/shared/types';
	import { data, shopper, suggest, usualPrices } from '../data.svelte.ts';
	import { dayYear, rand, shortDay, sizeText } from '../i18n/format.ts';
	import { tr } from '../i18n/index.svelte.ts';
	import Rich from '../i18n/Rich.svelte';
	import { oneBranch } from '../branch.ts';
	import type { Suggestion } from '../model.ts';
	import { forSize, packSize } from '../words.ts';
	import Answer from './Answer.svelte';
	import { kindPrices, type Kind, type KindPrices } from './kind.ts';
	/** No barcode, no camera: what is it, what does it cost, how much is in it. The answer appears while you type. */
	let { start = {}, oncompare }: { start?: Start; oncompare: (s: Start) => void } = $props();
	let what = $state(untrack(() => start.kind ?? ''));
	let price = $state(untrack(() => start.price ?? ''));
	let size = $state(untrack(() => start.size ?? ''));
	let options = $state.raw<Kind[]>([]);
	let chosen = $state(0);
	let known = $state.raw<KindPrices | null>(null);
	let looked = $state('');

	const kind = $derived(options[chosen] ?? null);
	let last = 0;
	$effect(() => {
		const q = what.trim(), who = shopper(), n = ++last;
		if (!data.build || q.length < 2) { options = []; known = null; return; }
		suggest(q, who, 3).then((s) => {
			if (n !== last) return;
			const wants = s.filter((x): x is Suggestion & { kind: 'want' } => x.kind === 'want').map((x) => x.want);
			options = wants.map((w) => {
				// "sugar 2 kg" says the size too; it goes in its own box.
				const tail = w.qty && w.unit ? `, ${packSize(sizeText(w.qty, w.unit), w.unit)}` : '';
				return { type: w.type, attrs: w.attrs, find: q, text: tail && w.text.endsWith(tail) ? w.text.slice(0, -tail.length) : w.text };
			});
			const w = wants[0];
			if (w?.qty && w.unit && !size) size = sizeText(w.qty, w.unit);
			chosen = 0;
			looked = q;
		}).catch(() => {});
	});
	const shelf = $derived(price.trim() ? readShelfPrice(price) : null);
	const count = $derived(shelf?.count ?? 1);
	$effect(() => {
		const k = kind, n = count;
		void data.build;
		void shopper();
		if (!k) { known = null; return; }
		kindPrices(k, n).then((p) => { if (kind === k && count === n) known = p; }).catch(() => {});
	});
	/** "R54.99 for 2 kg" in the price box fills the size box. */
	function movedSize() {
		if (shelf?.size && !size.trim()) { size = shelf.size; price = count > 1 ? tr().scan.manyFor(count, rand(shelf.total)) : rand(shelf.total); }
	}
	const pack = $derived.by(() => { const p = readPackSize(size || shelf?.size || '', known?.unit ?? null); return p.ok && known?.unit === 'g' ? { ...p, unit: inGrams(kind?.type, p.unit) } : p; });
	const mismatch = $derived(pack.ok && known?.unit && pack.unit !== known.unit ? known.unit : null);
	const sizeHelp = $derived(mismatch ? tr().scan.measured[mismatch] : !pack.ok && pack.why === 'unit' ? tr().scan.addUnit : !pack.ok && pack.why === 'unclear' ? tr().scan.likeThis : '');
	const answer = $derived(kind && known && !known.mixed && shelf && pack.ok && !mismatch ? judgeKind({ each: shelf.total / count, qty: pack.qty, unit: pack.unit, offers: known.offers, type: kind.type, today: data.today }, tr().scan.judge) : null);
	/** What this kind normally costs; there is no such file until prices have been watched for 21 days. */
	let usuals = $state.raw<UsualFile | null>(null);
	$effect(() => { void data.build; usualPrices().then((u) => (usuals = u), () => {}); });
	const usual = $derived(kind && answer && pack.ok ? usualKind(usuals, { type: kind.type, attrs: kind.attrs, qty: pack.qty, unit: pack.unit }) : null);
	const per = (c: number) => (answer ? `${rand(c * answer.show.factor)} ${answer.show.label}` : '');
	/** What the same amount costs at another price per unit. */
	const same = (u: number) => (pack.ok ? rand((u * pack.qty) / (pack.unit === 'each' ? 1 : 1000)) : '');
	/** `best.store` is a name, for the sentence. */
	const branch = $derived(data.stores.some((s) => s.name === answer?.best?.store && oneBranch([s.id])));
	const amount = $derived(pack.ok ? packSize(sizeText(pack.qty, pack.unit, pack.packs), pack.unit) : '');
</script>

<form onsubmit={(e) => { e.preventDefault(); movedSize(); (document.activeElement as HTMLElement | null)?.blur(); }} class="sheet grid gap-4 p-4">
	<div>
		<label class="font-bold" for="what">{tr().scan.whatIsIt}</label>
		<input id="what" class="field mt-1 !text-lg" bind:value={what} placeholder={tr().scan.whatHint} autocomplete="off" autocapitalize="none" enterkeyhint="next" />
		{#if options.length > 1}
			<div class="mt-2 flex flex-wrap gap-2" role="group" aria-label={tr().scan.kind}>{#each options as o, i (o.type)}<button type="button" class="chip" aria-pressed={i === chosen} onclick={() => (chosen = i)}>{o.text}</button>{/each}</div>
		{:else if kind}<p class="mt-1 text-[0.9375rem] text-muted">{tr().scan.comparedWith(kind.text)}</p>
		{:else if what.trim().length > 1 && looked === what.trim()}<p class="mt-1 font-semibold text-warn">{tr().scan.dontKnow}</p>{/if}
	</div>
	<div class="grid grid-cols-2 gap-3">
		<div>
			<label class="font-bold" for="price">{tr().scan.priceOnly}</label>
			<input id="price" class="field mt-1 !text-lg" bind:value={price} onblur={movedSize} placeholder={tr().scan.priceOnlyHint} autocomplete="off" aria-describedby="price-help" />
		</div>
		<div>
			<label class="font-bold" for="size">{tr().scan.size}</label>
			<input id="size" class="field mt-1 !text-lg" bind:value={size} placeholder={known?.unit === 'each' ? '18' : known?.unit === 'ml' ? '2 l' : '2 kg'} autocomplete="off" autocapitalize="none" aria-describedby="size-help" />
		</div>
		<p id="price-help" class="col-span-2 -mt-2 text-[0.9375rem] text-muted">{#if price.trim() && !shelf}<span class="font-semibold text-warn">{tr().scan.badPrice}</span>{:else}{tr().scan.multi}{/if}</p>
		{#if sizeHelp}<p id="size-help" class="col-span-2 -mt-2 font-semibold text-warn">{sizeHelp}</p>{/if}
	</div>
	<button class="sr-only">{tr().scan.check}</button>
</form>

{#if known?.mixed && kind}
	<p class="sheet mt-4 p-4"><Rich text={tr().scan.mixed} values={{ what: kind.text }} /> <a class="link font-semibold" href="/?q={encodeURIComponent(what)}">{tr().scan.mixedSee}</a></p>
{:else if answer && kind}
	<div class="mt-4"><Answer level={answer.level} why={answer.why} /></div>
	<dl class="sheet mt-3 divide-y divide-line">
		<div class="line"><dt>{tr().scan.thisShelf}</dt><dd><b class="fig text-2xl">{per(answer.unitPrice)}</b><span>{count > 1 ? `${tr().home.forCount(rand(shelf!.total), count)}, ` : ''}{rand(shelf!.total / count)} {forSize(amount)}</span></dd></div>
		{#if answer.best}<div class="line"><dt>{tr().scan.lowest}<a class="link block font-semibold" href="/product?id={answer.best.id}">{answer.best.name}</a><span>{answer.best.store}{answer.best.seen ? `, ${tr().row.seen(shortDay(answer.best.seen, data.today))}` : ''}</span></dt><dd><b class="fig text-2xl text-good">{per(answer.best.unitPrice)}</b><span>{same(answer.best.unitPrice)} {forSize(amount)}</span></dd></div>{/if}
		{#if answer.middle}<div class="line"><dt>{tr().scan.middle}<span>{tr().scan.half(answer.count, answer.anySize)}</span></dt><dd><b class="fig text-2xl">{per(answer.middle)}</b><span>{same(answer.middle)} {forSize(amount)}</span></dd></div>{/if}
		{#if usual}<div class="line"><dt>{tr().scan.usual}<span>{tr().scan.usualOf(usual.count, dayYear(usual.from))}</span></dt><dd><b class="fig text-2xl">{per(usual.usual)}</b><span>{same(usual.usual)} {forSize(amount)}</span></dd></div>{/if}
	</dl>
	{#if branch}<p class="mt-2 text-sm text-muted">{tr().fresh.oneBranch}</p>{/if}
	{#if data.young && answer.middle && !usual}<p class="mt-2 text-[0.9375rem] text-muted">{tr().scan.young}</p>{/if}
	<div class="mt-4 flex flex-wrap gap-2">
		<a class="btn" href="/?q={encodeURIComponent(kind.find ?? kind.text)}">{tr().scan.seeAll}</a>
		<button class="btn" onclick={() => oncompare({ kind: what, price, size })}>{tr().scan.nextTo}</button>
	</div>
{/if}

<style>
	.line {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		padding: 0.75rem 1rem;
		line-height: 1.3;
	}
	dt {
		font-weight: 650;
	}
	dd {
		flex: none;
		text-align: right;
	}
	.line span {
		display: block;
		font-size: 0.9375rem;
		font-weight: 450;
		color: var(--muted);
	}
</style>
