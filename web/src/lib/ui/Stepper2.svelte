<script lang="ts">
	import Icon from './Icon.svelte';
	/** How many. With `onremove`, the minus turns into a bin at one, so a list needs no second button per line. */
	let { value, name, onchange, onremove }: { value: number; name: string; onchange: (n: number) => void; onremove?: () => void } = $props();
	const bin = $derived(value <= 1 && !!onremove);
</script>

<div class="inline-flex items-center rounded border-[1.5px] border-edge" role="group" aria-label="How many {name}">
	<button class="grid size-11 place-items-center disabled:opacity-35 {bin ? 'text-muted hover:text-bad' : ''}" disabled={value <= 1 && !onremove} onclick={() => (bin ? onremove!() : onchange(value - 1))} aria-label={bin ? `Remove ${name}` : 'One less'}><Icon name={bin ? 'bin' : 'minus'} size={18} /></button>
	<output class="fig w-6 text-center text-xl">{value}</output>
	<button class="grid size-11 place-items-center disabled:opacity-35" disabled={value >= 99} onclick={() => onchange(value + 1)} aria-label="One more"><Icon name="plus" size={18} /></button>
</div>
