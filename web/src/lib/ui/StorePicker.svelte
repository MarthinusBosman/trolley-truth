<script lang="ts">
	import { cardName, data } from '../data.svelte.ts';
	import { tr } from '../i18n/index.svelte.ts';
	import { mine } from '../store.svelte.ts';
	import Icon from './Icon.svelte';
	import Store from './Store.svelte';
	const ids = $derived(data.stores.map((s) => s.id));
	const on = (id: string) => !mine.prefs.stores.length || mine.prefs.stores.includes(id);
	const cards = $derived([...new Map(data.stores.filter((s) => on(s.id)).flatMap((s) => s.cards).map((c) => [c.id, c])).values()]);
</script>

<fieldset>
	<legend class="mb-2 font-bold">{tr().picker.stores}</legend>
	<div class="flex flex-wrap gap-2">
		{#each data.stores as s (s.id)}
			<label class="pick"><input type="checkbox" class="sr-only" checked={on(s.id)} onchange={() => mine.toggleStore(s.id, ids)} /><span class="box"><Icon name="tick" size={16} /></span><Store id={s.id} /></label>
		{/each}
	</div>
</fieldset>
{#if cards.length}
	<fieldset class="mt-4">
		<legend class="mb-2 font-bold">{tr().picker.cards}</legend>
		<div class="flex flex-wrap gap-2">
			{#each cards as c (c.id)}
				<label class="pick"><input type="checkbox" class="sr-only" checked={mine.prefs.cards.includes(c.id)} onchange={() => mine.toggleCard(c.id)} /><span class="box"><Icon name="tick" size={16} /></span>{cardName(c.id)}</label>
			{/each}
		</div>
	</fieldset>
{/if}

<style>
	.pick {
		position: relative;
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		min-height: 2.75rem;
		padding: 0 0.75rem 0 0.5rem;
		border: 1.5px solid var(--edge);
		border-radius: 4px;
		background: var(--paper);
		font-weight: 600;
	}
	.pick:hover {
		border-color: var(--ink);
	}
	.pick:has(:focus-visible) {
		outline: 3px solid var(--info);
		outline-offset: 2px;
	}
	.box {
		display: grid;
		place-items: center;
		width: 1.375rem;
		height: 1.375rem;
		border: 1.5px solid var(--edge);
		border-radius: 3px;
		color: transparent;
	}
	:checked + .box {
		background: var(--ink);
		border-color: var(--ink);
		color: var(--paper);
	}
</style>
