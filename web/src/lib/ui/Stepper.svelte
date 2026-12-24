<script lang="ts" module>
	/** The last tap on any minus, in ms. */
	let last = -1000;
</script>

<script lang="ts">
	import { tr } from '../i18n/index.svelte.ts';
	import Icon from './Icon.svelte';
	/** How many. With `onremove` the minus becomes a bin at one, so a line needs no second button. */
	let { value, name, onchange, onremove }: { value: number; name: string; onchange: (n: number) => void; onremove?: () => void } = $props();
	const bin = $derived(value <= 1 && !!onremove);
	/** Quick taps on the minus must not run on into the bin, or into the bin of the line that moves up. */
	function less(e: MouseEvent) {
		const soon = e.timeStamp - last < 400;
		last = e.timeStamp;
		if (!bin) onchange(value - 1);
		else if (!soon) onremove!();
	}
</script>

<div class="inline-flex items-center rounded border-[1.5px] border-edge" role="group" aria-label={tr().stepper.group(name)}>
	<button type="button" class="grid size-11 place-items-center disabled:opacity-35 {bin ? 'text-muted hover:text-bad' : ''}" disabled={value <= 1 && !bin} onclick={less} aria-label={bin ? tr().list.remove(name) : tr().stepper.less}><Icon name={bin ? 'bin' : 'minus'} size={18} /></button>
	<output class="fig w-7 text-center text-xl">{value}</output>
	<button type="button" class="grid size-11 place-items-center disabled:opacity-35" disabled={value >= 99} onclick={() => onchange(value + 1)} aria-label={tr().stepper.more}><Icon name="plus" size={18} /></button>
</div>
