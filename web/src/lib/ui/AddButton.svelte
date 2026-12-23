<script lang="ts">
	import { tr } from '../i18n/index.svelte.ts';
	import { mine, type SavedItem } from '../store.svelte.ts';
	import { say } from '../toast.svelte.ts';
	import Icon from './Icon.svelte';
	let { item, name, wide = false }: { item: Omit<SavedItem, 'key'>; name: string; wide?: boolean } = $props();
	const key = $derived(item.productId !== undefined ? `p${item.productId}` : '');
	const have = $derived(mine.items.find((i) => i.key === key));
	function add() {
		mine.add(item);
		const n = mine.items.find((i) => i.key === key)?.count ?? 1;
		say(n > 1 ? tr().add.many(name, n) : tr().add.one(name), { label: tr().add.see, href: '/list' });
	}
</script>

{#if wide}
	<button class="btn btn-main" onclick={add}><Icon name={have ? 'tick' : 'plus'} size={20} />{have ? tr().add.have(have.count) : tr().add.add}</button>
{:else}
	<button class="btn btn-icon {have ? 'btn-main' : ''}" onclick={add} aria-label={have ? tr().add.haveLabel(name, have.count) : tr().add.addLabel(name)}>
		{#if have}<span class="fig text-lg">{have.count}</span>{:else}<Icon name="plus" />{/if}
	</button>
{/if}
