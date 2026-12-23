<script lang="ts">
	import Icon from './Icon.svelte';
	let { value, name, onchange }: { value: number; name: string; onchange: (n: number) => void } = $props();
</script>

<div class="inline-flex items-center rounded border-[1.5px] border-edge" role="group" aria-label="How many {name}">
	<button class="grid size-11 place-items-center disabled:opacity-35" disabled={value <= 1} onclick={() => onchange(value - 1)} aria-label="One less"><Icon name="minus" size={18} /></button>
	<output class="fig w-7 text-center text-xl">{value}</output>
	<button class="grid size-11 place-items-center disabled:opacity-35" disabled={value >= 99} onclick={() => onchange(value + 1)} aria-label="One more"><Icon name="plus" size={18} /></button>
</div>
