<script lang="ts">
	import { readWant, shopper, suggest } from '../data.svelte.ts';
	import { tr } from '../i18n/index.svelte.ts';
	import type { Suggestion } from '../model.ts';
	import { mine } from '../store.svelte.ts';
	import { brief, say } from '../toast.svelte.ts';
	import Icon from './Icon.svelte';
	/** Type, press Enter, type the next one. Suggestions follow the ARIA combobox pattern. */
	let text = $state('');
	let options = $state.raw<Suggestion[]>([]);
	let active = $state(-1);
	let open = $state(false);
	let box: HTMLInputElement;
	let last = 0;
	const label = (s: Suggestion) => (s.count > 1 ? `${s.count} x ${s.text}` : s.text);

	function typed() {
		const n = ++last, q = text;
		active = -1;
		if (q.trim().length < 2) { options = []; open = false; return; }
		suggest(q, shopper()).then((s) => { if (n === last) { options = s; open = s.length > 0; } }).catch(() => {});
	}
	function clear() {
		last++;
		text = '';
		options = [];
		open = false;
		active = -1;
		box.focus();
	}
	/** Something that was on the list already gets a higher count, maybe far down: then say how many it is now. */
	function added(key: string | null, count: number, name: string) {
		const it = mine.items.find((i) => i.key === key);
		if (it) say(it.count > count ? tr().add.many(brief(it.label), it.count) : tr().quick.added(brief(name)));
	}
	function take(s: Suggestion) {
		added(mine.add(s.kind === 'product' ? { productId: s.id, count: s.count, label: s.text } : { want: s.want, count: s.count, label: s.text }), s.count, label(s));
		clear();
	}
	async function enter(e: SubmitEvent) {
		e.preventDefault();
		const picked = options[active];
		if (picked) return take(picked);
		const q = text.trim();
		if (!q) return;
		// Several at once: "milk, bread x2, eggs". The comma in "1,5 l" is a decimal comma.
		const parts = q.split(/[;\n]|,(?!\d)/).map((s) => s.trim()).filter(Boolean);
		clear();
		for (const part of parts) {
			const w = await readWant(part).catch(() => null);
			const key = mine.add(w ?? { want: { text: part, type: '', attrs: {} }, count: 1, label: part });
			if (parts.length > 1) say(tr().quick.addedMany(parts.length));
			else if (w?.ask) say(tr().quick.which(brief(w.label)));
			else if (w) added(key, w.count, `${w.count > 1 ? `${w.count} x ` : ''}${w.label}`);
			else say(tr().quick.asNote(brief(part)));
		}
	}
	function keys(e: KeyboardEvent) {
		if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
			if (!options.length) return;
			e.preventDefault();
			open = true;
			const n = options.length;
			active = e.key === 'ArrowDown' ? (active + 1) % n : (active <= 0 ? n : active) - 1;
		} else if (e.key === 'Escape') {
			open = false;
			active = -1;
		}
	}
</script>

<form onsubmit={enter} class="relative" onfocusout={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) open = false; }}>
	<div class="flex gap-2">
		<input
			bind:this={box} bind:value={text} oninput={typed} onkeydown={keys} onfocus={() => (open = options.length > 0)} type="text" enterkeyhint="done" autocomplete="off" autocapitalize="none"
			class="field h-13 text-lg font-semibold" placeholder={tr().quick.placeholder} aria-label={tr().quick.label} role="combobox" aria-expanded={open} aria-controls="add-options" aria-autocomplete="list" aria-activedescendant={active >= 0 ? `add-${active}` : undefined}
		/>
		<button class="btn btn-main h-13 whitespace-nowrap"><Icon name="plus" size={20} />{tr().quick.add}</button>
	</div>
	<ul id="add-options" role="listbox" aria-label={tr().quick.suggestions} hidden={!open} class="absolute inset-x-0 top-full z-20 mt-1 max-h-[60dvh] overflow-y-auto rounded border-[1.5px] border-ink bg-paper shadow-xl">
		{#each options as s, i (s.kind === 'want' ? `w${i}` : s.id)}
			<!-- svelte-ignore a11y_click_events_have_key_events -->
			<li id="add-{i}" role="option" aria-selected={i === active} tabindex="-1" class={['opt', { kind: s.kind === 'want' }]} onpointerdown={(e) => e.preventDefault()} onclick={() => take(s)}>
				<span class="min-w-0 flex-1">{label(s)}</span><span class="text-sm whitespace-nowrap {s.kind === 'want' ? 'rounded-[3px] bg-label px-1.5 py-0.5 font-bold text-label-ink' : 'text-muted'}">{s.note}</span>
			</li>
		{/each}
	</ul>
</form>

<style>
	.opt {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		min-height: 2.75rem;
		padding: 0.375rem 0.75rem;
		line-height: 1.25;
		border-top: 1px solid var(--line);
		cursor: pointer;
	}
	.opt:first-child {
		border-top: 0;
	}
	.kind {
		font-weight: 700;
	}
	.opt:hover,
	.opt[aria-selected='true'] {
		background: var(--info-bg);
	}
</style>
