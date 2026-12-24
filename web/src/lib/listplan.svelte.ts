/** The prices for the whole list, asked once and used by every part of the list page. */
import type { ListItem } from '@tt/shared/types';
import { data, listLines, plan, shopper } from './data.svelte.ts';
import type { Buy, ListLine, ShopAnswer } from './model.ts';
import { mine } from './store.svelte.ts';

export class ListPlan {
	lines = $state.raw<ListLine[]>([]);
	answer = $state.raw<ShopAnswer | null>(null);
	/** What is on the screen does not belong to this list yet. */
	busy = $state(true);
	broken = $state(false);
	/** Nothing to add up with, and nothing on its way. */
	failed = $derived(this.broken || (this.busy && data.status === 'failed'));
	best = $derived(this.answer?.best ?? null);
	line = $derived(new Map(this.lines.map((l) => [l.key, l])));
	/** What to buy at the cheapest store, by line of the list. */
	atBest = $derived(new Map<string, Buy>(this.best?.picks.map((p) => [p.key, p]) ?? []));
}

/** Call it while the page is being set up: it asks again when the list, the stores, the cards or the prices change. */
export function listPlan(): ListPlan {
	const p = new ListPlan();
	let asked = 0;
	// A tick or another name changes no price, so it asks nothing.
	const what = $derived(JSON.stringify(mine.items.map(({ key, productId, want, count }) => ({ key, productId, want, count }))));
	$effect(() => {
		const items = JSON.parse(what) as ListItem[], who = shopper(), cost = mine.prefs.tripCost;
		const n = ++asked;
		p.busy = items.length > 0;
		p.broken = false;
		if (!data.build || !items.length) return;
		// Only the answer to the last question counts: an earlier one can come in later.
		Promise.all([listLines(items, who), plan(items, who, cost)]).then(([lines, answer]) => {
			if (n !== asked) return;
			Object.assign(p, { lines, answer, busy: false });
			mine.rename(lines.filter((l) => l.known));
		}, () => { if (n === asked) Object.assign(p, { busy: false, broken: true }); });
	});
	return p;
}
