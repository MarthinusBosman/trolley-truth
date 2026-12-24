<script lang="ts">
	import { tr } from '../i18n/index.svelte.ts';
	import Icon from '../ui/Icon.svelte';
	import { kitchen } from './kitchen.svelte.ts';
	/** Tick what is in the house, so that the plan uses it and doesn't buy it. */
	const all = $derived([...kitchen.by.values()].map((i) => ({ ...i, name: tr().meals.cook?.names[i.key]?.name ?? i.name })).sort((a, b) => a.name.localeCompare(b.name)));
	const groups = $derived([{ id: 'fresh', name: tr().meals.fresh, list: all.filter((i) => !i.cupboard) }, { id: 'basics', name: tr().meals.basics, list: all.filter((i) => i.cupboard) }]);
	const fresh = $derived(kitchen.fridge.length);
</script>

<details class="group rounded border-[1.5px] border-line">
	<summary class="flex min-h-11 items-center gap-2 px-3 font-semibold"><Icon name="down" size={18} class="transition-transform group-open:rotate-180" />{tr().meals.atHome}{#if fresh}<span class="font-normal text-muted">{tr().meals.ticked(fresh)}</span>{/if}</summary>
	<div class="border-t border-line px-3 pb-3">
		{#each groups as g (g.id)}
			<fieldset class="mt-3"><legend class="mb-1 font-bold">{g.name}</legend>
				<div class="grid grid-cols-2 gap-x-3 md:grid-cols-3">
					{#each g.list as i (i.key)}<label class="flex min-h-11 items-center gap-2 leading-tight"><input type="checkbox" class="size-5 shrink-0 accent-[var(--ink)]" checked={kitchen.have.has(i.key)} onchange={(e) => kitchen.setHave(i.key, e.currentTarget.checked)} /><span>{i.name}</span></label>{/each}
				</div>
			</fieldset>
		{/each}
		<p class="mt-2 text-[0.9375rem] text-muted">{tr().meals.atHomeNote}</p>
	</div>
</details>
