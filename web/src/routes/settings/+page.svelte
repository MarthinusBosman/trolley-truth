<script lang="ts">
	import { onMount } from 'svelte';
	import { rand } from '@tt/shared/format';
	import { data } from '#lib/data.svelte.ts';
	import { mine } from '#lib/store.svelte.ts';
	import { say } from '#lib/toast.svelte.ts';
	import { plural } from '#lib/words.ts';
	import Failed from '#lib/ui/Failed.svelte';
	import Head from '#lib/ui/Head.svelte';
	import Icon from '#lib/ui/Icon.svelte';
	import StorePicker from '#lib/ui/StorePicker.svelte';
	let mounted = $state(false);
	let sure = $state(false);
	onMount(() => (mounted = true));
	const THEMES = [['auto', 'Same as my phone'], ['light', 'Light'], ['dark', 'Dark']] as const;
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
		say(got ? `Brought back ${plural(got.items, 'list item')} and ${plural(got.alerts, 'alert')}` : 'That is not a Trolley Truth file');
	}
</script>

<Head title="My stores and cards" description="Pick the stores you can get to and the loyalty cards you have, so every price is one you can really pay. Kept on your phone only." path="/settings" og="home" />
<div class="max-w-2xl">
	<h1>My stores and cards</h1>
	<p class="mt-2 text-muted">Every price and total uses these. They stay on this phone.</p>
	<section class="mt-5">
		{#if data.status === 'failed'}<Failed what="stores" />{:else if !mounted || !data.stores.length}<div class="skeleton h-48" aria-hidden="true"></div>{:else}<StorePicker />{/if}
	</section>

	{#if mounted}
		<section class="mt-9" aria-labelledby="alerts">
			<h2 id="alerts" class="mb-2">Price alerts</h2>
			{#if mine.alerts.length}
				<ul class="sheet divide-y divide-line">
					{#each mine.alerts as a (a.id)}<li class="flex items-center gap-3 py-1 pr-1 pl-4"><a class="min-w-0 flex-1 py-2 leading-snug font-semibold hover:underline" href="/product?id={a.id}">{a.name}</a><span class="whitespace-nowrap">{rand(a.below)} or less</span><button class="grid size-11 place-items-center" aria-label="Stop watching {a.name}" onclick={() => mine.dropAlert(a.id)}><Icon name="bin" size={20} /></button></li>{/each}
				</ul>
			{:else}<p class="text-muted">None yet. Open a product and say what you would pay for it.</p>{/if}
		</section>
		<section class="mt-9">
			<fieldset><legend class="mb-2 text-xl font-bold [font-stretch:88%]">Light or dark</legend>
				<div class="flex flex-wrap gap-2">{#each THEMES as [v, name] (v)}<button class="chip" aria-pressed={(mine.prefs.theme ?? 'auto') === v} onclick={() => mine.setPrefs({ theme: v })}>{name}</button>{/each}</div>
			</fieldset>
		</section>
	{/if}
		<section class="mt-9" aria-labelledby="backup">
			<h2 id="backup">Save a copy</h2>
			<p class="mt-1 text-muted">Your list, alerts, stores and cards in one file. Use it for a new phone, or before you clear your browser.</p>
			<div class="mt-3 flex flex-wrap gap-2">
				<button class="btn" onclick={save}><Icon name="down2" size={18} />Save to a file</button>
				<label class="btn focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-info"><Icon name="up2" size={18} />Bring back from a file<input type="file" accept="application/json,.json" class="sr-only" onchange={load} /></label>
			</div>
			<div class="mt-6">
				{#if sure}<p class="font-semibold">Delete your list, alerts, stores and cards from this phone?</p>
					<div class="mt-2 flex gap-2"><button class="btn !border-bad !text-bad" onclick={() => { mine.wipe(); sure = false; say('Everything is deleted'); }}>Yes, delete it all</button><button class="btn" onclick={() => (sure = false)}>Keep it</button></div>
				{:else}<button class="btn btn-quiet -ml-4 !text-bad" onclick={() => (sure = true)}>Delete everything on this phone</button>{/if}
			</div>
		</section>
</div>
