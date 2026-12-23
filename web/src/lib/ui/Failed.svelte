<script lang="ts">
	import type { Strings } from '../i18n/en.ts';
	import { tr } from '../i18n/index.svelte.ts';
	import { data, refresh } from '../data.svelte.ts';
	import Icon from './Icon.svelte';
	let { what = 'prices', again = refresh }: { what?: Exclude<keyof Strings['failed'], 'wrong' | 'offline' | 'again'>; again?: () => void } = $props();
</script>

<div class="sheet flex flex-col items-start gap-3 p-5" role="alert">
	<Icon name="offline" size={32} />
	<h2>{tr().failed[what]}</h2>
	<p class="text-muted">
		{data.online ? tr().failed.wrong : tr().failed.offline}
	</p>
	<button class="btn btn-main" onclick={again}>{tr().failed.again}</button>
</div>
