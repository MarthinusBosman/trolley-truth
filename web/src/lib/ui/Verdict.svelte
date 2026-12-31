<script lang="ts" module>
	import type { Label } from '../verdict.ts';
	import { tr } from '../i18n/index.svelte.ts';
	import type { IconName } from './icons.ts';
	/** Name and help follow the language in use. */
	const words = (v: Label) => ({ get name() { return tr().verdicts[v].name; }, get help() { return tr().verdicts[v].help; } });
	const make = (v: Label, icon: IconName, tone: string) => Object.assign(words(v), { icon, tone });
	export const VERDICTS: Record<Label, { readonly name: string; readonly help: string; icon: IconName; tone: string }> = {
		genuine: make('genuine', 'tick', 'bg-good-bg text-good'),
		fake: make('fake', 'cross', 'bg-bad-bg text-bad'),
		weak: make('weak', 'wave', 'bg-warn-bg text-warn'),
		beaten: make('beaten', 'out', 'bg-info-bg text-info'),
		watching: make('watching', 'clock', 'bg-sunk text-ink'),
		none: make('none', 'minus', 'bg-sunk text-ink')
	};
</script>

<script lang="ts">
	import Icon from './Icon.svelte';
	let { label }: { label: Label } = $props();
	const v = $derived(VERDICTS[label]);
</script>

<span class="inline-flex items-center gap-1 rounded-[3px] px-1.5 py-0.5 text-sm font-bold whitespace-nowrap {v.tone}"><Icon name={v.icon} size={15} />{v.name}</span>
