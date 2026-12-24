<script lang="ts">
	import '../app.css';
	import { onMount } from 'svelte';
	import { dev } from '$app/env';
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import { start, data } from '#lib/data.svelte.ts';
	import { mine } from '#lib/store.svelte.ts';
	import { toast, hush } from '#lib/toast.svelte.ts';
	import { FRONT } from '#lib/front.ts';
	import { menu, noScript, ON_BAR } from '#lib/nav.ts';
	import { lang, tr, useSaved } from '#lib/i18n/index.svelte.ts';
	import LanguageSwitch from '#lib/i18n/LanguageSwitch.svelte';
	import Icon from '#lib/ui/Icon.svelte';
	import DataNote from '#lib/ui/DataNote.svelte';

	let { children } = $props();
	const items = $derived(menu());
	const bar = $derived(items.slice(0, ON_BAR));
	const rest = $derived(items.slice(ON_BAR));
	let open = $state(false);
	let moreButton = $state<HTMLButtonElement>();
	$effect(() => { void page.url.pathname; open = false; });
	const here = (href: string) => (href === '/' ? page.url.pathname === '/' || page.url.pathname === '/product' : page.url.pathname.startsWith(href));
	const todo = $derived(mine.items.filter((i) => !i.done).length);
	let mounted = $state(false);
	start(); // at once, not after the first paint: the prices are the slowest thing to come
	let q = $state('');
	const note = $derived(toast());
	const storesText = $derived(mounted && mine.prefs.stores.length ? tr().nav.myStores(mine.prefs.stores.length) : data.stores.length ? tr().nav.allStores(data.stores.length) : '');

	onMount(() => {
		useSaved();
		mounted = true;
		if (!dev && 'serviceWorker' in navigator) navigator.serviceWorker.register('/service-worker.js', { type: 'module' }).catch(() => {});
	});
	$effect(() => { document.documentElement.lang = tr().html; });
	function find(e: SubmitEvent) {
		e.preventDefault();
		if (q.trim()) goto(`/?q=${encodeURIComponent(q.trim())}`);
		q = '';
	}
</script>

<svelte:window onkeydown={(e) => { if (e.key === 'Escape' && open) { open = false; moreButton?.focus(); } }} />
<svelte:head>{#if FRONT}<meta name="prices-of" content={FRONT.builtAt} />{/if}</svelte:head>
<a href="#main" class="skip">{tr().nav.skip}</a>
<div class="flex min-h-dvh flex-col pb-[calc(4rem+env(safe-area-inset-bottom))] md:pb-0">
	<header class="bg-bar text-bar-ink">
		<div class="mx-auto flex h-14 max-w-5xl items-center gap-6 px-4">
			<a href="/" class="brand"><span>Trolley Truth</span></a>
			<nav class="hidden h-full md:flex" aria-label={tr().nav.main}>
				{#each items.filter((i) => i.top) as i (i.href)}
					<a href={i.href} class="top-tab" aria-current={here(i.href) ? 'page' : undefined}>
						{i.name}{#if i.href === '/list' && mounted && todo}<span class="count">{todo}</span>{/if}
					</a>
				{/each}
			</nav>
			{#if page.url.pathname !== '/'}
				<form action="/" class="ml-auto hidden w-56 lg:block" role="search" onsubmit={find}>
					<input bind:value={q} name="q" type="search" class="field" placeholder={tr().nav.find} aria-label={tr().nav.find} autocomplete="off" />
				</form>
			{/if}
			{#if storesText}<a href="/settings" class={['stores', page.url.pathname !== '/' && 'lg:!ml-0']} aria-label="{storesText}. {tr().nav.stores}"><Icon name="shop" size={20} />{storesText}</a>{/if}
		</div>
	</header>
	{#if mounted && data.demo}
		<aside class="border-b border-line bg-paper px-4 py-1.5 text-center text-sm font-semibold">{tr().nav.demo}</aside>
	{/if}
	<main id="main" tabindex="-1" class="mx-auto w-full max-w-5xl flex-1 px-4 py-5 outline-none md:py-8">
		{@render children()}
	</main>
	<footer class="mx-auto w-full max-w-5xl px-4 pt-6 pb-8 text-sm text-muted">
		<DataNote />
		<nav id="all" class="-ml-2 mt-2 flex flex-wrap" aria-label={tr().nav.all}>
			{#each rest as i (i.href)}<a class="foot" href={i.href}>{i.name}</a>{/each}
			<a class="foot" href={lang() === 'af' ? '/af/pryse' : '/prices'} data-sveltekit-reload>{tr().nav.groceries}</a>
			<a class="foot" href={lang() === 'af' ? '/af/vergelyk' : '/compare'} data-sveltekit-reload>{tr().nav.compare}</a>
			<a class="foot" href="/about#privacy">{tr().nav.privacy}</a>
			<a class="foot" href="https://github.com/MarthinusBosman/trolley-truth" rel="noopener">{tr().nav.source}</a>
			<LanguageSwitch />
		</nav>
	</footer>
	<nav class="tabs" aria-label={tr().nav.main}>
		{#each bar as i (i.href)}
			<a href={i.href} aria-current={here(i.href) ? 'page' : undefined}>
				<span class="relative"><Icon name={i.icon} size={24} />{#if i.href === '/list' && mounted && todo}<span class="count absolute -top-2 left-3.5">{todo}</span>{/if}</span>
				{i.name}
			</a>
		{/each}
		<!-- Without a script a button does nothing: there "More" goes to the links at the end of the page. -->
		{#if noScript(page.url.pathname)}<a href="#all"><Icon name="more" size={24} />{tr().nav.more}</a>
		{:else}<button bind:this={moreButton} aria-expanded={open} aria-controls="more" data-here={rest.some((i) => here(i.href)) || undefined} onclick={() => (open = !open)}><Icon name={open ? 'cross' : 'more'} size={24} />{open ? tr().nav.close : tr().nav.more}</button>{/if}
	</nav>
	{#if open}
		<button class="shade" tabindex="-1" aria-hidden="true" onclick={() => (open = false)}></button>
		<nav id="more" class="more" aria-label={tr().nav.more}>
			{#each rest as i (i.href)}<a href={i.href} aria-current={here(i.href) ? 'page' : undefined} onclick={() => (open = false)}><Icon name={i.icon} size={24} />{i.name}</a>{/each}
		</nav>
	{/if}
</div>

<div class="toast-wrap" role="status" aria-live="polite">
	{#if note}
		<div class="toast">
			<span class="min-w-0 flex-1 py-2">{note.text}</span>
			{#if note.action?.href}<a class="act" href={note.action.href} onclick={hush}>{note.action.label}</a>
			{:else if note.action?.run}<button class="act" onclick={() => { note.action?.run?.(); hush(); }}>{note.action.label}</button>{/if}
		</div>
	{/if}
</div>

<style>
	.skip {
		position: absolute;
		left: 1rem;
		top: -4rem;
		z-index: 50;
		background: var(--label);
		color: var(--label-ink);
		padding: 0.75rem 1rem;
		font-weight: 700;
	}
	.skip:focus {
		top: 0.5rem;
	}
	/* The name on a shelf ticket that rolls: two wheels under the label, standing on the edge of the bar. */
	.brand {
		position: relative;
		display: inline-flex;
		align-items: center;
		min-height: 2.75rem;
		padding-bottom: 0.4375rem;
	}
	.brand span {
		padding: 0.25rem 1rem 0.25rem 0.625rem;
		background: var(--label);
		color: var(--label-ink);
		font-size: 1.375rem;
		font-weight: 800;
		font-stretch: 66%;
		line-height: 1.1;
		letter-spacing: 0;
		white-space: nowrap;
		clip-path: polygon(0 0, calc(100% - 0.625rem) 0, 100% 0.625rem, 100% 100%, 0 100%);
	}
	.brand::before,
	.brand::after {
		content: '';
		position: absolute;
		bottom: 0.125rem;
		left: 0.875rem;
		width: 0.5rem;
		height: 0.5rem;
		border-radius: 50%;
		background: var(--label);
	}
	.brand::after {
		right: 0.875rem;
		left: auto;
	}
	.stores {
		display: inline-flex;
		align-items: center;
		gap: 0.4375rem;
		min-height: 2.75rem;
		margin-left: auto;
		padding: 0 0.25rem;
		font-size: 0.9375rem;
		font-weight: 600;
		white-space: nowrap;
	}
	.stores:hover {
		color: var(--label);
	}
	.top-tab {
		display: inline-flex;
		align-items: center;
		gap: 0.375rem;
		padding: 0 0.875rem;
		font-weight: 600;
		border-block: 4px solid transparent;
	}
	.top-tab:hover {
		color: var(--label);
	}
	.top-tab[aria-current] {
		border-bottom-color: var(--label);
	}
	.count {
		display: inline-grid;
		place-items: center;
		min-width: 1.25rem;
		height: 1.25rem;
		padding: 0 0.25rem;
		border-radius: 3px;
		background: var(--label);
		color: var(--label-ink);
		font-size: 0.8125rem;
		font-weight: 800;
		line-height: 1;
	}
	.tabs {
		position: fixed;
		inset: auto 0 0 0;
		z-index: 30;
		display: grid;
		grid-template-columns: repeat(5, minmax(0, 1fr));
		background: var(--bar);
		color: var(--bar-ink);
		padding-bottom: env(safe-area-inset-bottom);
	}
	.shade {
		position: fixed;
		inset: 0;
		z-index: 28;
		background: rgb(0 0 0 / 0.45);
	}
	.more {
		position: fixed;
		inset: auto 0 calc(4rem + env(safe-area-inset-bottom)) 0;
		z-index: 29;
		padding: 0.5rem 0;
		background: var(--bar);
		color: var(--bar-ink);
		border-top: 4px solid var(--label);
		animation: rise 0.16s ease-out;
	}
	@keyframes rise {
		from {
			transform: translateY(1.5rem);
		}
	}
	.more a {
		display: flex;
		align-items: center;
		gap: 1rem;
		min-height: 3.25rem;
		padding: 0 1.25rem;
		font-size: 1.0625rem;
		font-weight: 600;
	}
	.more a[aria-current] {
		color: var(--label);
	}
	.tabs a,
	.tabs button {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 0.125rem;
		height: 4rem;
		font-size: 0.8125rem;
		font-weight: 600;
		border-top: 4px solid transparent;
	}
	.tabs a[aria-current],
	.tabs button[data-here] {
		border-top-color: var(--label);
		color: var(--label);
	}
	.foot {
		display: inline-flex;
		align-items: center;
		min-height: 2.75rem;
		padding: 0 0.5rem;
		text-decoration: underline;
		text-underline-offset: 3px;
	}
	.toast-wrap {
		position: fixed;
		inset: auto 0 calc(4.75rem + env(safe-area-inset-bottom)) 0;
		z-index: 40;
		display: flex;
		justify-content: center;
		padding: 0 1rem;
		pointer-events: none;
	}
	.toast {
		pointer-events: auto;
		display: flex;
		align-items: center;
		gap: 0.75rem;
		max-width: 30rem;
		width: 100%;
		padding: 0 0.25rem 0 1rem;
		min-height: 3rem;
		border-radius: 4px;
		background: var(--ink);
		color: var(--paper);
		box-shadow: 0 6px 24px rgb(0 0 0 / 0.3);
	}
	.act {
		display: inline-flex;
		align-items: center;
		min-height: 2.75rem;
		padding: 0 0.75rem;
		font-weight: 750;
		white-space: nowrap;
		text-decoration: underline;
		text-underline-offset: 3px;
	}
	@media (min-width: 768px) {
		.tabs,
		.more,
		.shade {
			display: none;
		}
		.toast-wrap {
			bottom: 1.5rem;
		}
	}
</style>
