<script lang="ts">
	import { untrack } from 'svelte';
	import { rand } from '@tt/shared/format';
	import { comparePacks, type Pack } from '@tt/shared/shelf/judge';
	import { readPackSize, readShelfPrice } from '@tt/shared/shelf/read';
	import Icon from '../ui/Icon.svelte';
	import type { Start } from './TypeIt.svelte';
	/** Two or three packs next to each other. Needs no prices from us, so it always works. */
	let { start, oncheck }: { start?: Start; oncheck: (s: Start) => void } = $props();
	const empty = () => ({ price: '', size: '' });
	let packs = $state(untrack(() => [{ price: start?.price ?? '', size: start?.size ?? '' }, empty()]));

	const read = $derived(packs.map((p) => {
		const shelf = p.price.trim() ? readShelfPrice(p.price) : null, text = p.size.trim() || shelf?.size || '';
		// A bare number is a count: 9 rolls against 18 rolls.
		const size = readPackSize(text, /^\d+$/.test(text) ? 'each' : null);
		return { shelf, size, badPrice: !!p.price.trim() && !shelf, badSize: !!text && !size.ok, pack: shelf && size.ok ? ({ total: shelf.total, count: shelf.count, qty: size.qty, unit: size.unit } satisfies Pack) : null };
	}));
	const filled = $derived(read.flatMap((r, i) => (r.pack ? [{ i, pack: r.pack }] : [])));
	const answer = $derived(filled.length > 1 ? comparePacks(filled.map((f) => f.pack), (i) => `Pack ${filled[i]!.i + 1}`) : null);
	const won = $derived(answer?.ok && answer.winner !== null ? filled[answer.winner]!.i : null);
	const rowOf = (i: number) => { const at = filled.findIndex((f) => f.i === i); return answer?.ok && at >= 0 ? answer.rows[at]! : null; };
	/** "R54.99 for 2 kg" in the price box fills the size box. */
	function tidy(i: number) {
		const p = packs[i]!, s = read[i]!.shelf;
		if (s?.size && !p.size.trim()) { p.size = s.size; p.price = s.count > 1 ? `${s.count} for ${rand(s.total)}` : rand(s.total); }
	}
</script>

{#if answer}
	{#if !answer.ok}
		<p class="mb-3 rounded bg-warn-bg px-4 py-3 font-semibold text-warn" role="status">These are not measured the same way (weight, volume or number), so they can’t be compared.</p>
	{:else}
		<div class="mb-3 rounded px-4 py-4 {won !== null ? 'bg-good-bg text-good' : 'bg-info-bg text-info'}" role="status">
			<p class="flex items-center gap-2.5 text-[2rem] leading-none font-extrabold [font-stretch:78%]"><Icon name={won !== null ? 'tick' : 'wave'} size={34} />{won !== null ? `Take pack ${won + 1}` : 'No clear winner'}</p>
			<p class="mt-2 text-lg leading-snug text-ink">{answer.why}</p>
		</div>
	{/if}
{:else}<p class="mb-3 text-muted">Type the price and the size of each pack. For a multi-buy, type “2 for R90”.</p>{/if}

<form class="grid gap-3 md:grid-cols-3" onsubmit={(e) => e.preventDefault()}>
	{#each packs as p, i (i)}
		{const r = $derived(rowOf(i))}
		<fieldset class={['sheet min-w-0 border-2 p-4', won === i ? 'border-good' : 'border-transparent']}>
			<legend class="sr-only">Pack {i + 1}</legend>
			<div class="flex min-h-11 items-center justify-between gap-2">
				<p class="text-lg font-bold" aria-hidden="true">Pack {i + 1}</p>
				{#if packs.length > 2}<button type="button" class="-mr-2 grid size-11 place-items-center" aria-label="Remove pack {i + 1}" onclick={() => (packs = packs.filter((_, k) => k !== i))}><Icon name="cross" size={20} /></button>{/if}
			</div>
			<div class="grid grid-cols-2 gap-3">
				<label class="font-semibold">Price<input class="field mt-1 !text-lg" bind:value={p.price} onblur={() => tidy(i)} placeholder={i ? '2 for R90' : '54.99'} autocomplete="off" aria-invalid={read[i]?.badPrice} /></label>
				<label class="font-semibold">Size of one<input class="field mt-1 !text-lg" bind:value={p.size} placeholder="2 kg" autocomplete="off" autocapitalize="none" aria-invalid={read[i]?.badSize} /></label>
			</div>
			{#if read[i]?.badPrice}<p class="mt-2 font-semibold text-warn">Type a price like 54.99, or 2 for R90.</p>{/if}
			{#if read[i]?.badSize}<p class="mt-2 font-semibold text-warn">Type the size like 2 kg, 750 ml, or 9 for nine rolls.</p>{/if}
			{#if r && answer?.ok}<p class="mt-3"><b class="fig text-3xl leading-none {r.more < 0.01 ? 'text-good' : ''}">{rand(r.unitPrice * answer.show.factor)}</b> {answer.show.label}{#if r.more >= 0.01}<span class="block text-muted">{Math.max(1, Math.round(r.more * 100))}% more</span>{:else}<span class="block font-semibold text-good">Lowest</span>{/if}</p>{/if}
		</fieldset>
	{/each}
</form>
<div class="mt-3 flex flex-wrap gap-2">
	{#if packs.length < 3}<button class="btn" onclick={() => packs.push(empty())}><Icon name="plus" size={20} />Add a third pack</button>{/if}
	{#if won !== null}<button class="btn" onclick={() => oncheck({ kind: start?.kind, ...packs[won]! })}>Is pack {won + 1} a good price?</button>{/if}
	{#if packs.some((p) => p.price || p.size)}<button class="btn btn-quiet" onclick={() => (packs = [empty(), empty()])}>Start again</button>{/if}
</div>
