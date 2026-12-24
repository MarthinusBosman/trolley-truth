<script lang="ts">
	import { dayNum, numDay } from '@tt/shared/format';
	import { rand, shortDay } from '../i18n/format.ts';
	import { tr } from '../i18n/index.svelte.ts';
	import { storeName } from '../data.svelte.ts';
	/** Prices hold until they change, so this is a step line. Each store has its own dash pattern and its name at the end, not only a colour. */
	export interface Series { id: string; name: string; colour: string; /** [day, cents], oldest first */ points: [string, number][]; until: string }
	let { series, usual = null, usualAt = '', label }: { series: Series[]; usual?: number | null; /** The store whose usual price it is. */ usualAt?: string; label: string } = $props();
	let width = $state(640);
	const H = 220, TOP = 14, BOTTOM = 28, LEFT = 54;
	const DASH = ['', '7 4', '2 4', '10 3 2 3', '4 3', '12 5', '1 3'];
	const right = 14;
	const first = $derived(Math.min(...series.map((s) => dayNum(s.points[0]![0]))));
	const last = $derived(Math.max(...series.map((s) => dayNum(s.until))));
	const values = $derived([...series.flatMap((s) => s.points.map((p) => p[1])), ...(usual ? [usual] : [])]);
	const range = $derived.by(() => {
		const lo = Math.min(...values), hi = Math.max(...values), pad = Math.max((hi - lo) * 0.15, hi * 0.04, 50);
		return { lo: Math.max(0, lo - pad), hi: hi + pad };
	});
	const short = $derived(last - first < 2);
	const x = (n: number) => (short ? LEFT + (width - LEFT - right) * (last === first ? 0.5 : (n - first) / (last - first)) : LEFT + ((n - first) / (last - first)) * (width - LEFT - right));
	const y = (c: number) => TOP + (1 - (c - range.lo) / (range.hi - range.lo)) * (H - TOP - BOTTOM);
	const path = (s: Series) => {
		let d = '';
		s.points.forEach(([day, c], i) => { d += i ? `H${x(dayNum(day)).toFixed(1)}V${y(c).toFixed(1)}` : `M${x(dayNum(day)).toFixed(1)} ${y(c).toFixed(1)}`; });
		return `${d}H${x(dayNum(s.until)).toFixed(1)}`;
	};
	const ticks = $derived.by(() => {
		const step = [50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000, 100000].find((s) => (range.hi - range.lo) / s <= 4) ?? 200000;
		const out: number[] = [];
		for (let v = Math.ceil(range.lo / step) * step; v <= range.hi; v += step) out.push(v);
		return out;
	});
	const days = $derived.by(() => {
		if (short) return last === first ? [first] : [first, last];
		const n = Math.min(width < 480 ? 3 : 5, last - first + 1);
		return Array.from({ length: n }, (_, i) => Math.round(first + ((last - first) * i) / (n - 1)));
	});
	/** 0 = the lowest price of the day, 100 = the highest. */
	const where = (c: number) => { const lo = Math.min(...values), hi = Math.max(...values); return hi === lo ? 50 : ((c - lo) / (hi - lo)) * 100; };
	const one = $derived(series.every((s) => s.points.length === 1 && s.points[0]![0] === s.until));

	let at = $state<number | null>(null);
	const priceAt = (s: Series, n: number) => {
		if (n > dayNum(s.until)) return null;
		let v: number | null = null;
		for (const [d, c] of s.points) if (dayNum(d) <= n) v = c;
		return v;
	};
	function move(e: PointerEvent & { currentTarget: SVGSVGElement }) {
		const px = e.clientX - e.currentTarget.getBoundingClientRect().left;
		at = short ? last : Math.round(Math.max(first, Math.min(last, first + ((px - LEFT) / (width - LEFT - right)) * (last - first))));
	}
	function keys(e: KeyboardEvent) {
		const by = { ArrowLeft: -1, ArrowRight: 1, PageUp: -7, PageDown: 7 }[e.key];
		if (!by) return;
		e.preventDefault();
		at = Math.max(first, Math.min(last, (at ?? last) + by));
	}
	const read = $derived(at === null ? [] : series.map((s) => ({ s, c: priceAt(s, at!) })).filter((r) => r.c !== null));
</script>

{#if one}
	<!-- One day is not a line yet: show where each store sits between cheap and dear. -->
	{#if series.length > 1}<ul class="grid gap-2.5" aria-label={label}>
		{#each [...series].sort((a, b) => a.points[0]![1] - b.points[0]![1]) as s (s.id)}
			<li class="grid grid-cols-[6.5rem_minmax(0,1fr)_auto] items-center gap-3"><span class="leading-tight font-semibold">{s.name}</span><span class="spot"><i style:left="{where(s.points[0]![1])}%" style:background-color="color-mix(in oklab, {s.colour} 62%, var(--ink))"></i></span><b class="fig text-xl">{rand(s.points[0]![1])}</b></li>
		{/each}
	</ul>{/if}
	<p class="[ul+&]:mt-3 text-[0.9375rem] text-muted">{tr().chart.oneDay(shortDay(numDay(last)))}</p>
{:else}
<figure>
	<div bind:clientWidth={width}>
		<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
		<svg {width} height={H} viewBox="0 0 {width} {H}" role="img" aria-label={label} tabindex="0" class="block touch-pan-y" onpointermove={move} onpointerdown={move} onpointerleave={() => (at = null)} onkeydown={keys} onblur={() => (at = null)}>
			{#each ticks as t (t)}
				<line x1={LEFT} x2={width - right} y1={y(t)} y2={y(t)} stroke="var(--line)" />
				<text x={LEFT - 8} y={y(t) + 4} text-anchor="end" class="axis">{rand(t).replace(/[.,]00$/, '')}</text>
			{/each}
			{#each days as d, i (d)}
				<text x={x(d)} y={H - 7} text-anchor={days.length === 1 ? 'middle' : i === 0 ? 'start' : i === days.length - 1 ? 'end' : 'middle'} class="axis">{shortDay(numDay(d))}</text>
			{/each}
			{#if usual}
				<line x1={LEFT} x2={width - right} y1={y(usual)} y2={y(usual)} stroke="var(--muted)" stroke-dasharray="1 5" stroke-width="2" stroke-linecap="round" />
			{/if}
			<!-- All outlines first, so one store's outline never hides another store's line at the same price. -->
			{#each series as s (s.id)}<path d={path(s)} fill="none" stroke="var(--paper)" stroke-width="6" />{/each}
			{#each series as s, i (s.id)}
				<path d={path(s)} fill="none" style:stroke="color-mix(in oklab, {s.colour} 62%, var(--ink))" stroke-width="3" stroke-dasharray={DASH[i % DASH.length]} stroke-linejoin="round" />
				<circle cx={x(dayNum(s.until))} cy={y(s.points.at(-1)![1])} r="5" stroke="var(--paper)" stroke-width="2" style:fill="color-mix(in oklab, {s.colour} 62%, var(--ink))" />
			{/each}
			{#if at !== null && !short}<line x1={x(at)} x2={x(at)} y1={TOP} y2={H - BOTTOM} stroke="var(--ink)" />{/if}
		</svg>
	</div>
	{#if series.length > 1}
		<ul class="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-[0.9375rem]">
			{#each series as s, i (s.id)}
				<li class="inline-flex items-center gap-1.5 font-semibold"><svg width="30" height="8" aria-hidden="true"><line x1="1" x2="29" y1="4" y2="4" stroke-width="3" stroke-dasharray={DASH[i % DASH.length]} style:stroke="color-mix(in oklab, {s.colour} 62%, var(--ink))" /></svg>{s.name}</li>
			{/each}
		</ul>
	{/if}
	<figcaption class="mt-2 min-h-6 text-[0.9375rem]" aria-live="polite">
		{#if at !== null && read.length}
			<b>{shortDay(numDay(at))}:</b>
			{#each read as r, i (r.s.id)}{i ? ', ' : ' '}<span class="whitespace-nowrap">{storeName(r.s.id)} {rand(r.c!)}</span>{/each}
		{:else if usual}<span class="text-muted">{tr().chart.usual(rand(usual), usualAt)}</span>{/if}
	</figcaption>
</figure>
{/if}

<style>
	.spot {
		position: relative;
		height: 2px;
		margin: 0 8px;
		background: var(--edge);
	}
	.spot i {
		position: absolute;
		top: 50%;
		width: 16px;
		height: 16px;
		border-radius: 3px;
		translate: -50% -50%;
	}
	.axis {
		fill: var(--muted);
		font-size: 13px;
		font-weight: 500;
	}
</style>
