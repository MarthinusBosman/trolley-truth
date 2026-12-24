/** What the meals pages share: the priced file, the people at the table and what is in the cupboard. Kept on this device only. */
import { browser } from '$app/env';
import { foodOf, needsOf, Till, usualCupboard, type Bill, type FoodValue } from '@tt/shared/meals/price';
import type { Filter } from '@tt/shared/meals/sort';
import type { MealIngredient, MealsFile, Recipe } from '@tt/shared/meals/types';
import type { OwnName } from '@tt/shared/meals/text';
import { data, meals } from '../data.svelte.ts';
import { tr } from '../i18n/index.svelte.ts';
import { mine } from '../store.svelte.ts';

export type KindPick = 'supper' | 'lunchbox' | 'breakfast' | 'side' | 'all';
export type Sort = 'serving' | 'till' | 'time' | 'protein';
interface Saved {
	people: number;
	days: number;
	/** Rands. */
	budget: number;
	/** Cupboard things the shopper said something about: true = has it, false = must buy it. */
	cupboard: Record<string, boolean>;
	/** The week as it was last planned. */
	plan: string[];
}
const num = (v: unknown, lo: number, hi: number, other: number) => (typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi ? Math.round(v) : other);
function clean(v: unknown): Saved {
	const o = (typeof v === 'object' && v !== null ? v : {}) as Record<string, unknown>;
	const cup = typeof o.cupboard === 'object' && o.cupboard !== null ? Object.entries(o.cupboard).filter((e): e is [string, boolean] => typeof e[1] === 'boolean' && e[0].length < 40).slice(0, 80) : [];
	return { people: num(o.people, 1, 12, 4), days: num(o.days, 2, 7, 5), budget: num(o.budget, 0, 20_000, 700), cupboard: Object.fromEntries(cup), plan: Array.isArray(o.plan) ? o.plan.filter((x): x is string => typeof x === 'string' && x.length < 60).slice(0, 7) : [] };
}
function read(): Saved {
	if (!browser) return clean(null);
	try { return clean(JSON.parse(localStorage.getItem('tt.meals') ?? 'null')); } catch { return clean(null); }
}

export interface Dish { recipe: Recipe; /** Best store first. */ bills: Bill[]; best: Bill | null; /** Cents for one serving. */ serving: number | null; food: FoodValue | null }

class Kitchen {
	file = $state.raw<MealsFile | null>(null);
	failed = $state(false);
	saved = $state<Saved>(read());
	/** Fresh things in the fridge today. Not saved: next week they are gone. */
	fridge = $state<string[]>([]);
	// How the list of meals was left, so that it is the same after looking at one.
	filters = $state<Filter[]>([]);
	kind = $state<KindPick>('supper');
	sort = $state<Sort>('serving');
	words = $state('');
	limit = $state(24);
	/** Afrikaans names of the ingredients, so that the search finds them on an English page too. Fetched when the list of meals opens. */
	#af = $state.raw<Record<string, OwnName>>({});
	other = (key: string): string => (tr().meals.cook?.names ?? this.#af)[key]?.name ?? '';
	loadNames() { import('../i18n/ingredients.af.ts').then((m) => { this.#af = m.ingredients; }, () => { /* the English names still work */ }); }

	by = $derived(new Map<string, MealIngredient>((this.file?.ingredients ?? []).map((i) => [i.key, i])));
	stores = $derived(data.stores.filter((s) => s.ok && (!mine.prefs.stores.length || mine.prefs.stores.includes(s.id))).map((s) => s.id));
	have = $derived.by(() => {
		const h = usualCupboard(this.file?.ingredients ?? []);
		for (const [k, on] of Object.entries(this.saved.cupboard)) if (on) h.add(k); else h.delete(k);
		for (const k of this.fridge) h.add(k);
		return h;
	});
	till = $derived(new Till(this.file?.ingredients ?? [], { stores: this.stores, cards: [...mine.prefs.cards], have: this.have }));
	dishes = $derived((this.file?.recipes ?? []).map((r) => this.dish(r)));

	dish(recipe: Recipe): Dish {
		const people = this.saved.people, bills = this.till.bills(needsOf(recipe, people)), best = bills[0] && !bills[0].missing.length ? bills[0] : null;
		return { recipe, bills, best, serving: best ? best.used / people : null, food: foodOf(recipe, this.by) };
	}
	/** Its name in the language of the page. */
	name = (r: Recipe): string => tr().meals.recipe(r).name;
	recipe = (id: string): Recipe | null => this.file?.recipes.find((r) => r.id === id) ?? null;
	load() {
		meals().then((f) => { this.file = f; this.failed = false; }, () => (this.failed = !this.file));
	}
	/** Something may have changed in another tab, or everything was deleted under Stores. */
	reread() { this.saved = read(); }
	save(change: Partial<Saved>) {
		this.saved = { ...this.saved, ...change };
		try { localStorage.setItem('tt.meals', JSON.stringify(this.saved)); } catch { /* private window: it works, it is just not kept */ }
	}
	/** Cupboard things are remembered, fresh things only for now. */
	setHave(key: string, on: boolean) {
		if (this.by.get(key)?.cupboard) this.save({ cupboard: { ...this.saved.cupboard, [key]: on } });
		else this.fridge = on ? [...this.fridge.filter((k) => k !== key), key] : this.fridge.filter((k) => k !== key);
	}
}
export const kitchen = new Kitchen();
