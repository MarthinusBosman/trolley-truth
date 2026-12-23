<script lang="ts">
	import { plural } from '../words.ts';
	import Icon from '../ui/Icon.svelte';
	import { kitchen } from './kitchen.svelte.ts';
	/** Tick what is in the house, so that the plan uses it and doesn't buy it. */
	const all = $derived([...kitchen.by.values()].sort((a, b) => a.name.localeCompare(b.name)));
	const groups = $derived([{ name: 'In the fridge, freezer or basket', list: all.filter((i) => !i.cupboard) }, { name: 'In the cupboard', list: all.filter((i) => i.cupboard) }]);
	const fresh = $derived(kitchen.fridge.length);
</script>

<details class="group rounded border-[1.5px] border-line">
	<summary class="flex min-h-11 items-center gap-2 px-3 font-semibold"><Icon name="down" size={18} class="transition-transform group-open:rotate-180" />What I have at home{#if fresh}<span class="font-normal text-muted">{plural(fresh, 'fresh thing')} ticked</span>{/if}</summary>
	<div class="border-t border-line px-3 pb-3">
		{#each groups as g (g.name)}
			<fieldset class="mt-3"><legend class="mb-1 font-bold">{g.name}</legend>
				<div class="grid grid-cols-1 gap-x-4 sm:grid-cols-2 md:grid-cols-3">
					{#each g.list as i (i.key)}<label class="flex min-h-11 items-center gap-2 leading-tight"><input type="checkbox" class="size-5 shrink-0 accent-[var(--ink)]" checked={kitchen.have.has(i.key)} onchange={(e) => kitchen.setHave(i.key, e.currentTarget.checked)} />{i.name}</label>{/each}
				</div>
			</fieldset>
		{/each}
		<p class="mt-2 text-[0.9375rem] text-muted">We ticked what most kitchens have. Only tick something if there is enough of it for the week.</p>
	</div>
</details>
