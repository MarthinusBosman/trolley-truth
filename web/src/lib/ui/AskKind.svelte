<script lang="ts">
	import { storeName } from '../data.svelte.ts';
	import { rand } from '../i18n/format.ts';
	import { tr } from '../i18n/index.svelte.ts';
	import type { AskPrice } from '../model.ts';
	import Needs from './Needs.svelte';
	/** What stands on a button of a vague word ("fruit"): one of its kinds and the best price, with what you must do to pay it. */
	let { kind }: { kind: AskPrice } = $props();
	const o = $derived(kind.offer);
</script>

<b class="leading-tight">{kind.label}</b> <span class="text-[0.9375rem] leading-snug"><span class="whitespace-nowrap">{rand((o.unitPrice ?? 0) * kind.factor)} {kind.unitLabel}</span> <span class="text-muted">{tr().row.at} {storeName(o.store)}</span>{#if o.needs.buy || o.needs.card}{' '}<Needs needs={o.needs} />{/if}</span>
