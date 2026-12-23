<script lang="ts">
	import '../app.css';
	import { onMount } from 'svelte';
	import { dev } from '$app/env';
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import { lang, tr, useSaved } from '#lib/i18n/index.svelte.ts';
	import LanguageSwitch from '#lib/i18n/LanguageSwitch.svelte';
	import { start, data } from '#lib/data.svelte.ts';
	import { mine } from '#lib/store.svelte.ts';
	import { toast, hush } from '#lib/toast.svelte.ts';
	import Icon from '#lib/ui/Icon.svelte';
	import Logo from '#lib/ui/Logo.svelte';
	import DataNote from '#lib/ui/DataNote.svelte';
	import type { IconName } from '#lib/ui/icons.ts';

	let { children } = $props();
	const TABS = $derived<{ href: string; name: string; icon: IconName }[]>([
		{ href: '/', name: tr().nav.prices, icon: 'search' },
		{ href: '/specials', name: tr().nav.specials, icon: 'tag' },
		{ href: '/list', name: tr().nav.list, icon: 'list' },
		{ href: '/basket', name: tr().nav.basket, icon: 'basket' },
		{ href: '/settings', name: tr().nav.stores, icon: 'shop' }
	]);
	const here = (href: string) => (href === '/' ? page.url.pathname === '/' || page.url.pathname === '/product' : page.url.pathname.startsWith(href));
	const todo = $derived(mine.items.filter((i) => !i.done).length);
	let mounted = $state(false);
	let q = $state('');
	const note = $derived(toast());

	onMount(() => {
		useSaved();
		mounted = true;
		start();
		if (!dev && 'serviceWorker' in navigator) navigator.serviceWorker.register('/service-worker.js', { type: 'module' }).catch(() => {});
	});
	$effect(() => { document.documentElement.lang = tr().html; });
	function find(e: SubmitEvent) {
		e.preventDefault();
		if (q.trim()) goto(`/?q=${encodeURIComponent(q.trim())}`);
		q = '';
	}
</script>

<a href="#main" class="skip">{tr().nav.skip}</a>
<div class="flex min-h-dvh flex-col pb-[calc(4rem+env(safe-area-inset-bottom))] md:pb-0">
	<header class="bg-bar text-bar-ink">
		<div class="mx-auto flex h-14 max-w-5xl items-center gap-6 px-4">
			<a href="/" class="flex min-h-11 items-center gap-2 text-xl font-extrabold tracking-tight [font-stretch:80%]"><Logo />Trolley Truth</a>
			<nav class="hidden h-full md:flex" aria-label={tr().nav.main}>
				{#each TABS as t (t.href)}
					<a href={t.href} class="top-tab" aria-current={here(t.href) ? 'page' : undefined}>
						{t.name}{#if t.href === '/list' && mounted && todo}<span class="count">{todo}</span>{/if}
					</a>
				{/each}
			</nav>
			{#if page.url.pathname !== '/'}
				<form action="/" class="ml-auto hidden w-64 lg:block" role="search" onsubmit={find}>
					<input bind:value={q} name="q" type="search" class="field" placeholder={tr().nav.find} aria-label={tr().nav.find} autocomplete="off" />
				</form>
			{/if}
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
		<nav class="-ml-2 mt-2 flex flex-wrap" aria-label={tr().nav.more}>
			<a class="foot" href="/about">{tr().nav.how}</a>
			<a class="foot" href={lang() === 'af' ? '/af/pryse' : '/prices'} data-sveltekit-reload>{tr().nav.groceries}</a>
			<a class="foot" href={lang() === 'af' ? '/af/vergelyk' : '/compare'} data-sveltekit-reload>{tr().nav.compare}</a>
			<a class="foot" href="/shrink">{tr().nav.shrink}</a>
			<a class="foot" href="/about#privacy">{tr().nav.privacy}</a>
			<a class="foot" href="https://github.com/MarthinusBosman/trolley-truth" rel="noopener">{tr().nav.source}</a>
			<LanguageSwitch />
		</nav>
	</footer>
	<nav class="tabs" aria-label={tr().nav.main}>
		{#each TABS as t (t.href)}
			<a href={t.href} aria-current={here(t.href) ? 'page' : undefined}>
				<span class="relative"><Icon name={t.icon} size={24} />{#if t.href === '/list' && mounted && todo}<span class="count absolute -top-2 left-3.5">{todo}</span>{/if}</span>
				{t.name}
			</a>
		{/each}
	</nav>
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
		grid-template-columns: repeat(5, 1fr);
		background: var(--bar);
		color: var(--bar-ink);
		padding-bottom: env(safe-area-inset-bottom);
	}
	.tabs a {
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
	.tabs a[aria-current] {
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
		.tabs {
			display: none;
		}
		.toast-wrap {
			bottom: 1.5rem;
		}
	}
</style>
