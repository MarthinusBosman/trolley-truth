<script lang="ts">
	import { tr } from '../i18n/index.svelte.ts';
	import type { Facet, Filters } from '../model.ts';
	import Icon from './Icon.svelte';
	/** Filters as chips. Few choices sit in the row itself; long ones (brand, store, size) open a small list below it. */
	let { facets, filters, onchange }: { facets: Facet[]; filters: Filters; onchange: (f: Filters) => void } = $props();
	let openKey = $state<string | null>(null);
	let brandText = $state('');
	const inline = $derived(facets.filter((f) => isInline(f)));
	const lists = $derived(facets.filter((f) => !isInline(f)));
	const shown = $derived(facets.find((f) => f.key === openKey));
	const options = $derived(shown?.options.filter((o) => !brandText || o.label.toLowerCase().includes(brandText.toLowerCase())) ?? []);
	const active = $derived(Object.entries(filters).some(([k, v]) => k !== 'sort' && v.length > 0));
	const isInline = (f: Facet) => (f.key === 'type' || f.key.startsWith('a.')) && f.options.length <= 4;
	const on = (key: string, v: string) => !!filters[key]?.includes(v);
	function toggle(key: string, v: string) {
		const now = filters[key] ?? [];
		onchange({ ...filters, [key]: now.includes(v) ? now.filter((x) => x !== v) : [...now, v] });
	}
	function openList(key: string) {
		openKey = openKey === key ? null : key;
		brandText = '';
	}
	const chosen = (f: Facet) => {
		const names = f.options.filter((o) => on(f.key, o.value)).map((o) => o.label);
		return names.length === 0 ? f.label : names.length === 1 ? names[0] : `${f.label}: ${names.length}`;
	};
</script>

<svelte:window onkeydown={(e) => { if (e.key === 'Escape') openKey = null; }} />
<div role="group" aria-label={tr().filters.group} class="-mx-4 md:mx-0">
	<div class="rail-scroll px-4 md:flex-wrap md:overflow-visible md:px-0">
		{#each lists as f (f.key)}
			<button class="chip" data-on={!!filters[f.key]?.length} aria-expanded={openKey === f.key} aria-controls="filter-list" onclick={() => openList(f.key)}>{chosen(f)}<Icon name="down" size={16} class={openKey === f.key ? 'rotate-180' : ''} /></button>
		{/each}
		{#each inline as f (f.key)}
			{#each f.options as o (o.value)}
				<button class="chip" aria-pressed={on(f.key, o.value)} onclick={() => toggle(f.key, o.value)}>{o.label}</button>
			{/each}
		{/each}
		<button class="chip" aria-pressed={filters.sort?.[0] === 'shelf'} onclick={() => onchange({ ...filters, sort: filters.sort?.[0] === 'shelf' ? [] : ['shelf'] })}>{tr().filters.shelf}</button>
		{#if active}<button class="btn btn-quiet whitespace-nowrap" onclick={() => { openKey = null; onchange({}); }}>{tr().filters.clear}</button>{/if}
	</div>
	<div id="filter-list" hidden={!shown}>
		{#if shown}
			<div class="sheet mx-4 mt-2 p-3 md:mx-0">
				{#if shown.options.length > 12}
					<input class="field mb-2 max-w-xs" type="search" bind:value={brandText} placeholder={tr().filters.find(shown.label.toLowerCase())} aria-label={tr().filters.find(shown.label.toLowerCase())} />
				{/if}
				<div class="flex max-h-64 flex-wrap gap-2 overflow-y-auto p-0.5">
					{#each options.slice(0, 60) as o (o.value)}
						<button class="chip" aria-pressed={on(shown.key, o.value)} onclick={() => toggle(shown.key, o.value)}>{o.label}<span class="text-sm font-medium opacity-75">{o.count}</span></button>
					{:else}<p class="py-2 text-muted">{tr().filters.none(shown.label.toLowerCase(), brandText)}</p>{/each}
				</div>
			</div>
		{/if}
	</div>
</div>
