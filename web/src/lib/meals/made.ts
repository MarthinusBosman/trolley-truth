/** What scripts/pages.ts works out for the page of every recipe: the price today and where it comes from. Pure; runs before a build. Money in cents. */
import { foodOf, needsOf, Till, usualCupboard, type FoodValue } from '@tt/shared/meals/price';
import type { MealsFile, Recipe } from '@tt/shared/meals/types';
import { addDays } from '@tt/shared/format';
import { AHEAD, mealsOn, type Later } from '../later.ts';
import { usualBill } from '@tt/shared/meals/usual';
import type { UsualFile } from '@tt/shared/types';

export interface PackLine {
	/** Product number, for the link into the app. */
	id: number;
	name: string;
	/** Ingredient key. */
	key: string;
	/** Packs to buy; 0 for goods by weight, then `grams` says how much. */
	n: number;
	grams: number | null;
	/** Price per kilogram, for goods by weight. */
	perKg: number | null;
	cost: number;
	/** The label gives no size and we used a careful guess. */
	guess: boolean;
}
export interface RecipePrice {
	store: string;
	serving: number;
	/** Everything that goes into the food. */
	used: number;
	/** Whole packs, without what most kitchens have. */
	till: number;
	/** What the things most kitchens have would cost on top. */
	cupboard: number;
	/** Keys of those things. */
	home: string[];
	/** Cents per ingredient that go into the food. */
	parts: Record<string, number>;
	lines: PackLine[];
	/** Every store that has it all, cheapest first. */
	stores: { store: string; till: number }[];
	/** First and last day these prices were seen. */
	from: string;
	to: string;
	/** What a serving usually costs, and the first day we watched. Left out while there are fewer than 21 days of prices. */
	usual?: { serving: number; from: string };
}
export interface RecipeMade { id: string; price: RecipePrice | null; food: FoodValue | null; /** The price once a special in it has ended; null when no store has everything then. */ later?: Later<RecipePrice | null>[] }

/** What every recipe costs today, and what on the days after a special ends. */
export function recipesAhead(recipes: readonly Recipe[], file: MealsFile | null, stores: readonly string[], usuals: UsualFile | null = null): RecipeMade[] {
	const now = recipesMade(recipes, file, stores, usuals);
	if (!file) return now;
	const ends = new Set(file.ingredients.flatMap((i) => [i.packs, i.later ?? {}].flatMap((x) => Object.values(x).flat().flatMap((p) => p.ends ?? []))));
	const last = now.map((m) => JSON.stringify(m.price)), later = now.map((): Later<RecipePrice | null>[] => []);
	for (let n = 1; n <= AHEAD; n++) {
		const from = addDays(file.day, n);
		if (ends.has(addDays(from, -1))) recipesMade(recipes, mealsOn(file, from), stores, usuals).forEach((m, i) => { const s = JSON.stringify(m.price); if (s !== last[i]) later[i]!.push({ from, is: m.price }); last[i] = s; });
	}
	return now.map((m, i) => ({ ...m, ...(later[i]!.length ? { later: later[i]! } : {}) }));
}

/**
 * For someone without cards, with the usual cupboard, for as many people as the recipe is written for. A recipe that no store has everything
 * for today keeps its page, without a price: people have the address, and tomorrow there may be hake again.
 * `usuals` is data/usual.json, once it is there.
 */
export function recipesMade(recipes: readonly Recipe[], file: MealsFile | null, stores: readonly string[], usuals: UsualFile | null = null): RecipeMade[] {
	if (!file) return recipes.map((r) => ({ id: r.id, price: null, food: null }));
	const have = usualCupboard(file.ingredients), t = new Till(file.ingredients, { stores, cards: [], have });
	return recipes.map((r) => {
		const all = t.bills(needsOf(r)).filter((b) => !b.missing.length), b = all[0], food = foodOf(r, t.by);
		if (!b) return { id: r.id, price: null, food };
		const lines = b.buys.flatMap((x) => x.lines.map((l): PackLine => ({ id: l.pack.id, name: l.pack.name, key: x.key, n: l.n, grams: l.grams, perKg: l.grams == null ? null : l.pack.price, cost: l.cost, guess: !!l.pack.guess })));
		const seen = b.buys.concat(b.home).flatMap((x) => x.lines.map((l) => l.pack.seen)).sort();
		const usual = usualBill(b, t.by, usuals);
		return {
			id: r.id, food,
			price: {
				store: b.store, serving: Math.round(b.used / r.serves), used: Math.round(b.used), till: b.till, cupboard: b.cupboard, home: b.home.map((x) => x.key), lines,
				parts: Object.fromEntries([...b.buys, ...b.home].map((x) => [x.key, Math.round(x.used)])), stores: all.map((x) => ({ store: x.store, till: x.till })), from: seen[0]!, to: seen.at(-1)!,
				...(usual ? { usual: { serving: Math.round(usual.usual / r.serves), from: usual.from } } : {})
			}
		};
	});
}
