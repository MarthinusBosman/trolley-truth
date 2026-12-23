<script lang="ts">
	import { ICONS, type IconName } from './icons.ts';
	let { name, size = 22, class: cls = '' }: { name: IconName; size?: number; class?: string } = $props();
</script>

<svg class="shrink-0 {cls}" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width={name === 'pet' ? 2.6 : 2} stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
	<path d={ICONS[name]} />
</svg>
