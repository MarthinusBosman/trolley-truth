<script lang="ts">
	import { onMount } from 'svelte';
	import { rand } from '#lib/i18n/format.ts';
	import { data } from '#lib/data.svelte.ts';
	import { mine } from '#lib/store.svelte.ts';
	import { say } from '#lib/toast.svelte.ts';
	import { lang, LANGUAGES, setLang, tr } from '#lib/i18n/index.svelte.ts';
	import Failed from '#lib/ui/Failed.svelte';
	import Head from '#lib/ui/Head.svelte';
	import Icon from '#lib/ui/Icon.svelte';
	import StorePicker from '#lib/ui/StorePicker.svelte';
	let mounted = $state(false);
	let sure = $state(false);
	onMount(() => (mounted = true));
	const THEMES = ['auto', 'light', 'dark'] as const;
	function save() {
		const url = URL.createObjectURL(new Blob([mine.backup()], { type: 'application/json' }));
		const a = document.createElement('a');
		a.href = url;
		a.download = `trolley-truth-${data.today}.json`;
		a.click();
		setTimeout(() => URL.revokeObjectURL(url), 10_000);
	}
	async function load(e: Event & { currentTarget: HTMLInputElement }) {
		const f = e.currentTarget.files?.[0];
		e.currentTarget.value = '';
		if (!f) return;
		const got = f.size < 2_000_000 ? mine.restore(await f.text()) : null;
		say(got ? tr().settings.brought(got.items, got.alerts) : tr().settings.notOurs);
	}
</script>

<Head title={tr().settings.title} description={tr().settings.description} path="/settings" og="home" hidden />
<div class="max-w-2xl">
	<h1>{tr().settings.title}</h1>
	<p class="mt-2 text-muted">{tr().settings.intro}</p>
	<section class="mt-5">
		{#if data.status === 'failed'}<Failed what="stores" />{:else if !mounted || !data.stores.length}<div class="skeleton h-48" aria-hidden="true"></div>{:else}<StorePicker />{/if}
	</section>

	{#if mounted}
		<section class="mt-9" aria-labelledby="alerts">
			<h2 id="alerts" class="mb-2">{tr().settings.alerts}</h2>
			{#if mine.alerts.length}
				<ul class="sheet divide-y divide-line">
					{#each mine.alerts as a (a.id)}<li class="flex items-center gap-3 py-1 pr-1 pl-4"><a class="min-w-0 flex-1 py-2 leading-snug font-semibold hover:underline" href="/product?id={a.id}">{a.name}</a><span class="whitespace-nowrap">{tr().settings.orLess(rand(a.below))}</span><button class="grid size-11 place-items-center" aria-label={tr().settings.stop(a.name)} onclick={() => mine.dropAlert(a.id)}><Icon name="bin" size={20} /></button></li>{/each}
				</ul>
			{:else}<p class="text-muted">{tr().settings.noAlerts}</p>{/if}
		</section>
		<section class="mt-9">
			<fieldset><legend class="mb-2 text-xl font-bold [font-stretch:88%]">{tr().settings.theme}</legend>
				<div class="flex flex-wrap gap-2">{#each THEMES as v (v)}<button class="chip" aria-pressed={(mine.prefs.theme ?? 'auto') === v} onclick={() => mine.setPrefs({ theme: v })}>{tr().settings.themes[v]}</button>{/each}</div>
			</fieldset>
		</section>
		<section class="mt-9">
			<fieldset><legend class="mb-2 text-xl font-bold [font-stretch:88%]">{tr().nav.language}</legend>
				<div class="flex flex-wrap gap-2">{#each LANGUAGES as l (l.id)}<button class="chip" lang={l.id} aria-pressed={lang() === l.id} onclick={() => setLang(l.id)}>{l.name}</button>{/each}</div>
			</fieldset>
		</section>
	{/if}
		<!-- In the page from the start, because other pages link to it; shown when it has its place. -->
		<section class={['mt-9', { invisible: !mounted }]} aria-labelledby="backup">
			<h2 id="backup">{tr().settings.copy}</h2>
			<p class="mt-1 text-muted">{tr().settings.copyText}</p>
			<div class="mt-3 flex flex-wrap gap-2">
				<button class="btn" onclick={save}><Icon name="down2" size={18} />{tr().settings.save}</button>
				<label class="btn focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-info"><Icon name="up2" size={18} />{tr().settings.bring}<input type="file" accept="application/json,.json" class="sr-only" onchange={load} /></label>
			</div>
			<div class="mt-6">
				{#if sure}<p class="font-semibold">{tr().settings.sure}</p>
					<div class="mt-2 flex gap-2"><button class="btn !border-bad !text-bad" onclick={() => { mine.wipe(); sure = false; say(tr().settings.deleted); }}>{tr().settings.yes}</button><button class="btn" onclick={() => (sure = false)}>{tr().settings.keep}</button></div>
				{:else}<button class="btn btn-quiet -ml-4 !text-bad" onclick={() => (sure = true)}>{tr().settings.delete}</button>{/if}
			</div>
		</section>
</div>
