<script lang="ts">
	import Stepper from '../ui/Stepper.svelte';
	import { kitchen } from './kitchen.svelte.ts';
</script>

<div class="flex items-center gap-3"><span class="font-bold">People</span><Stepper value={kitchen.saved.people} name="people" onchange={(n) => kitchen.save({ people: Math.max(1, Math.min(12, n)) })} /></div>
