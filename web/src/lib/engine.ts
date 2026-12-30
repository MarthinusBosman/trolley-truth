/**
 * The thin layer between the shared logic and the screens. Runs in the search worker; pure, so it can be tested anywhere.
 * Prices, unit prices, splits and swaps come from shared/; nothing here does its own price maths.
 */
import { wordsNow } from './i18n/now.ts';
import { attrLabel, decimals, packSize, rand, sizeText, thingName, typeName, unitName, unitShow, unsureNote, valueName, valueWord } from './i18n/format.ts';
import { bestBuy, lookup, optimise, optionsFor, type Answer as ShopAnswer, type Lookup } from '@tt/shared/optimise';
import { lowestEach, unitPrice, unpackPrice, unpackRow, type CatalogItem, type CatalogOffer } from '@tt/shared/price';
import { addDays, daysBetween } from '@tt/shared/format';
import { complete, elsewhere, headOf, makeLexicon, nameWords, parseQuery, rank, saysAll, settle, type Lexicon, type Query, type Ranked } from '@tt/shared/query';
import { ALONE, alsoSaid, bare, DESCRIBES, halves, INSTEAD, PROPER, says, SOFT, sound, SOUNDS } from '@tt/shared/search-words';
import { distance, fold, foldAll } from '@tt/shared/words';
import { bestUnit, findSwaps, sameKind } from '@tt/shared/swaps';
import { choicesFor, isKept, OBVIOUS, type Choice as Open } from '@tt/shared/vague';
import { compared } from '@tt/shared/taxonomy/compare';
import { brandFileOf, readKinds, readWords, UNKNOWN, weight, wordFileOf } from '@tt/shared/start';
import { FLAG_NORMAL, type BrandFile, type IndexFile, type IndexPrice, type IndexRow, type KindFile, type ListItem, type Meta, type StartFile, type StoreId, type TaxonomyType, type TypesFile, type Unit, type WordFile } from '@tt/shared/types';
import type { Answer, AskPrice, Choice, Facet, FacetOption, Filters, ListLine, Row, RowOffer, Shopper, Standing, StapleTag, StoreBest, Suggestion, SwapRow, WantRead } from './model.ts';
import { nearSize } from './near.ts';
import { nice } from './words.ts';
import { packsFor } from './pieces.ts';

const say = () => wordsNow().strings.engine;

type Want = NonNullable<ListItem['want']>;
const usable = (o: RowOffer) => o.inStock && !o.stale;
/** Staples shown on the front page, as people would type them. */
const FRONT = ['full cream milk', 'eggs', 'brown bread', 'maize meal', 'white rice', 'white sugar', 'sunflower oil', 'chicken breasts', 'potatoes', 'toilet paper'];
/** Sold by the length: compared per metre. */
const BY_LENGTH = new Set(['foil', 'cling-wrap', 'baking-paper', 'dental-care']);
/** "10m x 300mm" -> 10. Null when the title names no length of a roll. */
export function metres(name: string): number | null {
	// "5m x 300m" is a page's way of writing 5 m by 300 mm.
	const all = [...name.toLowerCase().replace(/\b(\d{1,3}\s*m\s*x\s*[2-4]\d0)\s*m\b/, '$1mm').matchAll(/(\d+(?:\.\d+)?)\s*(mm|cm|m)\b/g)].map((m) => Number(m[1]) / (m[2] === 'mm' ? 1000 : m[2] === 'cm' ? 100 : 1));
	const longest = Math.max(0, ...all);
	return longest >= 2 && longest <= 500 ? longest : null;
}
/** A saving with a card this small is not worth a line on the screen. */
const CARD_MIN = 0.03;

/** Thrown by an engine that does not have all products yet: the files it must be given before it can answer ("k/milk-fresh"), or null for the whole index. */
export class Needs extends Error {
	constructor(readonly files: string[] | null) { super(files ? `needs ${files.join(', ')}` : 'needs the whole index'); }
}
/** A word that so many kinds have would fetch about as much as the whole index, in many pieces. */
const MANY_KINDS = 60;
/** More would take over the list. */
const MOST_CHOICES = 6;
/**
 * Products by kind and by number. Before everything has arrived, asking for something that is not here throws `Needs`, so an answer is always
 * worked out over complete kinds: it is the answer the whole index gives, or none yet.
 */
class ByKind extends Map<string, CatalogItem[]> {
	/** Once everything is here: makes the list of a kind when it is asked for the first time. */
	make: ((kind: string) => CatalogItem[] | undefined) | null = null;
	constructor(readonly sold: ReadonlyMap<string, number>) { super(); }
	get whole(): boolean { return !!this.make; }
	lacks(kind: string): boolean { return !this.whole && !this.has(kind) && !!this.sold.get(kind); }
	override get(kind: string): CatalogItem[] | undefined {
		if (this.lacks(kind)) throw new Needs([`k/${kind}`]);
		let list = super.get(kind);
		if (!list && (list = this.make?.(kind))) this.set(kind, list);
		return list;
	}
}
class ById extends Map<number, CatalogItem> {
	make: ((id: number) => CatalogItem | undefined) | null = null;
	override get(id: number): CatalogItem | undefined {
		if (this.make) return this.make(id);
		const c = super.get(id);
		if (!c) throw new Needs(null);
		return c;
	}
}

/** Reading start.json is most of the work of a new engine, so it is done once per file. */
const books = new WeakMap<StartFile, Lexicon>();

export class Engine {
	/** The whole index as it came. Reading 48 000 products takes a cheap phone a second, so each is read when it is first needed (`warm` does the rest). */
	#rows: readonly IndexRow[] = [];
	#items: (CatalogItem | undefined)[] = [];
	readonly types: TaxonomyType[];
	#kinds: ByKind;
	#ids = new ById();
	/** How many products each kind has, whether they are here or not. */
	#sold: Map<string, number>;
	/** For searches that name no kind, before everything is here: the products of a brand, and which kinds have a word in a name. */
	#brands = new Map<string, CatalogItem[]>();
	#taken = new Set<string>();
	#words = new Map<number, Map<string, number[]>>();
	#cuts: [number, number][] | null;
	readonly look: Lookup;
	#type = new Map<string, TaxonomyType>();
	#seen = new Map<string, string | null>();
	#allStores: string[];
	#lex: Lexicon;
	/** Prices with a special that ends: its last day, counted from the day of the files, and whether `price` is what it normally costs. */
	#ends = new Map<CatalogOffer, { last: number; normal: boolean }>();
	/** Of a product that one store lists twice: the prices in turn, each until the special in it ends. */
	#turns = new Map<CatalogOffer, IndexPrice[]>();
	/** The day it is for the shopper, counted from the day of the files. */
	#day = 0;
	/** The kinds a text on the list can be, when it is too vague to price. */
	#open = new Map<string, readonly Open[] | null>();
	/** What a typed text asks for, once it is cleared of the store, the special and words written as they sound. */
	#clear = new Map<string, { text: string; store: string | null }>();
	/** Names and brands by their sound, for a text that finds nothing. Made when first needed. */
	#sounds: Map<string, string[]> | null = null;
	/** The buttons of a vague search. Each is a search of its own, so a filter or "show more" should not work them out again. */
	#priced = new Map<string, AskPrice[]>();

	/**
	 * With only `start` it can read any text, and `take` gives it the files it asks for (see `Needs`). With an index it has everything at once;
	 * `start` then only saves counting the words of all titles again.
	 */
	constructor(index: IndexFile | null, types: TypesFile, readonly meta: Meta, start: StartFile | null = null) {
		if (!index && !start) throw new Error('nothing to search in');
		this.types = types.types;
		this.#sold = new Map(start?.kinds.map((n, i) => [types.types[i]!.slug, n]));
		if (start?.cuts) this.#sold.set(UNKNOWN, 1);
		this.#cuts = start?.cuts ?? null;
		this.#kinds = new ByKind(this.#sold);
		this.look = { ...lookup([], types.types), byType: this.#kinds, byId: this.#ids };
		if (index) for (const _ of this.fill(index.products)) { /* all in one go */ }
		for (const t of types.types) this.#type.set(t.slug, t);
		for (const s of meta.stores) this.#seen.set(s.id, s.lastDay);
		this.#allStores = meta.stores.map((s) => s.id);
		let lex = start && books.get(start);
		if (start && !lex) books.set(start, (lex = makeLexicon(types.types, start.brands, readWords(start))));
		this.#lex = lex ?? makeLexicon(types.types, new Set(this.#rows.map((r) => r[2])), this.#rows.map((r) => r[1]));
	}
	/** Which day it is for whoever reads `items`; a question about prices says so itself. */
	at(today: string): void { this.#now({ stores: [], cards: [], today }); }
	/** The last day of the special in this price, also when that day is over. */
	endOf(o: CatalogOffer): string | null { const e = this.#ends.get(o); return e ? addDays(this.meta.day, e.last) : null; }
	/** Every product, in index order. */
	get items(): CatalogItem[] {
		if (!this.whole) throw new Needs(null);
		return this.#rows.map((_, i) => this.#item(i));
	}
	#item(i: number): CatalogItem { return (this.#items[i] ??= this.#read(this.#rows[i]!)); }
	#read(r: IndexRow): CatalogItem {
		const c = unpackRow(r, this.meta.stores, this.types);
		r[9].forEach((p, i) => {
			if (p[6] === undefined) return;
			const o = c.offers[i]!;
			if (p[7]) {
				const all = [p];
				for (let n = p[7]; n; n = n[7]!) all.push(n);
				this.#turns.set(o, all);
				this.#turn(o, all);
				return;
			}
			this.#ends.set(o, { last: p[6], normal: !!(p[5] & FLAG_NORMAL) });
			o.stale = p[6] < this.#day;
		});
		return c;
	}
	/** Which of its prices counts on this day; when all are over, the first one, as the export does. */
	#turn(o: CatalogOffer, all: readonly IndexPrice[]): void {
		const p = all.find((x) => x[6] === undefined || x[6] >= this.#day) ?? all[0]!;
		Object.assign(o, unpackPrice(p, this.meta.stores));
		if (p[6] === undefined) { this.#ends.delete(o); return; }
		this.#ends.set(o, { last: p[6], normal: !!(p[5] & FLAG_NORMAL) });
		o.stale = p[6] < this.#day;
	}
	/**
	 * A special is over the day after its last day, also while the newest files are of yesterday or older. A clock that is behind the files is wrong, so
	 * the day of the files is the least it can be. Going back a day works too: the clock may have been put right.
	 */
	#now(who: Shopper): void {
		const day = who.today ? Math.max(0, daysBetween(this.meta.day, who.today) || 0) : this.#day;
		if (day === this.#day) return;
		this.#day = day;
		for (const [o, all] of this.#turns) this.#turn(o, all);
		for (const [o, e] of this.#ends) o.stale = e.last < day;
		this.#priced.clear();
	}
	get whole(): boolean { return this.#kinds.whole; }
	/** One of the files it asked for: all products of a kind, those of some brands, or the kinds that have some words. */
	take(name: string, file: KindFile | BrandFile | WordFile): void {
		if (this.whole) return;
		const [folder, which = ''] = name.split('/');
		this.#taken.add(name);
		if ('words' in file) { this.#words.set(Number(which), readKinds(file)); return; }
		if (folder === 'k' && this.#kinds.has(which)) return;
		const items = file.products.map((r) => this.#read(r));
		for (const c of items) this.#ids.set(c.id, c);
		if ('brands' in file) for (const [brand, at] of file.brands) this.#brands.set(brand, at.map((i) => items[i]!));
		else this.#kinds.set(which, items);
	}
	/**
	 * What a search that names no kind has to look through. Before everything is here that is fewer products, in the same order: all that have the
	 * brand, or all of the kinds in which every word occurs. `rank` leaves out the rest anyway, so the answer is the same.
	 */
	#any(q: Query): CatalogItem[] {
		if (this.whole) return this.items;
		// "3 x 2l" of no kind: whether anybody sells such a pack, only the whole index can tell (see `settle`).
		if (!this.#cuts || ((q.packs > 1 || q.count >= 6) && q.qty)) throw new Needs(null);
		if (q.brand) {
			const have = this.#brands.get(q.brand), n = brandFileOf(q.brand), file = `b/${n}`;
			// A brand that is not in its file should not happen; asking for that file for ever would be worse than waiting for the rest.
			if (!have) throw new Needs(n === null || this.#taken.has(file) ? null : [file]);
			return have;
		}
		if (!q.left.length) return [];
		const one = q.left.length > 1 ? fold(q.left.join('')) : null, words = one ? [...q.left, one] : q.left;
		const lacks = [...new Set(words.map(wordFileOf))].filter((n) => !this.#words.has(n));
		if (lacks.length) throw new Needs(lacks.map((n) => `w/${n}`));
		const at = (w: string) => this.#words.get(wordFileOf(w))!.get(w) ?? [];
		const each = q.left.map(at), kinds = new Set([...each[0]!.filter((k) => each.every((l) => l.includes(k))), ...(one ? at(one) : [])]);
		if (kinds.size > MANY_KINDS) throw new Needs(null);
		const slugs = [...kinds].map((k) => this.types[k]?.slug ?? UNKNOWN);
		this.#need(slugs);
		const place = new Map<CatalogItem, number>();
		for (const s of slugs) for (const c of this.#kinds.get(s) ?? []) {
			const w = weight(c.offers.length, !!c.type, c.qty);
			place.set(c, this.#cuts.filter(([cut, id]) => w < cut || (w === cut && c.id >= id)).length);
		}
		return [...place].sort(([a, x], [b, y]) => x - y || a.id - b.id).map(([c]) => c);
	}
	/** The whole index, in steps so that a slow phone can answer something in between. Until the last step nothing changes. */
	*fill(rows: readonly IndexRow[], step = 16_000): Generator<void> {
		const kinds = new Map<string, number[]>(), ids = new Map<number, number>(), more = new Set<string>();
		for (let i = 0; i < rows.length; i++) {
			const r = rows[i]!, kind = this.types[r[3]]?.slug;
			ids.set(r[0], i);
			if (r[11]) for (const w of r[11].split(' ')) more.add(w);
			if (kind) (kinds.get(kind) ?? kinds.set(kind, []).get(kind)!).push(i);
			if (i % step === step - 1) yield;
		}
		yield;
		for (const [k, list] of kinds) this.#sold.set(k, list.length);
		this.#rows = rows; this.#more = more;
		this.#open.clear(); this.#ends.clear(); this.#turns.clear(); this.#priced.clear();
		this.#kinds.clear(); this.#ids.clear(); this.#brands.clear(); this.#words.clear();
		this.#kinds.make = (kind) => kinds.get(kind)?.map((i) => this.#item(i));
		this.#ids.make = (id) => { const i = ids.get(id); return i === undefined ? undefined : this.#item(i); };
	}
	/** Asks for all of these at once, so they are fetched together and not one after the other. */
	#need(kinds: Iterable<string>): void {
		const lacks = [...new Set(kinds)].filter((k) => this.#kinds.lacks(k));
		if (lacks.length) throw new Needs(lacks.map((k) => `k/${k}`));
	}

	#stores(who: Shopper): string[] {
		const mine = who.stores.filter((s) => this.#allStores.includes(s));
		return mine.length ? mine : this.#allStores;
	}

	/** A product with the shopper's own prices, best first; prices we can't stand behind (old, out of stock) go last. */
	#row(c: CatalogItem, who: Shopper, only: ReadonlySet<string>): Row | null {
		const offers: RowOffer[] = [];
		const long = BY_LENGTH.has(c.type ?? '') ? metres(c.name) : null;
		const { qty, unit } = long ? { qty: long, unit: 'each' as const } : compared(c);
		for (const o of c.offers) {
			if (!only.has(o.store)) continue;
			const last = this.#ends.get(o), e = o.stale ? last : undefined;
			// What ended was a card price or a multi-buy: then the price for anyone is the normal one, and we saw it.
			const b = lowestEach(e?.normal ? { price: o.price, perKg: o.perKg } : o, who.cards);
			offers.push({
				...(e ? { ended: addDays(this.meta.day, e.last), ...(e.normal ? { normal: true as const } : {}) } : last && !o.stale ? { until: addDays(this.meta.day, last.last) } : {}),
				store: o.store, each: b.each, shelf: o.price, needs: b.needs, unitPrice: unitPrice(b.each, qty, unit, o.perKg),
				// The price shown is the special one: "2 for R90" says nothing about the price of one.
				special: o.special && !e, onSpecial: o.special && !e && (!!b.needs.buy || !!b.needs.card || !(o.cardPrice || o.deal) || (!!last && !last.normal)), stale: o.stale, inStock: o.inStock, perKg: o.perKg, seen: this.#seen.get(o.store) ?? null
			});
		}
		if (!offers.length) return null;
		const rate = (o: RowOffer) => o.unitPrice ?? o.each;
		offers.sort((a, b) => Number(usable(b)) - Number(usable(a)) || rate(a) - rate(b));
		const t = c.type ? this.#type.get(c.type) : undefined;
		return {
			id: c.id, name: c.name, brand: c.brand, type: c.type, typeName: t ? typeName(t) : null, find: t?.name.toLowerCase() ?? null, aisle: t?.aisle ?? null, vat0: !!c.vat0, attrs: c.attrs, variant: c.variant,
			qty, unit, packs: c.packs, size: long ? `${decimals(String(long))} m` : this.#size(c.qty, c.unit, c.packs), offers, unsure: [], ...(long ? { long: true as const } : {})
		};
	}
	#size(qty: number | null, unit: Unit | null, packs: number): string {
		const s = sizeText(qty, unit, packs);
		return packSize(s, unit);
	}

	rowsById(ids: number[], who: Shopper, kinds: readonly string[] = []): Row[] {
		this.#now(who);
		this.#need(kinds);
		const only = new Set(this.#stores(who));
		return ids.flatMap((id) => {
			const c = this.look.byId.get(id);
			const r = c && this.#row(c, who, only);
			return r ? [r] : [];
		});
	}

	search(q: string, filters: Filters, who: Shopper, limit = 40): Answer {
		const t0 = performance.now();
		this.#now(who);
		const open = this.#vague(q), from = this.#meant(q).store, { read, found, missing: gone, parts, never } = open ? this.#wide(q, open) : this.#look(q);
		/** Choosing one kind in the filter is an answer too. */
		const asks = !!open && filters.type?.length !== 1;
		const missing = [...new Set(gone.map((w) => (q.match(/[\p{L}\p{N}'’-]+/gu) ?? []).find((t) => foldAll(t).includes(w)) ?? (never ? q.trim() : w)))];
		const mine = new Set(this.#stores(who));
		const all: Row[] = [];
		/** 0 = exactly what was asked, 0.5 = the same, but only by the words of another shop's title, 1 = the right thing in another size, 2 = we are not sure it is the right thing. */
		const fit = new Map<number, 0 | 0.5 | 1 | 2>(), cases = new Set<number>(), behind = new Set<number>(), typed = q.toLowerCase().match(/[\p{L}\p{N}'’-]+/gu) ?? [];
		/** Only a brand or a word in the name: all kinds of things, so "cheapest per kg" would mean nothing. */
		const named = found.filter((f) => !f.also), only = read.types.length ? null : mostly((named.length ? named : found).map((f) => f.product.type), 0.7), mixed = asks || (!read.types.length && !only);
		for (const f of found) {
			const r = this.#row(f.product, who, mine);
			if (!r) continue;
			r.unsure = f.unsure.map(unsureNote);
			if (r.unit && mixed) r.show = r.long ? { factor: 1, label: unitName('per metre') } : unitShow(r.unit, [r.qty ?? 0], r.type);
			fit.set(r.id, never || (only && r.type !== only) ? 2 : f.exact ? 0 : f.behind ? 0.5 : f.unsure.length || f.score < 60 ? 2 : 1);
			if (f.apart) r.apart = f.apart;
			if (f.also) { r.also = f.also.map((w) => typed.find((t) => foldAll(t).includes(w)) ?? w); if (f.behind) behind.add(r.id); }
			if (f.apart === 'bulk') cases.add(r.id);
			all.push(r);
		}
		const passes = (r: Row, skip?: string) => {
			for (const [key, want] of Object.entries(filters)) {
				if (!want.length || key === skip || key === 'sort' || key === 'store') continue;
				if (!want.includes(this.#facetValue(r, key) ?? '')) return false;
			}
			return true;
		};
		// "Milk shoprite": the prices of that store, where it sells it.
		const there = !filters.store?.length && from && mine.has(from) && all.some((r) => r.offers.some((o) => o.store === from && usable(o))) ? from : null;
		const shop = there && this.meta.stores.find((s) => s.id === there)?.name;
		const storeSet = filters.store?.length ? new Set(filters.store.filter((s) => mine.has(s))) : there ? new Set([there]) : mine;
		const inStores = (r: Row): Row | null => {
			if (storeSet === mine) return r;
			const offers = r.offers.filter((o) => storeSet.has(o.store));
			return offers.length ? { ...r, offers } : null;
		};
		const rows = all.filter((r) => passes(r)).flatMap((r) => inStores(r) ?? []);
		// "Chocolate" is a slab before it is a jelly bar, as on the list: what everybody means goes first, where these stores have it.
		if (read.types.length > 1 && !open && !read.brand && !read.left.length && !Object.keys(read.attrs).length) {
			const meant = new Set(read.types.filter((t) => OBVIOUS.has(t) && t !== 'milk-fresh')); // long-life milk steps back already (shared/everyday.ts)
			if (rows.some((r) => meant.has(r.type ?? '') && fit.get(r.id) === 0 && r.unit && usable(r.offers[0]!))) for (const r of rows) if (!meant.has(r.type ?? '') && fit.get(r.id) === 0) fit.set(r.id, 1);
		}
		// Bags of ice go by weight and slush by volume: the unit of what fits best counts for the list.
		const sold = rows.filter((r) => r.unit && usable(r.offers[0]!)), priced = sold.length ? sold : rows.filter((r) => r.unit);
		const best = Math.min(...priced.map((r) => fit.get(r.id)!));
		const units = priced.filter((r) => fit.get(r.id) === best).map((r) => r.unit).filter((u): u is Unit => !!u);
		const main = mode(units), long = rows.filter((r) => r.long).length * 2 > rows.length;
		// One unit per list: litres can't be ranked against kilograms.
		const comparable = (r: Row) => r.unit === main && !!r.long === long && r.offers[0]!.unitPrice !== null;
		const good = (r: Row) => comparable(r) && usable(r.offers[0]!);
		const byShelf = filters.sort?.[0] === 'shelf';
		const rate = (r: Row) => (byShelf || !main ? r.offers[0]!.each : (r.offers[0]!.unitPrice ?? Infinity));
		// What was asked first, then other sizes, then what we can't vouch for. Price decides inside each group.
		const tier = (r: Row) => (good(r) ? fit.get(r.id)! : comparable(r) ? 3 : 4);
		const many = new Map<string | null, number>();
		for (const r of rows) many.set(r.type, (many.get(r.type) ?? 0) + 1);
		const place = new Map(asks ? read.types.map((t, i) => [t, i]) : []), own = (r: Row) => Number(!!r.apart) + 2 * Number(!!r.unsure.length);
		if (asks) rows.sort((a, b) => Number(usable(b.offers[0]!)) - Number(usable(a.offers[0]!)) || (byShelf ? rate(a) - rate(b) : place.get(a.type ?? '')! - place.get(b.type ?? '')! || own(a) - own(b) || (a.unit ?? '~').localeCompare(b.unit ?? '~') || (a.unit ? a.offers[0]!.unitPrice! - b.offers[0]!.unitPrice! : 0) || a.offers[0]!.each - b.offers[0]!.each) || a.id - b.id);
		else if (mixed) rows.sort((a, b) => Number(usable(b.offers[0]!)) - Number(usable(a.offers[0]!)) || Number(behind.has(a.id)) - Number(behind.has(b.id)) || (byShelf ? rate(a) - rate(b) : many.get(b.type)! - many.get(a.type)! || (a.typeName ?? '~').localeCompare(b.typeName ?? '~') || a.offers[0]!.each - b.offers[0]!.each));
		else {
			// "Original" and "classic" are left out of the search, because half the shops leave them out too. At one price the title that says it goes first.
			const plain = /\b(?:original|classic)\b/i.exec(q)?.[0].toLowerCase(), says = (r: Row) => (plain && r.name.toLowerCase().includes(plain) ? 0 : 1);
			rows.sort((a, b) => tier(a) - tier(b) || rate(a) - rate(b) || says(a) - says(b) || a.id - b.id);
		}
		for (const r of rows) if (r.unit && (r.unit !== main || !!r.long !== long)) r.show = r.long ? { factor: 1, label: unitName('per metre') } : unitShow(r.unit, [r.qty ?? 0], r.type);
		const type = mode(rows.map((r) => r.type ?? '')) || null;
		const show = main && long ? { factor: 1, label: unitName('per metre') } : main ? unitShow(main, rows.filter((r) => good(r) && !behind.has(r.id)).map((r) => r.qty ?? 0), type) : { factor: 1, label: '' };
		const ranked = byShelf ? [...rows].sort((a, b) => tier(a) - tier(b) || a.offers[0]!.unitPrice! - b.offers[0]!.unitPrice!) : rows;
		// Never call something the cheapest when we are not sure it is what was asked.
		const sure = mixed ? [] : ranked.filter((r) => good(r) && fit.get(r.id)! < 2);
		const winner = sure[0] ?? null;
		const otherSize = winner && read.qty && fit.get(winner.id) === 1 ? packSize(sizeText(read.qty, read.unit), read.unit) : null;
		// A case or a very big pack is no headline for a plain word, but worth a line when it saves a tenth per unit.
		const bulk = (winner && sure.find((r) => cases.has(r.id) && r.offers[0]!.unitPrice! <= 0.9 * winner.offers[0]!.unitPrice!)) || null;
		const near = winner && read.qty && fit.get(winner.id) === 0 ? nearSize(sure.filter((r) => fit.get(r.id) === 1), winner, read.qty) : null;
		const cardWinner = winner && !byShelf ? this.#withCards(ranked.filter((r) => comparable(r) && fit.get(r.id)! === fit.get(winner.id)), winner, who, storeSet) : null;
		return {
			q, count: Math.min(99, read.count), missing, ask: asks ? this.#prices(this.#meant(q).text, open!, there ? { ...who, stores: [there] } : who).map((c) => (shop ? { ...c, q: `${c.q} ${shop}` } : c)) : [], parts, cardWinner, reading: [this.#title(read), shop].filter(Boolean).join(', ') || null, otherSize, kinds: new Set(rows.map((r) => r.type)).size, mixed, unitLabel: show.label, factor: show.factor, winner, bulk, near, small: winner && this.#smallPack(sure.filter((r) => !read.qty || fit.get(r.id) === 0), winner, !!read.qty),
			...(winner ? perStore(sure.filter((r) => fit.get(r.id) === fit.get(winner.id))) : { stores: [], dear: [] }),
			rows: rows.slice(0, limit), total: rows.length, facets: this.#facets(all, main, passes, inStores, filters, mine),
			tryThese: rows.length ? [] : parts.length ? parts : this.#near(q, who), ms: Math.round((performance.now() - t0) * 10) / 10
		};
	}

	/** "Fruit" in the search: the products of the kinds it can be, in that order. */
	#wide(typed: string, open: readonly Open[]): Look {
		const text = this.#meant(typed).text;
		const read: Query = { ...this.#parse(text.slice(0, 200)), types: [...new Set(open.map((c) => c.type))], attrs: {}, brand: null, left: [], named: [], packs: 1 };
		this.#need(read.types);
		const found = rank(read, read.types.flatMap((t) => this.look.byType.get(t) ?? []), this.#lex);
		return { read, found: found.filter(({ product: p }) => open.some((c) => c.type === p.type && fits(c, p))), missing: [], parts: [] };
	}
	/** The choices as searches of their own. Each price is the answer of that search, so the button never says something else than what it opens. */
	#prices(text: string, open: readonly Open[], who: Shopper): AskPrice[] {
		const { count, qty, unit } = this.#parse(text.slice(0, 200));
		const choices = this.#choices(text, open, who), key = JSON.stringify([text, choices.map((c) => c.label), who]), had = this.#priced.get(key);
		if (had) return had;
		const all = choices.map(({ label, want }) => {
			const t = this.#type.get(want.type)!, size = qty && unit === t.unit ? packSize(sizeText(qty, unit), unit) : '';
			const full = (x: string) => [count > 1 ? `${count} x` : '', x, size].filter(Boolean).join(' ');
			return { label, want, own: full(label), spare: new Set(t.synonyms.slice(0, 4).map(full)), texts: [...new Set([label, describe(t, want.attrs), typeName(t), t.name, ...t.synonyms.slice(0, 4)])].map(full).filter((x) => !this.#vague(x) && this.#parse(x).types.includes(want.type)) };
		});
		this.#need(all.flatMap((c) => c.texts.flatMap((x) => this.#parse(x).types)));
		const priced = all.flatMap(({ label, want, own, spare, texts }) => {
			const found: (AskPrice & { rate: number })[] = [];
			for (const q of texts) {
				// The other names are for when the ones on the screen don't find it.
				if (found.length && spare.has(q)) break;
				const a = this.search(q, {}, who, 1), w = a.winner, o = w?.offers[0];
				// "Sosaties" may be won by a chicken kebab: that is what people call sosaties.
				if (o && fits(want, w) && (w.type === want.type || (q === own && this.#lex.exact.get(foldAll(label).join(' '))?.includes(w.type ?? '')))) found.push({ label, q, unitLabel: a.unitLabel, factor: a.factor, offer: o, rate: (o.unitPrice ?? Infinity) * a.factor });
			}
			// Its name in a list of several ("Pork rashers and belly") can find less than a plainer one.
			const best = found.filter((f) => f.unitLabel === found[0]!.unitLabel).sort((x, y) => x.rate - y.rate)[0];
			return best ? [{ label, q: best.q, unitLabel: best.unitLabel, factor: best.factor, offer: best.offer }] : [];
		});
		if (this.#priced.size > 50) this.#priced.clear();
		this.#priced.set(key, priced);
		return priced;
	}

	/** The best price for someone who has every store's card, when that beats what this shopper can get. */
	#withCards(rows: Row[], winner: Row, who: Shopper, stores: ReadonlySet<string>): Row | null {
		const all = [...new Set(this.meta.stores.flatMap((s) => s.cards.map((c) => c.id)))];
		if (all.every((c) => who.cards.includes(c))) return null;
		let best: Row | null = null, low = winner.offers[0]!.unitPrice! * (1 - CARD_MIN);
		for (const r of rows) {
			const c = this.look.byId.get(r.id)!;
			if (!c.offers.some((o) => (o.cardPrice || o.deal?.card) && stores.has(o.store))) continue;
			const w = this.#row(c, { ...who, cards: all }, stores), o = w?.offers[0];
			if (o && usable(o) && o.needs.card && !who.cards.includes(o.needs.card) && o.unitPrice !== null && o.unitPrice < low) [best, low] = [w, o.unitPrice];
		}
		return best;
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
			// "One small pack" is not 5 litres of ice cream, however big the winner is.
			if (!r.qty || r.qty > bought / 2 || r.packs > 1 || r.qty > sizes[sizes.length >> 1]!) continue;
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
					const label = key === 'type' ? (r.typeName ?? v) : key === 'brand' ? v : key === 'size' ? packSize(sizeText(r.qty, r.unit), r.unit).replace(/^[op]/, (c) => c.toUpperCase()) : valueName(v);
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
			const label = key === 'type' ? say().product : key === 'size' ? say().size : key === 'brand' ? say().brand : attrLabel(key.slice(2));
			if (options.length) out.push({ key, label, options });
		}
		const stores = new Map<string, number>();
		for (const r of all) if (passes(r)) for (const o of r.offers) stores.set(o.store, (stores.get(o.store) ?? 0) + 1);
		const options = this.meta.stores.filter((s) => mine.has(s.id) && stores.has(s.id)).map((s) => ({ value: s.id, label: s.name, count: stores.get(s.id)! }));
		if (options.length > 1 || filters.store?.length) out.push({ key: 'store', label: say().store, options });
		return out;
	}

	/**
	 * Reads the text and finds what it means. Half a word ("mil") counts as the kind it is the start of. When nothing fits we look, in this
	 * order, for that brand in other kinds, for two things in one search, and for the same kind without the word nobody has.
	 */
	#look(typed: string): Look {
		const plain = this.#lookIn(typed, false), text = this.#meant(typed).text, asked = this.#parse(text);
		// Several things in one search, or a kind and nothing more: no word of a title is looked for.
		if (plain.parts.length || !(asked.left.length || asked.named.length || plain.read.left.length)) return plain;
		// By number: a first visit can have one product twice, from the file of its kind and from that of its brand.
		const have = new Set(plain.found.map((f) => f.product.id)), extra = (l: Look['found']) => l.filter((f) => f.also && !have.has(f.product.id));
		if (plain.missing.length || plain.never || !plain.found.some((f) => f.exact)) {
			// None of these words is in another title: the second search would find the same.
			if (![...foldAll(typed), ...foldAll(text), ...asked.left, ...asked.named, ...plain.read.left].some((w) => this.#maybe(w))) return plain;
			const wide = this.#lookIn(typed, true); return !wide.missing.length && extra(wide.found).some((f) => f.exact || f.behind) ? wide : plain;
		}
		// The answer is sure, so only the few products with such words are read again: as the search was understood, and as it was typed.
		const reads = [plain.read, ...(asked.types.length && asked.types.join() !== plain.read.types.join() ? [settle(asked, asked.types.flatMap((t) => this.look.byType.get(t) ?? []))] : [])].filter((q) => q.left.length);
		const more = new Map(reads.flatMap((q) => extra(rank(q, (q.types.length ? q.types.flatMap((t) => this.look.byType.get(t) ?? []) : this.#any(q)).filter((c) => c.more), this.#lex, 'only'))).map((f) => [f.product.id, f]));
		if (!more.size) return plain;
		const buy = plain.found.some((f) => f.exact && f.product.offers.some((o) => o.inStock && !o.stale));
		return { ...plain, found: [...plain.found, ...[...more.values()].map((f) => (buy && f.exact ? { ...f, exact: false, behind: true as const } : f))] };
	}
	/** Whether the titles of other shops are read right now: see `#look`, which asks twice, so that a word of theirs never takes the place of a title we show. */
	#others = false;
	/** Every word that only other shops' titles have, once the whole index is here. */
	#more: ReadonlySet<string> | null = null;
	/** Can another title have this word? Before everything is here: perhaps. */
	#maybe(w: string): boolean { return !this.#more || this.#more.has(w) || alsoSaid(w).some((x) => this.#more!.has(x)); }
	#lookIn(typed: string, others: boolean): Look {
		this.#others = others;
		// Nobody types more than this; a pasted page would keep the search busy for a second or more.
		const text = this.#meant(typed).text, seen = this.#lookAs(text);
		if (seen.found.length || seen.parts.length || seen.read.types.length) return seen;
		// "eco styler gel": a word that a few titles have was taken for an error of a commoner one. Then it is meant as it is.
		if (seen.read.corrected) {
			const said: Query = { ...seen.read, brand: null, left: foldAll(text).filter((w) => !/^\d/.test(w)), corrected: null }, found = said.left.length ? rank(said, this.#any(said), this.#lex, this.#others) : [];
			if (found.length) return { read: said, found, missing: [], parts: [] };
		}
		const heard = this.#heard(text), again = heard ? this.#lookAs(heard) : null;
		return again?.found.length && !again.missing.length && !again.read.left.some((w) => !again.found.some((f) => says(nameWords(f.product), w))) && again.read.types.length ? again : seen;
	}
	/** Reading a text, typing errors included, is most of the work for a word that nobody has, and one search asks for the same text several times. */
	#parsed = new Map<string, Query>();
	#parse(text: string): Query {
		let q = this.#parsed.get(text);
		if (!q) { if (this.#parsed.size > 300) this.#parsed.clear(); this.#parsed.set(text, (q = parseQuery(text, this.#lex))); }
		return q;
	}
	/** The thing a text asks for, and the store it is asked from. */
	#meant(typed: string): { text: string; store: string | null } {
		const had = this.#clear.get(typed);
		if (had) return had;
		const { text, store } = bare(typed.slice(0, 200)), known = (w: string) => this.#lex.vocab.has(w) || this.#lex.seen.has(w);
		// "Kaaswors" is cheese and sausage in one word.
		const whole = ` ${foldAll(text).join(' ')} `, listed = (w: string) => INSTEAD.some(([from]) => from.includes(w) && whole.includes(` ${from.join(' ')} `)); // "knoffelsous" in "brandrissie en knoffelsous"
		const apart = text.replace(/[\p{L}'’-]{6,}/gu, (w) => (foldAll(w).some(known) || listed(fold(w.toLowerCase())) ? w : (halves(w) ?? w)));
		// "Kornflakes": the first letter is wrong too, and a word that starts the same is not what is meant.
		const right = this.#heard(apart, true) ?? apart;
		// "Stake", "tomato source": only when it makes no sense as it is, and all sense when read as it sounds.
		const heard = right.replace(/[a-z]+/gi, (w) => SOUNDS.get(w.toLowerCase()) ?? w);
		let out = right;
		if (heard !== right) { const a = this.#parse(right), b = this.#parse(heard); if (b.types.length && !b.left.length && (!a.types.length || a.left.length || (a.brand && !b.brand))) out = heard; }
		if (this.#clear.size > 500) this.#clear.clear();
		const made = { text: out, store };
		this.#clear.set(typed, made);
		return made;
	}
	/** "Collyflower" and "colget": words nobody knows, read as the name or brand that sounds the same. Null when there is none. */
	#heard(text: string, other = false): string | null {
		const book = (this.#sounds ??= (() => { const m = new Map<string, string[]>(); for (const w of this.#lex.vocab.keys()) if (w.length > 4 && !/\d/.test(w)) { const k = sound(w); m.set(k, [...(m.get(k) ?? []), w]); } return m; })());
		let changed = false;
		const out = text.replace(/[\p{L}]+/gu, (typed) => {
			const w = foldAll(typed)[0] ?? '';
			if (w.length < 5 || (other && !/^[ckqsz]/.test(w)) || this.#lex.vocab.has(w) || this.#lex.seen.has(w) || DESCRIBES.has(w) || INSTEAD.some(([from]) => from.includes(w))) return typed;
			const key = sound(w), like = key.length > 2 ? (book.get(key) ?? []).filter((v) => (!other || (v[0] !== w[0] && this.#lex.exact.has(v))) && distance(w, v, 3) <= (w.length > (other ? 8 : 6) ? 3 : 2)) : [];
			const best = like.sort((a, b) => Number(this.#lex.exact.has(b)) - Number(this.#lex.exact.has(a)) || distance(w, a, 3) - distance(w, b, 3) || (this.#lex.vocab.get(b) ?? 0) - (this.#lex.vocab.get(a) ?? 0))[0];
			if (best) changed = true;
			return best ?? typed;
		});
		return changed ? out : null;
	}
	#lookAs(text: string): Look {
		const first = this.#parse(text), among = (types: string[], q: Query = first) => { this.#need(types); return types.length ? types.flatMap((t) => this.look.byType.get(t) ?? []) : this.#any(q); };
		const half = this.#half(text, first);
		if (half) return half;
		const settled = settle(first, among(first.types)), hits = rank(settled, among(settled.types, settled), this.#lex, this.#others);
		// "Fresh orange juice": when nothing called fresh is for sale now, orange juice is the answer.
		const hard = settled.left.filter((w) => !SOFT.has(w)), bend = settled.types.length > 0 && hard.length < settled.left.length && hits.some((f) => f.exact) && !hits.some((f) => f.exact && f.product.offers.some((o) => o.inStock && !o.stale));
		const read = bend ? { ...settled, left: hard } : settled, found = bend ? rank(read, among(read.types), this.#lex, this.#others) : hits, none = { missing: [] as string[], parts: [] };
		// "milk bread": both are things, and no bread is made with milk.
		const both = this.#together(text, first, among(first.types));
		if (both.length) return { read, found: [], missing: [], parts: both };
		// "nestle kitkat 4 finger": some shops leave out the maker, and the name of the product says enough.
		if (read.brand && !found.some((f) => f.exact) && [...first.named, ...read.left].some((w) => PROPER.has(w) && !foldAll(read.brand!).includes(w))) {
			const anyone: Query = { ...read, brand: null }, more = rank(anyone, among(read.types), this.#lex, this.#others);
			if (more.some((f) => f.exact)) return { read: anyone, found: more, ...none };
		}
		// "simba ghost pops": a word that no such product has. The bottom of this says so, instead of being unsure of everything.
		const said = foldAll(text), own = read.brand && found.length ? found.map((f) => f.product) : among(read.types);
		const stray = read.types.length && found.length && !found.some((f) => f.exact) && read.left.some((w) => !own.some((c) => mentions(c, w, said, this.#others)));
		if (found.length && !stray) {
			// "lays salt and vinegar": others make it, Lay's does not. Show what Lay's has and say so.
			const lost = read.brand ? first.named.filter((w) => !read.left.includes(w)) : [];
			if (lost.length && among(read.types).some((c) => first.named.every((w) => says(nameWords(c), w)))) return { read, found, missing: lost, parts: [] };
			// "sunlight 2kg": of all things with that name, the ones in that size.
			const sized = !read.types.length && read.qty ? found.filter((f) => f.score % 100 >= 20 || f.score === 120) : [];
			// "durian" was read as Durban: a repair that names no kind is only a guess.
			const guess = !read.types.length && !read.brand && first.corrected ? foldAll(text).filter((w) => !first.corrected!.split(' ').includes(w) && !INSTEAD.some(([from]) => from.includes(w))) : [];
			return { read, found: sized.length ? sized : found, missing: guess, parts: [], ...(guess.length ? { never: true } : {}) };
		}
		const parts = this.#parts(text);
		if (parts.length) return { read, found: [], missing: [], parts };
		if (!read.types.length) {
			const [start] = complete(text, this.#lex, 1);
			if (start) {
				const guess: Query = { ...read, types: [start.slug], left: [], brand: null }, more = rank(guess, among(guess.types), this.#lex, this.#others);
				if (more.length) return { read: guess, found: more, missing: read.left.filter((w) => !more.some((m) => says(nameWords(m.product), w))), parts: [] };
			}
			return { read, found: [], ...none };
		}
		const kinds = among(read.types);
		if (read.brand) {
			// "ariel washing powder": there is only liquid, but it is Ariel.
			const name = first.named.length ? first.named : first.types.flatMap((t) => foldAll(this.#type.get(t)!.name)), wide: Query = { ...read, types: [], attrs: {}, left: [...new Set([...read.left, ...name])] };
			const near = rank(wide, this.#any(wide), this.#lex, this.#others);
			// Mostly one kind ("mccain chips" are frozen chips): then that is what was meant, and it can have a best price.
			const main = mostly(near.map((f) => f.product.type), 0.6);
			if (main) {
				// "doritos sweet chilli" was read as a sauce, but it is a taste: what the brand's own titles say stays asked for.
				// So does "strawberry" in "clover authentikos strawberry", when it took another shop's title to find it.
				const taste = near.some((f) => f.product.type === main && (f.also || (first.named.length > 0 && saysAll(nameWords(f.product), wide.left))));
				const one: Query = { ...wide, types: [main], left: taste ? wide.left : read.left };
				return { read: one, found: rank(one, among(one.types), this.#lex, this.#others), ...none };
			}
			if (near.length) return { read: wide, found: near, ...none };
			// "mccain chips": McCain has no crisps, but frozen chips are called chips too. ACE coffee is no answer to "ace maize meal".
			const last = foldAll(text).filter((w) => read.types.some((t) => this.#type.get(t)!.synonyms.some((x) => foldAll(x).includes(w)))).pop();
			const also = new Set([...this.#type.values()].filter((t) => last && t.synonyms.some((x) => foldAll(x).at(-1) === last)).map((t) => t.slug));
			const kin = mostly(rank({ ...wide, left: read.left }, this.#any(wide), this.#lex, this.#others).map((f) => (also.has(f.product.type ?? '') ? f.product.type : null)), 0.3);
			if (kin) { const one: Query = { ...wide, types: [kin], left: read.left }; return { read: one, found: rank(one, among([kin]), this.#lex, this.#others), ...none }; }
		}
		// "blitz firelighters": nobody has Blitz, so show the others and say so.
		const has = (w: string) => own.some((c) => mentions(c, w, said, this.#others));
		// "nestle cremora": it is there, only the shop leaves out the maker.
		const known = read.left.some((w) => PROPER.has(w) && has(w));
		const missing = [...(read.brand && !known && !rank({ ...read, left: [], attrs: {} }, kinds, this.#lex, this.#others).length ? [read.brand] : []), ...read.left.filter((w) => !has(w))];
		const rest: Query = { ...read, brand: known || missing.includes(read.brand ?? '') ? null : read.brand, left: read.left.filter(has) };
		let more = rank(rest, kinds, this.#lex, this.#others);
		if (!more.length) more = rank({ ...rest, attrs: {} }, kinds, this.#lex, this.#others);
		return { read: rest, found: more, missing: missing.filter((w) => !SOFT.has(w)), parts: [], never: first.own && read.left.some((w) => missing.includes(w)) };
	}
	/** While someone types: "washing po" is already washing powder, not everything with "washing" in its name. */
	#half(text: string, read: Query): Look | null {
		const last = /[\p{L}]+$/u.exec(text)?.[0];
		if (!last || read.corrected || read.types.length && !read.left.includes(foldAll(last)[0] ?? '')) return null;
		if (this.#lex.vocab.has(foldAll(last)[0] ?? '') || this.#lex.seen.has(foldAll(last)[0] ?? '')) return null;
		const [start] = complete(text, this.#lex, 1, (slug) => this.#sold.get(slug) ?? 0);
		if (!start) return null;
		const guess: Query = { ...read, types: [start.slug], left: [], named: [], brand: null }, found = rank(guess, this.look.byType.get(start.slug) ?? [], this.#lex);
		return found.length ? { read: guess, found, missing: [], parts: [] } : null;
	}
	/** "milk bread eggs" and "wors en rolls": every word (or everything between two "and"s) names a thing of its own, and no product is all of them. */
	#together(text: string, read: Query, mine: readonly CatalogItem[]): string[] {
		const typed = text.toLowerCase().match(/[\p{L}'’-]+/gu) ?? [], said = this.#parse(text);
		if (read.qty || read.brand && typed.length < 3 || typed.length < 2 || typed.length > 8 || this.#lex.exact.has(foldAll(text).join(' ')) || said.corrected) return [];
		const things = (l: string[]) => { const kinds = l.map((p) => { const q = this.#parse(p); return this.#lex.exact.has(foldAll(p).join(' ')) && !q.left.length ? q.types : []; }); return l.length > 1 && kinds.every((k) => k.length) && kinds.every((k, i) => kinds.every((o, j) => i === j || !o.some((x) => k.includes(x)))); };
		const apart = text.split(AND).map((p) => p.trim()).filter(Boolean);
		// In "bacon and egg pie" both are in the pie; "soap, toilet paper" are two things.
		if (apart.length > 1) return things(apart) && (/[,;+]/.test(text) || !/\s/.test(apart.at(-1)!) || /\s/.test(apart[0]!)) ? apart : [];
		// Without an "and" only staples that never describe another thing: "chicken pie" and "lemon soap" are one.
		if (this.#lex.names.find(foldAll(text)).some((h) => h.len > 1) || !typed.every((w) => ALONE.has(fold(w))) || !things(typed)) return [];
		return mine.some((c) => foldAll(text).every((w) => says(nameWords(c), w))) ? [] : typed;
	}
	/** "milk and bread" is two searches. */
	#parts(text: string): string[] {
		const parts = text.split(AND).map((p) => p.trim()).filter((p) => p.length > 1);
		return parts.length > 1 && parts.length < 9 && parts.every((p) => this.#parse(p).types.length) ? parts : [];
	}
	/** Heading for the results: what we understood, or null when it is only words in a name. */
	#title(q: Query): string | null {
		const t = this.#type.get(q.types[0] ?? '');
		if (!t) return null;
		if (q.types.length > 1) return q.corrected ? q.types.slice(0, 2).map((x) => typeName(this.#type.get(x)!)).join(', ') : nice(q.text.trim());
		return describe(t, this.#attrsFor(t, q.attrs), [q.brand, ...asTyped(q.text, q.left, t, q.brand)].filter(Boolean).join(' '), q.qty, q.unit);
	}
	#attrsFor(t: TaxonomyType, attrs: Record<string, string>): Record<string, string> {
		return Object.fromEntries(Object.entries(attrs).filter(([k, v]) => t.attrs[k]?.values.includes(v)));
	}
	/** Other searches that do have an answer in this shopper's stores: each word on its own, then kinds that start alike, then everyday things. */
	#near(text: string, who: Shopper): string[] {
		const words = text.split(/\s+/).filter((w) => w.length > 2), stores = new Set(this.#stores(who));
		const sold = (slug: string) => (this.look.byType.get(slug) ?? []).some((c) => c.offers.some((o) => stores.has(o.store)));
		const near = words.filter((w) => w.length > 3).map((w) => complete(w.slice(0, -1), this.#lex, 3));
		this.#need([...(words.length > 1 ? words.flatMap((w) => this.#parse(w).types) : []), ...near.flat().map((c) => c.slug)]);
		const own = words.length > 1 ? words.filter((w) => this.#parse(w).types.some(sold)) : [];
		// All but the last letter: with less, "ink" suggests chicken (inkukhu) and "airtime" airtight tubs.
		const alike = near.flatMap((l) => l.filter((c) => sold(c.slug)).map((c) => this.#findName(c.slug, c.name)));
		return [...new Set([...own, ...alike, ...say().popular].map(nice))].slice(0, 6);
	}

	/** The name on screen, when a search for it finds the kind; else the English one, which always does. */
	#findName(slug: string, name: string): string {
		const t = this.#type.get(slug), own = t ? typeName(t) : name;
		return this.#parse(own).types.includes(slug) ? own : name;
	}

	/** The kinds a text can mean, as something to put on the list ("any brand"). */
	#wants(read: Query, text: string): (Want & { count: number })[] {
		const kinds = read.types.length ? read.types : read.left.length && !read.brand ? complete(text, this.#lex, 3).map((c) => c.slug) : [];
		this.#need(kinds);
		// "Sugar beans" are dried or in a tin, "porridge" is also in the names of oats: the kind that wins the search goes first,
		// unless everybody means one of them.
		const first = kinds.length > 1 && read.types.length ? kinds.find((k) => OBVIOUS.has(k) && this.#sold.get(k)) ?? this.search(text, {}, { stores: [], cards: [] }, 1).winner?.type : undefined;
		return [...kinds].sort((a, b) => Number(b === first) - Number(a === first)).flatMap((slug) => {
			const t = this.#type.get(slug), stock = this.look.byType.get(slug);
			if (!t || !stock) return [];
			const attrs = this.#attrsFor(t, read.attrs);
			const want: Want = { text: '', type: slug, attrs };
			if (read.types.length && read.left.length) {
				// "strawberry" must be a flavour we know for this kind, otherwise "any brand" would promise the wrong thing.
				// The search takes "mealie" for "maize" and "crisp bread" for "crispbread", so the list does too: without that, the first product with the word was put on it.
				const one = fold(read.left.join(''));
				if (stock.some((c) => read.left.every((w) => says(nameWords(c), w)))) want.words = read.left;
				else if (read.left.length > 1 && stock.some((c) => nameWords(c).has(one))) want.words = [one];
				// "Tinned fish" is a name for pilchards that no tin of them carries.
				else if (!OBVIOUS.has(slug) || !read.left.every((w) => this.#parse(text.slice(0, 200)).named.includes(w))) return [];
			}
			if (read.brand) want.brand = read.brand;
			const { count, qty, unit } = packsFor(slug, text, read);
			if (qty && unit) Object.assign(want, { qty, unit });
			const more = asTyped(text, want.words ?? [], t, want.brand), said = more.length && !read.corrected && !Object.values(attrs).some((v) => /\d/.test(v)) ? spoken(text) : '';
			want.text = said ? [nice(said), packSize(sizeText(want.qty, want.unit), want.unit ?? null)].filter(Boolean).join(', ') : describe(t, attrs, [want.brand, ...more].filter(Boolean).join(' '), want.qty, want.unit);
			return [{ ...want, count: Math.min(99, count) }];
		});
	}
	/** "Fruit" is a question, not a product (shared/vague.ts). Needs no prices. */
	#vague(text: string): readonly Open[] | null {
		let open = this.#open.get(text);
		if (open === undefined) {
			if (this.#open.size > 500) this.#open.clear();
			this.#open.set(text, (open = choicesFor(this.#meant(text).text, this.#parse(this.#meant(text).text), (kind) => this.#sold.get(kind) ?? 0)));
		}
		return open;
	}
	/** The same for a line of the list. Lists and links of before have a kind next to "Fruit" that nobody chose; those ask too. */
	#asks(it: ListItem): readonly Open[] | null {
		return it.productId === undefined && it.want && !isKept(it.want.attrs) ? this.#vague(it.want.text) : null;
	}
	/** At most six kinds that the shopper's stores have now. Where they have hardly any, those of the other stores: a pharmacy has no fruit. */
	#choices(text: string, open: readonly Open[], who: Shopper): Choice[] {
		this.#need(open.map((c) => c.type));
		const { qty, unit } = this.#parse(text.slice(0, 200)), mine = this.#stores(who);
		const at = (stores: readonly string[]) => open.filter((c) => (this.look.byType.get(c.type) ?? []).some((p) => fits(c, p) && p.offers.some((o) => o.inStock && !o.stale && stores.includes(o.store))));
		const here = at(mine), all = here.length > 1 ? here : at(this.#allStores);
		return (all.length > 1 ? all : []).slice(0, MOST_CHOICES).map((c) => {
			const t = this.#type.get(c.type)!, label = say().choices[c.id] ?? describe(t, c.attrs), want: Want = { text: label, type: c.type, attrs: { ...c.attrs } };
			// "Fruit, 2 kg" is 2 kg of whatever it will be.
			if (!qty || unit !== t.unit) return { label, want };
			return { label, want: { ...want, text: [label, packSize(sizeText(qty, unit), unit)].join(', '), qty, unit } };
		});
	}
	/** Suggestions while typing on the list page: the kind first ("any brand"), then exact products. */
	suggest(text: string, who: Shopper, limit = 7): Suggestion[] {
		this.#now(who);
		if (text.trim().length < 2) return [];
		const open = this.#vague(text);
		if (open) { const { count } = this.#parse(text.slice(0, 200)); return this.#choices(text, open, who).slice(0, limit).map(({ want }) => ({ kind: 'want', text: want.text, want, count: Math.min(99, count), note: say().anyBrand })); }
		const { read, found } = this.#look(text);
		const count = Math.min(99, read.count);
		const out: Suggestion[] = this.#wants(read, text).slice(0, 3).map(({ count, ...want }) => ({ kind: 'want', text: want.text, want, count, note: want.brand ? say().anySize : say().anyBrand }));
		for (const s of out) if (s.kind === 'want' && s.want.brand && s.want.qty) s.note = say().thisBrand;
		const only = new Set(this.#stores(who));
		for (const f of found.slice(0, 60)) {
			if (out.length >= limit) break;
			const r = this.#row(f.product, who, only);
			const o = r?.offers[0];
			if (r && o) out.push({ kind: 'product', text: r.name, id: r.id, count, note: o.ended && !o.normal ? '' : say().from(rand(o.each)) });
		}
		return out;
	}
	/** "milk 2L x3" -> 3 of any milk, 2 l; a text that only fits one product's name -> that product. Null when we know neither. */
	readWant(text: string): WantRead | null {
		if (this.#vague(text)) {
			const { count, qty, unit } = this.#parse(text.slice(0, 200)), size = unit && unit !== 'each' ? packSize(sizeText(qty, unit), unit) : '';
			const label = [nice(spoken(text)) || nice(text.trim()), size].filter(Boolean).join(', ').slice(0, 80);
			return { want: { text: label, type: '', attrs: {} }, count: Math.min(99, count), label, ask: true };
		}
		const { read, found } = this.#look(text);
		// "peas" are not the start of "pears"
		const best = this.#wants(read, text).find((w) => read.types.length || this.look.byType.get(w.type)!.some((c) => read.left.every((x) => nameWords(c).has(x))));
		if (best) { const { count, ...want } = best; return { want, count, label: want.text }; }
		// "Supper" is no typing error for the one product called "Super".
		// By another shop's title only when it is the only one: "garnier woman" fits several, and we would pick one at random.
		const fit = found.filter((f) => f.score >= 100), sure = read.left.length && !read.corrected && (!fit[0]?.also || fit.length === 1) ? fit[0]?.product : undefined;
		return sure ? { productId: sure.id, count: Math.min(99, read.count), label: sure.name } : null;
	}

	listLines(items: ListItem[], who: Shopper, kinds: readonly string[] = []): ListLine[] {
		this.#now(who);
		const trip = { stores: this.#stores(who), cards: who.cards, tripCost: 0 };
		this.#needFor(items, kinds);
		return items.map((it) => {
			const open = this.#asks(it), ask = open && this.#choices(it.want!.text, open, who);
			if (ask) {
				// The aisle most of them are in, so that "Fruit" stands with the fruit in the store.
				const aisle = mode(ask.map((c) => this.#type.get(c.want.type)!.aisle)) ?? 'Other';
				return { key: it.key, known: false, title: it.want!.text, detail: '', aisle, vat0: false, any: null, pick: null, size: '', ...(ask.length ? { ask } : {}) };
			}
			const o = optionsFor(it, this.look, trip);
			const pick = bestBuy(o.at.values());
			const c = it.productId !== undefined ? this.look.byId.get(it.productId) : undefined;
			const t = this.#type.get(c?.type ?? it.want?.type ?? '');
			const got = pick && this.look.byId.get(pick.productId), over = c ? this.#over(c, trip.stores) : [];
			return {
				key: it.key, known: !!c, title: c?.name ?? it.want?.text ?? o.text, detail: o.assumed ? say().took(o.assumed === 'any size' ? null : decimals(o.assumed)) : '', aisle: t?.aisle ?? 'Other', vat0: !!(c ?? got)?.vat0,
				any: c && t ? this.#anyBrand(c, t) : null, pick, size: got ? this.#size(got.qty, got.unit, got.packs) : '', ...(over.length ? { over, ...(pick ? {} : { ended: over[0]! }) } : {})
			};
		});
	}
	/** The stores that sell it without a price we know, because the special has ended. The newest one first. */
	#over(c: CatalogItem, stores: readonly string[]): NonNullable<ListLine['over']> {
		const all = c.offers.flatMap((o) => { const e = o.stale && o.inStock && stores.includes(o.store) ? this.#ends.get(o) : undefined; return e ? [{ store: o.store, last: e.last }] : []; });
		return all.sort((a, b) => b.last - a.last).map((o) => ({ store: o.store, day: addDays(this.meta.day, o.last) }));
	}
	#anyBrand(c: CatalogItem, t: TaxonomyType): Want {
		const attrs = Object.fromEntries(t.keyAttrs.flatMap((k) => (c.attrs[k] ? [[k, c.attrs[k]!]] : [])));
		const want: Want = { text: describe(t, attrs, c.variant, c.qty, c.unit), type: t.slug, attrs };
		if (c.variant) want.variant = c.variant;
		if (c.qty && c.unit) Object.assign(want, { qty: c.qty, unit: c.unit });
		return want;
	}

	/** An exact product of a kind we were not told means everything, so don't fetch the kinds of the others first. */
	#needFor(items: ListItem[], kinds: readonly string[]): void {
		if (!kinds.length) for (const i of items) if (i.productId !== undefined) this.#ids.get(i.productId);
		this.#need([...kinds, ...items.flatMap((i) => this.#asks(i)?.map((c) => c.type) ?? i.want?.type ?? [])]);
	}

	plan(items: ListItem[], who: Shopper, tripCost: number, kinds: readonly string[] = []): ShopAnswer {
		this.#now(who);
		this.#needFor(items, kinds);
		// What still has to be chosen has no price at any store.
		const list = items.map((i) => (this.#asks(i) ? { ...i, want: { text: i.want!.text, type: '', attrs: {} } } : i));
		return optimise(list, this.look, { stores: this.#stores(who), cards: who.cards, tripCost });
	}

	/** `kinds` (here and below): of the products asked for by number, when the screen knows them. It saves waiting for the whole index. */
	swaps(id: number, who: Shopper, kinds: readonly string[] = []): SwapRow[] {
		this.#now(who);
		this.#need(kinds);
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
	standing(id: number, who: Shopper, kinds: readonly string[] = []): Standing | null {
		this.#now(who);
		this.#need(kinds);
		const c = this.look.byId.get(id), t = this.#type.get(c?.type ?? '');
		if (!c?.unit || !t || t.loose) return null;
		const kin = this.look.byType.get(t.slug) ?? [], by = compared(c).unit!;
		// When the title leaves out what other titles do say (the fat of a milk), a place in the row would mean nothing.
		// What most titles leave out (lactose) is the ordinary kind.
		if (t.keyAttrs.some((k) => !c.attrs[k] && kin.filter((x) => x.attrs[k]).length * 2 >= kin.length)) return null;
		const trip = { stores: this.#stores(who), cards: who.cards }, own = bestUnit(c, trip);
		if (!own) return null;
		const all = kin.flatMap((x) => { const b = compared(x).unit === by && sameKind(c, x, t) ? bestUnit(x, trip) : null; return b ? [{ x, b }] : []; });
		if (all.length < 5) return null;
		all.sort((a, b) => a.b.unitPrice - b.b.unitPrice || a.x.id - b.x.id);
		const top = all[0]!, row = this.#row(top.x, who, new Set([top.b.offer.store]))!;
		const show = unitShow(by, all.map((a) => a.x.qty ?? 0), t.slug);
		const what = describe(t, Object.fromEntries(t.keyAttrs.flatMap((k) => (c.attrs[k] ? [[k, c.attrs[k]!]] : []))));
		return { cheaper: all.filter((a) => a.b.unitPrice < own.unitPrice - 0.5).length, of: all.length, what: what[0]!.toLowerCase() + what.slice(1), unitLabel: show.label, factor: show.factor, best: { id: row.id, name: row.name, size: row.size, offer: row.offers[0]! } };
	}

	/**
	 * Reads a slice of the product names ahead of time, so the first search on words alone is quick too.
	 * Returns where to go on, or null when done.
	 */
	warm(from: number, n = 1500): number | null {
		for (let i = from; i < Math.min(from + n, this.#rows.length); i++) { const c = this.#item(i); nameWords(c); headOf(c); }
		return from + n < this.#rows.length ? from + n : null;
	}
	aisles(): Record<string, string> {
		return Object.fromEntries(this.types.map((t) => [t.slug, t.aisle]));
	}

	/** Today's best unit price for everyday things, for the front page. */
	staples(who: Shopper): StapleTag[] {
		this.#now(who);
		this.#need(FRONT.flatMap((q) => this.#parse(q).types));
		return FRONT.flatMap((q) => {
			const a = this.search(q, {}, who, 1);
			const u = a.winner?.offers[0]?.unitPrice;
			return a.winner && u && a.reading ? [{ q, name: nice(q), unitLabel: a.unitLabel, unitPrice: u * a.factor, factor: a.factor, stores: a.stores, row: a.winner }] : [];
		});
	}
}

const AND = /\s*(?:,|\+|&|;|(?<!\d)\/|\band\b|\ben\b|\bn\b|\bplus\b)\s*/i;
/** Does a product say this word, also as a part of two written as one ("sweet corn", "Sweetcorn")? */
const mentions = (c: CatalogItem, w: string, all: readonly string[], others: boolean): boolean => { const n = nameWords(c), i = all.indexOf(w); return says(n, w) || (others && elsewhere(c, w)) || (i > 0 && n.has(fold(all[i - 1]! + w))) || (i >= 0 && i + 1 < all.length && n.has(fold(w + all[i + 1]!))); };
const fits = (c: { attrs: Record<string, string> }, p: { attrs: Record<string, string> }) => Object.entries(c.attrs).every(([k, v]) => p.attrs[k] === v);
interface Look { /** What was asked is a thing of its own that nobody has ("persimmon"): the rest of its shelf is no answer, so it gets no best price. */ never?: boolean; read: Query; found: Ranked<CatalogItem>[]; /** Words typed that no product has. */ missing: string[]; /** The searches in it, when it asks for more than one thing. */ parts: string[] }

/** The cheapest usable offer at every store. Over twice the best price is not the same thing any more (puffed rice, lactose-free milk): such a store is only named, in `dear`. */
function perStore(rows: Row[]): { stores: StoreBest[]; dear: StoreId[] } {
	const best = new Map<string, StoreBest>();
	for (const r of rows) for (const o of r.offers) {
		if (!usable(o) || o.unitPrice === null) continue;
		const b = best.get(o.store);
		if (!b || o.unitPrice < b.offer.unitPrice!) best.set(o.store, { id: r.id, name: r.name, size: r.size, offer: o });
	}
	const all = [...best.values()].sort((a, b) => a.offer.unitPrice! - b.offer.unitPrice!);
	const near = (s: StoreBest) => s.offer.unitPrice! <= 2 * all[0]!.offer.unitPrice!;
	return { stores: all.filter(near), dear: all.filter((s) => !near(s)).map((s) => s.offer.store) };
}
/** Attributes whose values are things, not descriptions. */
const NAMES = new Set(['kind', 'thing', 'nut', 'seafood', 'spice', 'fish', 'fruit', 'cut']);
export function describe(t: TaxonomyType, attrs: Record<string, string>, variant?: string | null, qty?: number | null, unit?: Unit | null): string {
	// "full cream milk", but "nappies, nappy size 4".
	const pairs = Object.entries(attrs), plain = pairs.filter(([, v]) => !/^\d/.test(v)).map(([, v]) => v);
	const numbers = pairs.filter(([, v]) => /^\d+$/.test(v)).map(([k, v]) => `${attrLabel(k).toLowerCase()} ${v}`), counted = pairs.filter(([, v]) => /^\d+\D/.test(v)).map(([, v]) => valueWord(v));
	// "Toilet cleaner", not "liquid toilet cleaner and blocks cleaner": a word the name has already is not said twice.
	const name = t.name.toLowerCase(), fresh = (v: string) => !v.toLowerCase().split('-').every((w) => name.includes(w.slice(0, 5)));
	const once = (v: string) => { const said = foldAll(variant ?? ''); return !said.length || !foldAll(v.replace(/-/g, ' ')).every((w) => said.includes(w)); }; // "prawns prawn seafood"
	// "Flea and tick treatment" and "foot cream" are whole names: with the name of the shelf behind them the heading would say it twice.
	const starts = (s: string) => s.toLowerCase().split(/[^\p{L}]+/u).filter((w) => w.length > 3).map((w) => w.slice(0, 4)), shelf = new Set([...starts(name), ...starts(typeName(t))]);
	const thing = pairs.map(([, v]) => v).find((v) => thingName(t.slug, v)) ?? pairs.find(([k, v]) => NAMES.has(k) && fresh(v) && starts(valueWord(v)).some((w) => shelf.has(w)))?.[1];
	const whole = thing ? `${thing} ${thingName(t.slug, thing) ?? ''}`.toLowerCase() : '', said = (v: string) => [v.replace(/-/g, ' '), valueWord(v)].some((x) => whole.includes(x.toLowerCase()));
	const words = [...counted, ...plain.filter((v) => v !== thing && fresh(v) && !said(v)).filter(once).map(valueWord), variant ?? '', thing ? (thingName(t.slug, thing) ?? valueWord(thing)) : typeName(t).toLowerCase()].filter(Boolean).join(' ');
	return [words && words[0]!.toUpperCase() + words.slice(1), ...numbers, packSize(sizeText(qty, unit), unit ?? null)].filter(Boolean).join(', ');
}
/** What somebody typed for the list, without the numbers: "fish fingers" stays that, and does not become "Fingers crumbed fish". */
const spoken = (text: string): string => text.replace(/(^|[\s,])[x*]?\s*\d+([.,]\d+)?\s*(ml|l|lt|lit(er|re)s?|kg|g|gr|grams?|gram|packs?|pk|pak|'?s|x|\*)?(?=$|[\s,])/giu, '$1').replace(/(^|\s)[x*](?=\s|$)/gi, '$1').replace(/[\s,]+/g, ' ').trim();
/** Search words are cut to their stem ("prawn", "wor"); a heading shows them as typed, and leaves out what the brand or the kind says already. */
function asTyped(text: string, stems: readonly string[], t: TaxonomyType, brand?: string | null): string[] {
	const said = new Set(foldAll(`${t.name} ${typeName(t)} ${brand ?? ''}`)), typed = text.toLowerCase().match(/[\p{L}\p{N}'’-]+/gu) ?? [];
	// "Mealie maize meal" says the same thing twice too.
	return [...new Set(stems.filter((w) => !says(said, w)).map((w) => typed.find((x) => foldAll(x).includes(w)) ?? w))];
}
/** The value that at least this share of the list has, or null. */
function mostly<T>(xs: (T | null)[], share: number): T | null {
	const top = mode(xs.filter((x): x is T => x !== null));
	return top !== undefined && xs.filter((x) => x === top).length >= xs.length * share ? top : null;
}
function mode<T>(xs: T[]): T | undefined {
	const n = new Map<T, number>();
	for (const x of xs) n.set(x, (n.get(x) ?? 0) + 1);
	let best: T | undefined, top = 0;
	for (const [x, c] of n) if (c > top) [best, top] = [x, c];
	return best;
}
