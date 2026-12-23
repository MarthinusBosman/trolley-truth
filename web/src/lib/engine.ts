/**
 * The thin layer between the shared logic and the screens. Runs in the search worker; pure, so it can be tested anywhere.
 * Prices, unit prices, splits and swaps come from shared/; nothing here does its own price maths.
 */
import { rand, sizeText } from '@tt/shared/format';
import { lookup, optimise, optionsFor, type Answer as ShopAnswer, type Lookup, type Buy } from '@tt/shared/optimise';
import { lowestEach, unitPrice, unitShow, unpackRow, type CatalogItem } from '@tt/shared/price';
import { complete, makeLexicon, nameWords, parseQuery, rank, type Lexicon, type Query, type Ranked } from '@tt/shared/query';
import { bestUnit, findSwaps, sameKind } from '@tt/shared/swaps';
import type { IndexFile, ListItem, Meta, TaxonomyType, TypesFile, Unit } from '@tt/shared/types';
import type { Answer, Facet, FacetOption, Filters, ListLine, Row, RowOffer, Shopper, Standing, StapleTag, StoreBest, Suggestion, SwapRow, WantRead } from './model.ts';
import { attrLabel, nice, packSize } from './words.ts';

type Want = NonNullable<ListItem['want']>;
const usable = (o: RowOffer) => o.inStock && !o.stale;
/** Staples shown on the front page, as people would type them. */
const FRONT = ['full cream milk', 'eggs', 'brown bread', 'maize meal', 'white rice', 'white sugar', 'sunflower oil', 'chicken breasts', 'potatoes', 'toilet paper'];
/** Offered when a search finds nothing at all. */
const POPULAR = ['milk', 'bread', 'eggs', 'rice', 'chicken'];

export class Engine {
	readonly items: CatalogItem[];
	readonly types: TaxonomyType[];
	readonly look: Lookup;
	#type = new Map<string, TaxonomyType>();
	#seen = new Map<string, string | null>();
	#allStores: string[];
	#lex: Lexicon;

	constructor(index: IndexFile, types: TypesFile, readonly meta: Meta) {
		this.types = types.types;
		this.items = index.products.map((r) => unpackRow(r, meta.stores, types.types));
		this.look = lookup(this.items, types.types);
		for (const t of types.types) this.#type.set(t.slug, t);
		for (const s of meta.stores) this.#seen.set(s.id, s.lastDay);
		this.#allStores = meta.stores.map((s) => s.id);
		this.#lex = makeLexicon(types.types, new Set(this.items.map((i) => i.brand)), this.items.map((i) => i.name));
	}

	#stores(who: Shopper): string[] {
		const mine = who.stores.filter((s) => this.#allStores.includes(s));
		return mine.length ? mine : this.#allStores;
	}

	/** A product with the shopper's own prices, best first; prices we can't stand behind (old, out of stock) go last. */
	#row(c: CatalogItem, who: Shopper, only: ReadonlySet<string>): Row | null {
		const offers: RowOffer[] = [];
		for (const o of c.offers) {
			if (!only.has(o.store)) continue;
			const b = lowestEach(o, who.cards);
			offers.push({
				store: o.store, each: b.each, shelf: o.price, needs: b.needs, unitPrice: unitPrice(b.each, c.qty, c.unit, o.perKg),
				special: o.special, stale: o.stale, inStock: o.inStock, perKg: o.perKg, seen: this.#seen.get(o.store) ?? null
			});
		}
		if (!offers.length) return null;
		const rate = (o: RowOffer) => o.unitPrice ?? o.each;
		offers.sort((a, b) => Number(usable(b)) - Number(usable(a)) || rate(a) - rate(b));
		const t = c.type ? this.#type.get(c.type) : undefined;
		return {
			id: c.id, name: c.name, brand: c.brand, type: c.type, typeName: t?.name ?? null, aisle: t?.aisle ?? null, vat0: !!c.vat0, attrs: c.attrs, variant: c.variant,
			qty: c.qty, unit: c.unit, packs: c.packs, size: this.#size(c.qty, c.unit, c.packs), offers, unsure: []
		};
	}
	#size(qty: number | null, unit: Unit | null, packs: number): string {
		const s = sizeText(qty, unit, packs);
		return packSize(s, unit);
	}

	rowsById(ids: number[], who: Shopper): Row[] {
		const only = new Set(this.#stores(who));
		return ids.flatMap((id) => {
			const c = this.look.byId.get(id);
			const r = c && this.#row(c, who, only);
			return r ? [r] : [];
		});
	}

	search(q: string, filters: Filters, who: Shopper, limit = 40): Answer {
		const t0 = performance.now();
		const { read, found } = this.#look(q);
		const mine = new Set(this.#stores(who));
		const all: Row[] = [];
		/** 0 = exactly what was asked, 1 = the right thing in another size, 2 = we are not sure it is the right thing. */
		const fit = new Map<number, 0 | 1 | 2>();
		/** Only a brand or a word in the name: all kinds of things, so "cheapest per kg" would mean nothing. */
		const mixed = !read.types.length && new Set(found.map((f) => f.product.type)).size > 1;
		for (const f of found) {
			const r = this.#row(f.product, who, mine);
			if (!r) continue;
			r.unsure = f.unsure.map(nice);
			if (r.unit && mixed) r.show = unitShow(r.unit, [r.qty ?? 0], r.type);
			fit.set(r.id, f.exact ? 0 : f.unsure.length || f.score < 60 ? 2 : 1);
			all.push(r);
		}
		const passes = (r: Row, skip?: string) => {
			for (const [key, want] of Object.entries(filters)) {
				if (!want.length || key === skip || key === 'sort' || key === 'store') continue;
				if (!want.includes(this.#facetValue(r, key) ?? '')) return false;
			}
			return true;
		};
		const storeSet = filters.store?.length ? new Set(filters.store.filter((s) => mine.has(s))) : mine;
		const inStores = (r: Row): Row | null => {
			if (storeSet === mine) return r;
			const offers = r.offers.filter((o) => storeSet.has(o.store));
			return offers.length ? { ...r, offers } : null;
		};
		const rows = all.filter((r) => passes(r)).flatMap((r) => inStores(r) ?? []);
		const units = rows.map((r) => r.unit).filter((u): u is Unit => !!u);
		const main = mode(units);
		// One unit per list: litres can't be ranked against kilograms.
		const comparable = (r: Row) => r.unit === main && r.offers[0]!.unitPrice !== null;
		const good = (r: Row) => comparable(r) && usable(r.offers[0]!);
		const byShelf = filters.sort?.[0] === 'shelf';
		const rate = (r: Row) => (byShelf ? r.offers[0]!.each : (r.offers[0]!.unitPrice ?? Infinity));
		// What was asked first, then other sizes, then what we can't vouch for. Price decides inside each group.
		const tier = (r: Row) => (good(r) ? fit.get(r.id)! : comparable(r) ? 3 : 4);
		if (mixed) rows.sort((a, b) => Number(usable(b.offers[0]!)) - Number(usable(a.offers[0]!)) || (byShelf ? rate(a) - rate(b) : (a.typeName ?? '~').localeCompare(b.typeName ?? '~') || a.offers[0]!.each - b.offers[0]!.each));
		else rows.sort((a, b) => tier(a) - tier(b) || rate(a) - rate(b) || a.id - b.id);
		for (const r of rows) if (r.unit && r.unit !== main) r.show = unitShow(r.unit, [r.qty ?? 0], r.type);
		const type = mode(rows.map((r) => r.type ?? '')) || null;
		const show = main ? unitShow(main, rows.filter(good).map((r) => r.qty ?? 0), type) : { factor: 1, label: '' };
		const ranked = byShelf ? [...rows].sort((a, b) => tier(a) - tier(b) || a.offers[0]!.unitPrice! - b.offers[0]!.unitPrice!) : rows;
		// Never call something the cheapest when we are not sure it is what was asked.
		const sure = mixed ? [] : ranked.filter((r) => good(r) && fit.get(r.id)! < 2);
		const winner = sure[0] ?? null;
		const otherSize = winner && read.qty && fit.get(winner.id) === 1 ? sizeText(read.qty, read.unit) : null;
		return {
			q, reading: this.#title(read), otherSize, kinds: new Set(rows.map((r) => r.type)).size, mixed, unitLabel: show.label, factor: show.factor, winner, small: winner && this.#smallPack(sure.filter((r) => !read.qty || fit.get(r.id) === 0), winner, !!read.qty),
			stores: winner ? perStore(sure.filter((r) => fit.get(r.id) === fit.get(winner.id))) : [],
			rows: rows.slice(0, limit), total: rows.length, facets: this.#facets(all, main, passes, inStores, filters, mine),
			tryThese: rows.length ? [] : this.#near(q), ms: Math.round((performance.now() - t0) * 10) / 10
		};
	}

	/**
	 * Cheapest per unit among single packs of at most half of what the winner makes you buy. Null when the winner already is an
	 * everyday amount (no bigger than the middle size sold), or when a size was asked for and one pack of it wins.
	 */
	#smallPack(rows: Row[], winner: Row, sized: boolean): Row | null {
		const w = winner.offers[0]!;
		const bought = (winner.qty ?? 0) * (w.needs.buy ?? 1);
		if (w.perKg || !bought) return null;
		const sizes = rows.map((r) => r.qty ?? 0).filter((n) => n > 0).sort((a, b) => a - b);
		if (sized ? !w.needs.buy : bought <= sizes[sizes.length >> 1]!) return null;
		for (const r of rows) {
			if (!r.qty || r.qty > bought / 2 || r.packs > 1) continue;
			const single = r.offers.filter((o) => usable(o) && !o.needs.buy);
			if (!single.length) continue;
			// Twice the price per kilogram is no small everyday pack but something else (a gluten-free half loaf).
			return (single[0]!.unitPrice ?? Infinity) <= 2 * (w.unitPrice ?? 0) ? { ...r, offers: single } : null;
		}
		return null;
	}

	#facetValue(r: Row, key: string): string | null {
		if (key === 'type') return r.type;
		if (key === 'brand') return r.brand;
		if (key === 'size') return r.qty && r.unit ? `${r.qty}${r.unit}` : null;
		return key.startsWith('a.') ? (r.attrs[key.slice(2)] ?? null) : null;
	}
	#facets(all: Row[], main: Unit | undefined, passes: (r: Row, skip?: string) => boolean, inStores: (r: Row) => Row | null, filters: Filters, mine: Set<string>): Facet[] {
		const keys = new Set<string>(['type']);
		const said = new Map<string, number>();
		for (const r of all) for (const k of Object.keys(r.attrs)) said.set(k, (said.get(k) ?? 0) + 1);
		// Only what most of the list has: "ply" helps for toilet paper, not for everything of one brand.
		for (const [k, n] of [...said].sort((a, b) => b[1] - a[1]).slice(0, 4)) if (n >= all.length * 0.35) keys.add(`a.${k}`);
		keys.add('size').add('brand');
		const out: Facet[] = [];
		for (const key of keys) {
			const count = new Map<string, FacetOption & { order: number }>();
			for (const r of all) {
				const v = this.#facetValue(r, key);
				if (v === null || (key === 'size' && r.unit !== main)) continue;
				let o = count.get(v);
				if (!o) {
					const label = key === 'type' ? (r.typeName ?? v) : key === 'brand' ? v : key === 'size' ? packSize(sizeText(r.qty, r.unit), r.unit).replace(/^[op]/, (c) => c.toUpperCase()) : nice(v);
					o = { value: v, label, count: 0, order: key === 'size' ? (r.qty ?? 0) : 0 };
					count.set(v, o);
				}
				if (passes(r, key) && inStores(r)) o.count++;
			}
			const on = filters[key] ?? [];
			if (count.size < 2 && !on.length) continue;
			const options = [...count.values()]
				.filter((o) => o.count > 0 || on.includes(o.value))
				.sort((a, b) => (key === 'size' ? a.order - b.order : b.count - a.count || a.label.localeCompare(b.label)))
				.map(({ value, label, count: n }) => ({ value, label, count: n }));
			const label = key === 'type' ? 'Product' : key === 'size' ? 'Size' : key === 'brand' ? 'Brand' : attrLabel(key.slice(2));
			if (options.length) out.push({ key, label, options });
		}
		const stores = new Map<string, number>();
		for (const r of all) if (passes(r)) for (const o of r.offers) stores.set(o.store, (stores.get(o.store) ?? 0) + 1);
		const options = this.meta.stores.filter((s) => mine.has(s.id) && stores.has(s.id)).map((s) => ({ value: s.id, label: s.name, count: stores.get(s.id)! }));
		if (options.length > 1 || filters.store?.length) out.push({ key: 'store', label: 'Store', options });
		return out;
	}

	/** Reads the text and finds what it means. Half a word ("mil") counts as the kind it is the start of. */
	#look(text: string): { read: Query; found: Ranked<CatalogItem>[] } {
		const read = parseQuery(text, this.#lex);
		const among = (types: string[]) => types.flatMap((t) => this.look.byType.get(t) ?? []);
		let found = rank(read, read.types.length ? among(read.types) : this.items, this.#lex);
		if (!found.length && !read.types.length) {
			const [first] = complete(text, this.#lex, 1);
			if (first) {
				const half: Query = { ...read, types: [first.slug], left: [], brand: null };
				const more = rank(half, among(half.types), this.#lex);
				if (more.length) return { read: half, found: more };
			}
		}
		// A brand name that is also a word in the search can leave nothing: try without it.
		if (!found.length && read.brand && read.types.length) found = rank({ ...read, brand: null }, among(read.types), this.#lex);
		return { read, found };
	}
	/** Heading for the results: what we understood, or null when it is only words in a name. */
	#title(q: Query): string | null {
		const t = this.#type.get(q.types[0] ?? '');
		if (!t) return null;
		if (q.types.length > 1) return q.corrected ? q.types.slice(0, 2).map((x) => this.#type.get(x)!.name).join(', ') : nice(q.text.trim());
		return describe(t, this.#attrsFor(t, q.attrs), [q.brand, ...q.left.filter((w) => !t.name.toLowerCase().includes(w))].filter(Boolean).join(' '), q.qty, q.unit);
	}
	#attrsFor(t: TaxonomyType, attrs: Record<string, string>): Record<string, string> {
		return Object.fromEntries(Object.entries(attrs).filter(([k, v]) => t.attrs[k]?.values.includes(v)));
	}
	#near(text: string): string[] {
		const names = text.split(/\s+/).filter((w) => w.length > 2).flatMap((w) => complete(w.slice(0, Math.max(3, w.length - 2)), this.#lex, 3).filter((c) => this.look.byType.has(c.slug)).map((c) => c.name));
		return [...new Set([...names, ...POPULAR.map(nice)])].slice(0, 6);
	}

	/** The kinds a text can mean, as something to put on the list ("any brand"). */
	#wants(read: Query, text: string): Want[] {
		const kinds = read.types.length ? read.types : read.left.length && !read.brand ? complete(text, this.#lex, 3).map((c) => c.slug) : [];
		return kinds.flatMap((slug) => {
			const t = this.#type.get(slug), stock = this.look.byType.get(slug);
			if (!t || !stock) return [];
			const attrs = this.#attrsFor(t, read.attrs);
			const want: Want = { text: '', type: slug, attrs };
			if (read.types.length && read.left.length) {
				// "strawberry" must be a flavour we know for this kind, otherwise "any brand" would promise the wrong thing.
				if (!stock.some((c) => read.left.every((w) => nameWords(c).has(w)))) return [];
				want.words = read.left;
			}
			if (read.brand) want.brand = read.brand;
			if (read.qty && read.unit) Object.assign(want, { qty: read.qty, unit: read.unit });
			want.text = describe(t, attrs, [want.brand, ...(want.words ?? []).filter((w) => !t.name.toLowerCase().includes(w))].filter(Boolean).join(' '), want.qty, want.unit);
			return [want];
		});
	}
	/** Suggestions while typing on the list page: the kind first ("any brand"), then exact products. */
	suggest(text: string, who: Shopper, limit = 7): Suggestion[] {
		if (text.trim().length < 2) return [];
		const { read, found } = this.#look(text);
		const count = Math.min(99, read.count);
		const out: Suggestion[] = this.#wants(read, text).slice(0, 3).map((want) => ({ kind: 'want', text: want.text, want, count, note: want.brand ? 'Any size' : 'Any brand' }));
		for (const s of out) if (s.kind === 'want' && s.want.brand && s.want.qty) s.note = 'This brand';
		const only = new Set(this.#stores(who));
		for (const f of found.slice(0, 60)) {
			if (out.length >= limit) break;
			const r = this.#row(f.product, who, only);
			if (r) out.push({ kind: 'product', text: r.name, id: r.id, count, note: `from ${rand(r.offers[0]!.each)}` });
		}
		return out;
	}
	/** "milk 2L x3" -> 3 of any milk, 2 l; a text that only fits one product's name -> that product. Null when we know neither. */
	readWant(text: string): WantRead | null {
		const { read, found } = this.#look(text);
		const count = Math.min(99, read.count), want = this.#wants(read, text)[0];
		if (want) return { want, count, label: want.text };
		const sure = read.left.length ? found.filter((f) => f.score >= 100)[0]?.product : undefined;
		return sure ? { productId: sure.id, count, label: sure.name } : null;
	}

	listLines(items: ListItem[], who: Shopper): ListLine[] {
		const trip = { stores: this.#stores(who), cards: who.cards, tripCost: 0 };
		return items.map((it) => {
			const o = optionsFor(it, this.look, trip);
			let pick: Buy | null = null;
			for (const p of o.at.values()) if (!pick || p.cost < pick.cost) pick = p;
			const c = it.productId !== undefined ? this.look.byId.get(it.productId) : undefined;
			const t = this.#type.get(c?.type ?? it.want?.type ?? '');
			const got = pick && this.look.byId.get(pick.productId);
			return {
				key: it.key, known: !!c, title: c?.name ?? it.want?.text ?? o.text, detail: o.assumed ? `we took ${o.assumed}` : '', aisle: t?.aisle ?? 'Other', vat0: !!(c ?? got)?.vat0,
				any: c && t ? this.#anyBrand(c, t) : null, pick, size: got ? this.#size(got.qty, got.unit, got.packs) : ''
			};
		});
	}
	#anyBrand(c: CatalogItem, t: TaxonomyType): Want {
		const attrs = Object.fromEntries(t.keyAttrs.flatMap((k) => (c.attrs[k] ? [[k, c.attrs[k]!]] : [])));
		const want: Want = { text: describe(t, attrs, c.variant, c.qty, c.unit), type: t.slug, attrs };
		if (c.variant) want.variant = c.variant;
		if (c.qty && c.unit) Object.assign(want, { qty: c.qty, unit: c.unit });
		return want;
	}

	plan(items: ListItem[], who: Shopper, tripCost: number): ShopAnswer {
		return optimise(items, this.look, { stores: this.#stores(who), cards: who.cards, tripCost });
	}

	swaps(id: number, who: Shopper): SwapRow[] {
		const c = this.look.byId.get(id);
		if (!c?.type) return [];
		const stores = this.#stores(who);
		const only = new Set(stores);
		return findSwaps(c, this.look.byType.get(c.type) ?? [], this.#type.get(c.type), { stores, cards: who.cards, limit: 4 }).flatMap((s) => {
			const row = this.#row(s.item, who, only);
			return row ? [{ row, save: s.saving, otherVariant: s.otherVariant }] : [];
		});
	}

	/** Is this a good price today? Needs no history: it counts how many of the same kind cost less per litre, kilogram or item. */
	standing(id: number, who: Shopper): Standing | null {
		const c = this.look.byId.get(id), t = this.#type.get(c?.type ?? '');
		if (!c?.unit || !t || t.loose) return null;
		const kin = this.look.byType.get(t.slug) ?? [];
		// When the title leaves out what other titles do say (the fat of a milk), a place in the row would mean nothing.
		// What most titles leave out (lactose) is the ordinary kind.
		if (t.keyAttrs.some((k) => !c.attrs[k] && kin.filter((x) => x.attrs[k]).length * 2 >= kin.length)) return null;
		const trip = { stores: this.#stores(who), cards: who.cards }, own = bestUnit(c, trip);
		if (!own) return null;
		const all = kin.flatMap((x) => { const b = x.unit === c.unit && sameKind(c, x, t) ? bestUnit(x, trip) : null; return b ? [{ x, b }] : []; });
		if (all.length < 5) return null;
		all.sort((a, b) => a.b.unitPrice - b.b.unitPrice || a.x.id - b.x.id);
		const top = all[0]!, row = this.#row(top.x, who, new Set([top.b.offer.store]))!;
		const show = unitShow(c.unit, all.map((a) => a.x.qty ?? 0), t.slug);
		const what = describe(t, Object.fromEntries(t.keyAttrs.flatMap((k) => (c.attrs[k] ? [[k, c.attrs[k]!]] : []))));
		return { cheaper: all.filter((a) => a.b.unitPrice < own.unitPrice - 0.5).length, of: all.length, what: what[0]!.toLowerCase() + what.slice(1), unitLabel: show.label, factor: show.factor, best: { id: row.id, name: row.name, size: row.size, offer: row.offers[0]! } };
	}

	/**
	 * Reads a slice of the product names ahead of time, so the first search on words alone is quick too.
	 * Returns where to go on, or null when done.
	 */
	warm(from: number, n = 1500): number | null {
		rank({ ...parseQuery('', this.#lex), left: ['~'] }, this.items.slice(from, from + n));
		return from + n < this.items.length ? from + n : null;
	}
	aisles(): Record<string, string> {
		return Object.fromEntries(this.types.map((t) => [t.slug, t.aisle]));
	}

	/** Today's best unit price for everyday things, for the front page. */
	staples(who: Shopper): StapleTag[] {
		return FRONT.flatMap((q) => {
			const a = this.search(q, {}, who, 1);
			const u = a.winner?.offers[0]?.unitPrice;
			return a.winner && u && a.reading ? [{ q, name: nice(q), unitLabel: a.unitLabel, unitPrice: u * a.factor, factor: a.factor, stores: a.stores, row: a.winner }] : [];
		});
	}
}

/** The cheapest usable offer at every store. Over twice the best price is not the same thing any more (puffed rice, lactose-free milk): such a store is left out. */
function perStore(rows: Row[]): StoreBest[] {
	const best = new Map<string, StoreBest>();
	for (const r of rows) for (const o of r.offers) {
		if (!usable(o) || o.unitPrice === null) continue;
		const b = best.get(o.store);
		if (!b || o.unitPrice < b.offer.unitPrice!) best.set(o.store, { id: r.id, name: r.name, size: r.size, offer: o });
	}
	const all = [...best.values()].sort((a, b) => a.offer.unitPrice! - b.offer.unitPrice!);
	return all.filter((s) => s.offer.unitPrice! <= 2 * all[0]!.offer.unitPrice!);
}
export function describe(t: TaxonomyType, attrs: Record<string, string>, variant?: string | null, qty?: number | null, unit?: Unit | null): string {
	// "full cream milk", but "nappies, nappy size 4".
	const pairs = Object.entries(attrs), plain = pairs.filter(([, v]) => !/^\d/.test(v)).map(([, v]) => v.replace(/-/g, ' '));
	const numbers = pairs.filter(([, v]) => /^\d+$/.test(v)).map(([k, v]) => `${attrLabel(k).toLowerCase()} ${v}`), counted = pairs.filter(([, v]) => /^\d+\D/.test(v)).map(([, v]) => v.replace(/-/g, ' '));
	// "Toilet cleaner", not "liquid toilet cleaner and blocks cleaner": a word the name has already is not said twice.
	const name = t.name.toLowerCase(), fresh = (v: string) => !v.toLowerCase().split(' ').every((w) => name.includes(w.slice(0, 5)));
	const words = [...counted, ...plain.filter(fresh), variant ?? '', name].filter(Boolean).join(' ');
	return [nice(words), ...numbers, packSize(sizeText(qty, unit), unit ?? null)].filter(Boolean).join(', ');
}
function mode<T>(xs: T[]): T | undefined {
	const n = new Map<T, number>();
	for (const x of xs) n.set(x, (n.get(x) ?? 0) + 1);
	let best: T | undefined, top = 0;
	for (const [x, c] of n) if (c > top) [best, top] = [x, c];
	return best;
}
