<script lang="ts">
	import { KEPT } from '@tt/shared/vague';
	import { tr } from '../i18n/index.svelte.ts';
	import type { Choice } from '../model.ts';
	import { mine, wantKey, type SavedItem } from '../store.svelte.ts';
	import { brief, say } from '../toast.svelte.ts';
	/** "Fruit" on the list: which one? One tap puts that kind in its place, with the same number and tick. */
	let { item, ask, ondone }: { item: SavedItem; ask: Choice[]; /** The buttons are gone, so the focus needs another place. */ ondone?: () => void } = $props();

	function put(next: Omit<SavedItem, 'key'>, text: string) {
		const was = $state.snapshot(item) as SavedItem, all = $state.snapshot(mine.items) as SavedItem[];
		const twice = mine.items.some((i) => i.key !== was.key && i.key === wantKey(next.want!));
		let key: string | null = null;
		if (twice) { mine.remove(was.key); mine.add(next); } // the bananas on the list already become one more
		else key = mine.replace(was.key, next);
		say(text, { label: tr().list.undo, run: () => (key ? mine.replace(key, was) : mine.takeList(all, 'replace')) });
		ondone?.();
	}
	const choose = (c: Choice) => put({ want: c.want, count: item.count, done: item.done, label: c.want.text }, tr().list.chose(brief(c.label)));
	const keep = () => put({ want: { text: item.want!.text, type: '', attrs: { ...KEPT } }, count: item.count, done: item.done, label: item.label }, tr().list.kept(brief(item.label)));
</script>

<div class="flex flex-wrap items-center gap-2" role="group" aria-label="{item.label}: {tr().list.which}">
	{#each ask as c (c.label)}<button type="button" class="chip max-w-full" onclick={() => choose(c)}>{c.label}</button>{/each}
	<button type="button" class="min-h-11 px-1 text-[0.9375rem] font-semibold underline underline-offset-3" onclick={keep}>{tr().list.keepNote}</button>
</div>
