<script lang="ts">
	import { mine, type SavedItem } from '../store.svelte.ts';
	import { say } from '../toast.svelte.ts';
	import Icon from './Icon.svelte';
	let { item, name, wide = false }: { item: Omit<SavedItem, 'key'>; name: string; wide?: boolean } = $props();
	const key = $derived(item.productId !== undefined ? `p${item.productId}` : '');
	const have = $derived(mine.items.find((i) => i.key === key));
	function add() {
		mine.add(item);
		const n = mine.items.find((i) => i.key === key)?.count ?? 1;
		say(n > 1 ? `${name}: ${n} on your list` : `${name} is on your list`, { label: 'See list', href: '/list' });
	}
</script>

{#if wide}
	<button class="btn btn-main" onclick={add}><Icon name={have ? 'tick' : 'plus'} size={20} />{have ? `On your list (${have.count}). Add one more` : 'Add to my list'}</button>
{:else}
	<button class="btn btn-icon {have ? 'btn-main' : ''}" onclick={add} aria-label={have ? `${name}: ${have.count} on your list, add one more` : `Add ${name} to my list`}>
		{#if have}<span class="fig text-lg">{have.count}</span>{:else}<Icon name="plus" />{/if}
	</button>
{/if}
