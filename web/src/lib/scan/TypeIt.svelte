<script lang="ts" module>
	export interface Start { kind?: string; price?: string; size?: string }
</script>

<script lang="ts">
	import { untrack } from 'svelte';
	import { rand, shortDay, sizeText } from '@tt/shared/format';
	import { judgeKind } from '@tt/shared/shelf/judge';
	import { readPackSize, readShelfPrice } from '@tt/shared/shelf/read';
	import type { Unit } from '@tt/shared/types';
	import { data, shopper, suggest } from '../data.svelte.ts';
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
				return { type: w.type, attrs: w.attrs, text: tail && w.text.endsWith(tail) ? w.text.slice(0, -tail.length) : w.text };
			});
			const w = wants[0];
			if (w?.qty && w.unit && !size) size = sizeText(w.qty, w.unit) + (w.unit === 'each' ? '' : '');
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
		if (shelf?.size && !size.trim()) { size = shelf.size; price = count > 1 ? `${count} for ${rand(shelf.total)}` : rand(shelf.total); }
	}
	const NAMES: Record<Unit, string> = { g: 'by weight. Type grams or kilograms, like 500 g or 2 kg', ml: 'by volume. Type millilitres or litres, like 750 ml or 2 l', each: 'by number. Type how many are in the pack, like 18' };
	const pack = $derived(readPackSize(size || shelf?.size || '', known?.unit ?? null));
	const mismatch = $derived(pack.ok && known?.unit && pack.unit !== known.unit ? known.unit : null);
	const sizeHelp = $derived(mismatch ? `We compare this ${NAMES[mismatch]}.` : !pack.ok && pack.why === 'unit' ? 'Add g, kg, ml or l.' : !pack.ok && pack.why === 'unclear' ? 'Type it like 2 kg, 750 ml or 6 x 330 ml.' : '');
	const answer = $derived(kind && known && !known.mixed && shelf && pack.ok && !mismatch ? judgeKind({ each: shelf.total / count, qty: pack.qty, unit: pack.unit, offers: known.offers, type: kind.type, today: data.today }) : null);
	const per = (c: number) => (answer ? `${rand(c * answer.show.factor)} ${answer.show.label}` : '');
	/** What the same amount costs at another price per unit. */
	const same = (u: number) => (pack.ok ? rand((u * pack.qty) / (pack.unit === 'each' ? 1 : 1000)) : '');
	const amount = $derived(pack.ok ? packSize(sizeText(pack.qty, pack.unit, pack.packs), pack.unit) : '');
</script>

<form onsubmit={(e) => { e.preventDefault(); movedSize(); (document.activeElement as HTMLElement | null)?.blur(); }} class="sheet grid gap-4 p-4">
	<div>
		<label class="font-bold" for="what">What is it?</label>
		<input id="what" class="field mt-1 !text-lg" bind:value={what} placeholder="white sugar" autocomplete="off" autocapitalize="none" enterkeyhint="next" />
		{#if options.length > 1}
			<div class="mt-2 flex flex-wrap gap-2" role="group" aria-label="Kind of product">{#each options as o, i (o.type)}<button type="button" class="chip" aria-pressed={i === chosen} onclick={() => (chosen = i)}>{o.text}</button>{/each}</div>
		{:else if kind}<p class="mt-1 text-[0.9375rem] text-muted">Compared with: {kind.text}, any brand</p>
		{:else if what.trim().length > 1 && looked === what.trim()}<p class="mt-1 font-semibold text-warn">We don’t know that. Use a plain word, like “rice” or “dish soap”.</p>{/if}
	</div>
	<div class="grid grid-cols-2 gap-3">
		<div>
			<label class="font-bold" for="price">Price</label>
			<input id="price" class="field mt-1 !text-lg" bind:value={price} onblur={movedSize} placeholder="54.99" autocomplete="off" aria-describedby="price-help" />
		</div>
		<div>
			<label class="font-bold" for="size">Size of one pack</label>
			<input id="size" class="field mt-1 !text-lg" bind:value={size} placeholder={known?.unit === 'each' ? '18' : known?.unit === 'ml' ? '2 l' : '2 kg'} autocomplete="off" autocapitalize="none" aria-describedby="size-help" />
		</div>
		<p id="price-help" class="col-span-2 -mt-2 text-[0.9375rem] text-muted">{#if price.trim() && !shelf}<span class="font-semibold text-warn">Type a price like 54.99, or 2 for R90.</span>{:else}For a multi-buy, type “2 for R90”.{/if}</p>
		{#if sizeHelp}<p id="size-help" class="col-span-2 -mt-2 font-semibold text-warn">{sizeHelp}</p>{/if}
	</div>
	<button class="sr-only">Check the price</button>
</form>

{#if known?.mixed && kind}
	<p class="sheet mt-4 p-4">“{kind.text}” holds very different things, so comparing them by price would mislead. <a class="link font-semibold" href="/?q={encodeURIComponent(what)}">See the prices</a> instead.</p>
{:else if answer && kind}
	<div class="mt-4"><Answer level={answer.level} why={answer.why} /></div>
	<dl class="sheet mt-3 divide-y divide-line">
		<div class="line"><dt>This shelf</dt><dd><b class="fig text-2xl">{per(answer.unitPrice)}</b><span>{count > 1 ? `${rand(shelf!.total)} for ${count}, ` : ''}{rand(shelf!.total / count)} {forSize(amount)}</span></dd></div>
		{#if answer.best}<div class="line"><dt>Lowest today<a class="link block font-semibold" href="/product?id={answer.best.id}">{answer.best.name}</a><span>{answer.best.store}{answer.best.seen ? `, seen ${shortDay(answer.best.seen, data.today)}` : ''}</span></dt><dd><b class="fig text-2xl text-good">{per(answer.best.unitPrice)}</b><span>{same(answer.best.unitPrice)} {forSize(amount)}</span></dd></div>{/if}
		{#if answer.middle}<div class="line"><dt>Middle price<span>Half of the {answer.count} prices we know are lower, half are higher{answer.anySize ? '. Packs of all sizes, because few have this one' : ''}</span></dt><dd><b class="fig text-2xl">{per(answer.middle)}</b><span>{same(answer.middle)} {forSize(amount)}</span></dd></div>{/if}
	</dl>
	{#if data.young && answer.middle}<p class="mt-2 text-[0.9375rem] text-muted">The middle price is today’s, without cards and multi-buys. We have not watched prices long enough to say what is usual over time.</p>{/if}
	<div class="mt-4 flex flex-wrap gap-2">
		<a class="btn" href="/?q={encodeURIComponent(kind.text)}">See all prices</a>
		<button class="btn" onclick={() => oncompare({ kind: what, price, size })}>Compare with the pack next to it</button>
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
