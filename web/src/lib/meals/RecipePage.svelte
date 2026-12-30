<script lang="ts">
	import { dayYear, longDay, rand, sizeText } from '../i18n/format.ts';
	import { lang, tr } from '../i18n/index.svelte.ts';
	import Rich from '../i18n/Rich.svelte';
	import { oneBranch } from '../branch.ts';
	import { storeName } from '../data.svelte.ts';
	import Head from '../ui/Head.svelte';
	import Icon from '../ui/Icon.svelte';
	import Price from '../ui/Price.svelte';
	import Turning from '../pages/Turning.svelte';
	import Store from '../ui/Store.svelte';
	import { recipePicture } from './address.ts';
	import { recipeFacts } from './facts.ts';
	import Steps from './Steps.svelte';
	/** One recipe on a page of its own, made in advance: for people who search or get a link. It has no script; changing things happens in the app. */
	let { data }: { data: ReturnType<typeof import('../server/recipes.ts').recipeData> } = $props();
	const w = $derived(tr().recipes);
	const m = $derived(tr().meals);
	/** Of the day the page was made; what is shown in the page itself turns when a special ends. */
	const p = $derived(data.price);
	type Paid = typeof data.price;
	const time = $derived(m.minutes(data.mins));
	const facts = $derived([time, w.serves(data.serves), data.ahead ? m.ahead : '', data.veg ? m.veg : ''].filter(Boolean).join(' · '));
	// A title has no room to say until when a price holds, so then it has none.
	const title = $derived(w.pageTitle(data.name, p && !data.until ? rand(p.serving) : ''));
	const description = $derived(`${p ? `${w.costs(rand(p.serving), rand(p.till), storeName(p.store), data.until ? w.upTo(longDay(data.until)) : longDay(p.to))} ` : ''}${w.about(time, data.serves, data.parts.slice(0, 4).map((x) => x.what).join(', '))}`);
	const seen = (p: NonNullable<Paid>) => (p.from === p.to ? m.seenOn(dayYear(p.to)) : m.seenFrom(dayYear(p.from), dayYear(p.to)));
	const supper = $derived(data.kind === 'supper' || data.kind === 'soup');
	const send = $derived(`https://wa.me/?text=${encodeURIComponent(`${m.shareText(data.name)}\nhttps://trolleytruth.pages.dev${data.path}`)}`);
	const known = $derived(recipeFacts({ name: data.name, title, description, path: data.path, root: data.root, rootName: w.h1, html: tr().html, day: p ? data.changed : '', serves: data.serves, mins: data.mins, ahead: data.ahead, steps: data.steps, parts: data.parts, category: m.kinds[data.kind === 'soup' ? 'supper' : data.kind], used: p?.used ?? null, until: data.until }));
</script>

<Head {title} {description} path={data.path} og={recipePicture(data.id, lang())} alternates={data.alternates} facts={known} />
<a class="-ml-2 inline-flex min-h-11 items-center gap-1 px-2 font-semibold hover:underline" href={data.root}><Icon name="back" size={20} />{w.all}</a>
<h1 class="mt-1">{data.name}</h1>
<p class="mt-1 text-muted">{facts}</p>
<div class="mt-4 grid grid-cols-[minmax(0,1fr)] items-start gap-6 md:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
	<div class="grid grid-cols-[minmax(0,1fr)] gap-6">
		<section class="rounded bg-label p-4 text-label-ink" aria-label={w.cost}>
			<Turning now={data.price} later={data.later}>{#snippet children(p: Paid, ended)}{#if p}
				<div class="flex flex-wrap items-end gap-x-3"><span class="text-6xl leading-[0.85]"><Price cents={p.serving} raised /></span><span class="font-bold">{m.aServing}</span></div>
				<p class="mt-2">{m.partUsed} {m.whole(storeName(p.store), rand(p.till))}</p>
				{#if p.usual}<p class="mt-1 text-[0.9375rem]">{m.usualLine(p.usual.serving, p.serving, dayYear(p.usual.from), rand)}</p>{/if}
				<p class="mt-1 text-[0.9375rem]">{seen(p)}{#if ended}{' '}{w.ended(longDay(ended))}{:else if data.until}{' '}{w.until(longDay(data.until))}{/if}</p>
			{:else}<p class="font-bold">{ended ? w.noneLeft(longDay(ended)) : w.noPrice}</p>{/if}{/snippet}</Turning>
		</section>
		<section aria-labelledby="in">
			<h2 id="in" class="mb-2">{w.goesIn(data.serves)}</h2>
			<Turning now={data.price} later={data.later} as="ul" class="sheet divide-y divide-line">{#snippet children(p: Paid)}
				{#each data.parts as a (a.key)}{const used = $derived(p?.parts[a.key])}<li class="flex min-h-11 items-center justify-between gap-3 px-4 py-1.5 leading-tight"><span class="min-w-0"><b>{a.much}</b> {a.what}</span>{#if used != null}<span class="text-[0.9375rem] text-muted">{rand(used)}</span>{/if}</li>{/each}
			{/snippet}</Turning>
			<p class="mt-2 text-[0.9375rem] text-muted">{w.notCounted}</p>
		</section>
		<Steps ahead={data.ahead} steps={data.steps} tip={data.tip} care={data.care} />
		<section aria-labelledby="next">
			<h2 id="next" class="mb-2">{w.next}</h2>
			<div class="flex flex-wrap gap-2">
				{#if p}
					{#if supper}<a class="btn btn-label" href="/meals?view=plan&with={data.id}"><Icon name="pot" size={20} />{w.plan}</a>{/if}
					<a class="btn" href="/meals?m={data.id}">{w.change}</a>
				{/if}
				<a class="btn" href={send} rel="noopener"><Icon name="share" size={20} />{tr().list.whatsapp}</a>
			</div>
			{#if p}<p class="mt-2 max-w-prose text-[0.9375rem] text-muted">{w.changeNote}</p>{/if}
		</section>
	</div>
	<div class="grid grid-cols-[minmax(0,1fr)] gap-6">
		<Turning now={data.price} later={data.later}>{#snippet children(p: Paid)}{#if p}
			<section class="slip p-4 pb-7" aria-labelledby="buy">
				<h2 id="buy" class="mb-1">{m.buyFor(data.serves)}</h2>
				<p class="mb-2 text-[0.9375rem]"><Rich text={m.packsAt} stores={{ store: p.store }} /></p>
				<ul class="border-y border-line">
					{#each p.lines as l, i (i)}
						<li class="border-b border-line py-2 leading-tight last:border-b-0">
							<div class="flex items-end"><a class="min-w-0 font-semibold hover:underline" href="/product?id={l.id}">{l.n > 1 ? `${l.n} x ` : ''}{l.name}</a><span class="leader" aria-hidden="true"></span><span class="font-semibold">{rand(l.cost)}</span></div>
							<p class="text-sm text-muted">{l.grams != null && l.perKg != null ? m.loose(sizeText(l.grams, 'g'), rand(l.perKg)) : ''}{m.forThe(l.for)}{l.guess ? m.noSize : ''}</p>
						</li>
					{/each}
				</ul>
				<p class="mt-3 flex items-end text-lg font-bold"><span>{m.till}</span><span class="leader" aria-hidden="true"></span><span class="fig text-3xl leading-none">{rand(p.till)}</span></p>
				{#if p.home.length}<p class="mt-2 text-[0.9375rem] text-muted">{w.home(p.home.join(', '), rand(p.cupboard))}</p>{/if}
				{#if p.stores.length > 1}
					<h3 class="mt-4 mb-1 font-bold">{m.eachStore}</h3>
					<ul>{#each p.stores as s (s.store)}<li class="flex items-end py-1"><Store id={s.store} /><span class="leader" aria-hidden="true"></span><b>{rand(s.till)}</b></li>{/each}</ul>
				{/if}
				<p class="mt-3 text-sm text-muted">{seen(p)} {w.anyone}{p.lines.some((l) => l.guess) ? ` ${m.guess}` : ''}{#if oneBranch(p.stores.map((s) => s.store))}{' '}{tr().fresh.oneBranch}{/if}</p>
			</section>
		{/if}{/snippet}</Turning>
		{#if data.food}
			<section aria-labelledby="food">
				<h2 id="food">{m.food}</h2>
				<p class="mt-1">{m.foodText(Math.round(data.food.protein), Math.round(data.food.kj / 100) * 100)}</p>
				<p class="mt-1 text-sm text-muted"><Rich text={m.foodNote} /></p>
			</section>
		{/if}
		{#if data.more.length}
			<section aria-labelledby="more">
				<h2 id="more" class="mb-2">{w.more}</h2>
				<ul class="sheet divide-y divide-line">{#each data.more as r (r.href)}<li><a class="flex min-h-12 items-center justify-between gap-3 px-4 py-2 leading-tight font-semibold hover:bg-sunk hover:underline" href={r.href}><span class="min-w-0">{r.name}</span><Turning now={r.serving} later={r.later} as="span" class="fig text-lg">{#snippet children(s)}{#if s != null}{rand(s)}{/if}{/snippet}</Turning></a></li>{/each}</ul>
			</section>
		{/if}
	</div>
</div>
