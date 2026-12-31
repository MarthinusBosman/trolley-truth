<script lang="ts">
	import { rand } from '../i18n/format.ts';
	import { tr } from '../i18n/index.svelte.ts';
	import type { Row } from '../model.ts';
	import { forSize } from '../words.ts';
	import Needs from './Needs.svelte';
	import Store from './Store.svelte';
	/** A line under the winner about another pack: almost the same size, a big one, or a small one. Like every price it says what you must do to pay it. */
	let { words, row, factor, unitLabel }: { words: string; row: Row; factor: number; unitLabel: string } = $props();
	const o = $derived(row.offers[0]!);
</script>

<a href="/product?id={row.id}" class="sheet mt-3 block px-4 py-3 leading-snug hover:bg-sunk">{words} <b>{row.name}</b>, {rand(o.each)} {forSize(row.size)} {tr().row.at} <Store id={o.store} />{#if o.needs.buy || o.needs.card}{' '}<Needs needs={o.needs} />{/if}, {rand((o.unitPrice ?? 0) * factor)} {unitLabel}.</a>
