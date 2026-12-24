/** Works out what the pages made in advance say. Pure: takes a search engine that holds the prices. Runs before the build, in scripts/pages.ts. */
import { rankBasket } from '@tt/shared/optimise';
import { addDays, median } from '@tt/shared/format';
import { unitShow } from '@tt/shared/price';
import type { BasketFile, StoreMeta } from '@tt/shared/types';
import type { Engine } from '../engine.ts';
import { AHEAD, ahead, basketOn, firstEnd, onDay, type Later } from '../later.ts';
import type { Row, RowOffer } from '../model.ts';
import type { Grocery } from './groceries.ts';
import type { GroceryMade, GroceryPage, Line, PairMade, PairPage } from './types.ts';

/** Fewer stores or products than this and "cheapest in South Africa" would be an empty claim. */
export const MIN_STORES = 3, MIN_PRODUCTS = 5;
/** A price at under half of the next cheapest product's is more often a wrong size than a bargain: left out. */
export const ODD = 0.5;
/** Two stores get a page when they sell this many of the same products and this many of the same everyday groceries. */
export const MIN_SHARED = 500, MIN_COMMON = 10;
export const NOBODY = { stores: [], cards: [] };

export const storeSlug = (name: string): string => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const good = (o: RowOffer) => o.inStock && !o.stale && o.unitPrice !== null;

function line(r: Row, o: RowOffer, factor: number): Line {
	return { id: r.id, name: r.name, store: o.store, each: o.each, buy: o.needs.buy, unitPrice: o.unitPrice! * factor, qty: r.qty!, unit: r.unit!, packs: r.packs, perKg: o.perKg, special: o.onSpecial, ...(o.until ? { until: o.until } : {}), seen: o.seen! };
}
/** The page of today, and what it says once a special on it has ended. */
export function groceryMade(g: Grocery, engine: Engine): GroceryMade | null {
	const { now, later } = ahead(engine.meta.day, (day) => groceryPage(g, engine, day), (p) => p && firstEnd([...p.stores, ...p.top, ...p.sizes].map((l) => l.until)));
	return now && { ...now, ...(later.length ? { later } : {}) };
}
/** Null when there is not enough to say. `today`: with the prices that are left on that day; without it, the day of the files. */
export function groceryPage(g: Grocery, engine: Engine, today?: string): GroceryPage | null {
	const a = engine.search(g.q, {}, today ? { ...NOBODY, today } : NOBODY, 5000);
	if (!a.winner || a.mixed) return null;
	const unit = a.winner.unit!;
	// The same everyday thing as the search and the list: no maize loaf as the cheapest brown bread.
	let rows = a.rows.filter((r) => !r.apart && !r.unsure.length && r.unit === unit && r.qty && (!g.need || g.need.test(r.name)) && !g.not?.test(r.name) && r.offers.some((o) => good(o) && o.seen));
	const best = (r: Row) => Math.min(...r.offers.filter(good).map((o) => o.unitPrice!));
	rows.sort((x, y) => best(x) - best(y));
	while (rows.length > 1 && best(rows[0]!) < best(rows[1]!) * ODD) rows = rows.slice(1);
	if (rows.length < MIN_PRODUCTS) return null;
	const middle = median(rows.map(best));
	const { factor, label } = unitShow(unit, rows.map((r) => r.qty!), a.winner.type);
	const lines = rows.flatMap((r) => r.offers.filter((o) => good(o) && o.seen).map((o) => line(r, o, factor))).sort((x, y) => x.unitPrice - y.unitPrice || x.each - y.each || x.id - y.id);
	const stores = firstOf(lines, (l) => l.store);
	if (stores.length < MIN_STORES) return null;

	// Sizes that at least three products come in; loose goods by weight have none.
	const inSize = new Map<number, Set<number>>();
	for (const l of lines) if (!l.perKg) (inSize.get(l.qty) ?? inSize.set(l.qty, new Set()).get(l.qty)!).add(l.id);
	const common = new Set([...inSize].filter(([, ids]) => ids.size >= 3).sort((x, y) => y[1].size - x[1].size).slice(0, 6).map(([q]) => q));
	// "The lowest of all sizes" has to be true: a 3 kg bag that only one shop sells still counts when it is the best buy.
	const lowest = lines.find((l) => !l.perKg);
	if (common.size > 1 && lowest) common.add(lowest.qty);
	const sizes = firstOf(lines.filter((l) => common.has(l.qty) && !l.perKg), (l) => l.qty).sort((x, y) => x.qty - y.qty);
	return {
		slug: g.slug, aisle: a.winner.aisle ?? 'Other', unitLabel: label, products: rows.length, stores, top: firstOf(lines, (l) => l.id).slice(0, 10), sizes: sizes.length > 1 ? sizes : [],
		middle: middle * factor, vat0: rows.every((r) => r.vat0)
	};
}
function firstOf<T, K>(xs: T[], key: (x: T) => K): T[] {
	const seen = new Set<K>();
	return xs.filter((x) => !seen.has(key(x)) && !!seen.add(key(x)));
}

/** Fewer products than this share leave the count of a pair: then the sentence on the page still holds, and it says of which days the prices are. */
const FEW = 0.01;
/** What the page of a pair answers: who is cheaper, for the same products and for the basics, and the everyday prices. */
const answer = (p: PairPage) => JSON.stringify([pairLead(p), basicsLead(p), p.groceries]);
/** Which store is cheaper more often; null when it is too close to call. */
export const pairLead = (p: Pick<PairPage, 'shared' | 'aCheaper' | 'bCheaper'>): 'a' | 'b' | null => (Math.abs(p.aCheaper - p.bCheaper) < p.shared * 0.05 ? null : p.aCheaper > p.bCheaper ? 'a' : 'b');
export const basicsLead = ({ basket: b }: Pick<PairPage, 'basket'>): 'a' | 'b' | null => (b && Math.abs(b.a - b.b) > Math.min(b.a, b.b) * 0.02 ? (b.a < b.b ? 'a' : 'b') : null);
/** The pages of today, and what each says once specials have ended that change its answer or its count. */
export function pairsMade(engine: Engine, groceries: GroceryMade[], basket: BasketFile | null): PairMade[] {
	const first = engine.meta.day, on = (day: string) => { engine.at(day); return pairPages(engine, groceries.flatMap((g) => onDay<GroceryPage | null>(g, g.later, day) ?? []), basket && basketOn(basket, day)); };
	const now = on(first), last = new Map(now.map((p) => [p.slug, p])), later = new Map<string, Later<PairPage | null>[]>();
	const ends = new Set(engine.items.flatMap((c) => c.offers.flatMap((o) => engine.endOf(o) ?? [])));
	for (let n = 1; n <= AHEAD; n++) {
		const from = addDays(first, n);
		if (!ends.has(addDays(from, -1))) continue;
		const then = new Map(on(from).map((p) => [p.slug, p]));
		for (const p of now) {
			const had = last.get(p.slug), is = then.get(p.slug) ?? null;
			if (!had || (is && answer(is) === answer(had) && had.shared - is.shared < had.shared * FEW)) continue;
			(later.get(p.slug) ?? later.set(p.slug, []).get(p.slug)!).push({ from, is });
			if (is) last.set(p.slug, is); else last.delete(p.slug);
		}
	}
	engine.at(first);
	return now.map((p) => ({ ...p, ...(later.has(p.slug) ? { later: later.get(p.slug)! } : {}) }));
}
export function pairPages(engine: Engine, pages: GroceryPage[], basket: BasketFile | null): PairPage[] {
	const stores = [...engine.meta.stores].filter((s) => s.ok).sort((a, b) => a.name.localeCompare(b.name));
	const rank = basket && rankBasket(basket), out: PairPage[] = [];
	const aisleOf = new Map(engine.types.map((t) => [t.slug, t.aisle]));
	for (const [i, a] of stores.entries()) for (const b of stores.slice(i + 1)) {
		const p = pair(engine, a, b, aisleOf);
		const groceries = pages.flatMap((g) => {
			const x = g.stores.find((l) => l.store === a.id), y = g.stores.find((l) => l.store === b.id);
			return x && y ? [{ slug: g.slug, unitLabel: g.unitLabel, a: x.unitPrice, b: y.unitPrice }] : [];
		});
		if (p.shared < MIN_SHARED || groceries.length < MIN_COMMON) continue;
		const ta = rank?.stores.find((s) => s.store === a.id)?.total ?? null, tb = rank?.stores.find((s) => s.store === b.id)?.total ?? null;
		out.push({ slug: `${storeSlug(a.name)}-vs-${storeSlug(b.name)}`, a: a.id, b: b.id, ...p, groceries, basket: ta && tb ? { a: ta, b: tb, things: rank!.compared.length } : null });
	}
	return out;
}
/** The same product (brand, kind, flavour and size) in both stores: what anyone pays for one. */
function pair(engine: Engine, a: StoreMeta, b: StoreMeta, aisleOf: Map<string, string>) {
	const by = new Map<string, { aisle: string; shared: number; aCheaper: number; bCheaper: number; same: number }>(), gaps: number[] = [];
	const all = { aisle: '', shared: 0, aCheaper: 0, bCheaper: 0, same: 0 };
	for (const c of engine.items) {
		const x = c.offers.find((o) => o.store === a.id), y = c.offers.find((o) => o.store === b.id);
		if (!x || !y || x.stale || y.stale || !x.inStock || !y.inStock || x.perKg !== y.perKg) continue;
		const aisle = aisleOf.get(c.type ?? '') ?? 'Other', n = by.get(aisle) ?? { aisle, shared: 0, aCheaper: 0, bCheaper: 0, same: 0 };
		by.set(aisle, n);
		for (const t of [all, n]) { t.shared++; if (x.price < y.price) t.aCheaper++; else if (y.price < x.price) t.bCheaper++; else t.same++; }
		if (x.price !== y.price) gaps.push(1 - Math.min(x.price, y.price) / Math.max(x.price, y.price));
	}
	return { shared: all.shared, aCheaper: all.aCheaper, bCheaper: all.bCheaper, same: all.same, gap: gaps.length ? median(gaps) : 0, aisles: [...by.values()].filter((n) => n.shared >= 20).sort((x, y) => y.shared - x.shared) };
}
