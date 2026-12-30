/** What the search worker hands to the screens. Money is in cents; `unit` prices are cents per litre, kg or item, exact. */
import type { Buy } from '@tt/shared/optimise';
import type { CardId, ListItem, Meta, StoreId, Unit } from '@tt/shared/types';

export interface RowOffer {
	store: StoreId;
	/** What this shopper pays for each, at best. */
	each: number;
	/** The normal shelf price for one. */
	shelf: number;
	needs: { card: CardId | null; buy: number | null };
	unitPrice: number | null;
	special: boolean;
	/** The price in `each` is the special price, not the normal price of something that is cheaper with a card or per two. */
	onSpecial: boolean;
	stale: boolean;
	inStock: boolean;
	perKg: boolean;
	/** The day this store was last checked. */
	seen: string | null;
	/** The special we saw had this as its last day, and we have not been back since: today's price is not known. Always with `stale`. */
	ended?: string;
	/** The last day of the special that goes with this price, also when only its card price or multi-buy ends. Left out when there is none or it is over. */
	until?: string;
	/** Next to `ended`: `each` is the normal price, seen while the special (a card price or a multi-buy) was on. Without it `each` is the price of the special itself. */
	normal?: true;
}
export interface Row {
	id: number;
	name: string;
	brand: string | null;
	type: string | null;
	typeName: string | null;
	/** The kind in words the search always understands, whatever the language on screen. */
	find: string | null;
	aisle: string | null;
	/** Zero-rated for VAT. */
	vat0: boolean;
	attrs: Record<string, string>;
	variant: string | null;
	qty: number | null;
	unit: Unit | null;
	packs: number;
	size: string;
	/** Its own way to show the unit price, when it differs from the rest of the list. */
	show?: { factor: number; label: string };
	/** What the title does not say, e.g. "Fat not stated". Such a product is never called the cheapest. */
	unsure: string[];
	/** Not what the plain word means: a special version or a bulk pack that nobody asked for (shared/everyday.ts). */
	apart?: 'special' | 'bulk';
	/** Words typed that only another shop's title of this product has, as typed: the title shown doesn't say why it is here. */
	also?: string[];
	/** Sold by the length: `qty` is metres. */
	long?: true;
	/** Cheapest first, only the shopper's stores. */
	offers: RowOffer[];
}
/** The best buy at one store for the question that was asked. */
export interface StoreBest {
	id: number;
	name: string;
	size: string;
	offer: RowOffer;
}
/** Where a product stands today among everything of its kind, any brand and size. */
export interface Standing {
	/** How many cost less per unit, out of how many. */
	cheaper: number;
	of: number;
	/** "full cream fresh milk" */
	what: string;
	unitLabel: string;
	factor: number;
	best: StoreBest;
}
export interface FacetOption {
	value: string;
	label: string;
	count: number;
}
/** `key` is what goes in the address bar: "type", "size", "brand", "store" or "a.fat". */
export interface Facet {
	key: string;
	label: string;
	options: FacetOption[];
}
export type Filters = Record<string, string[]>;
export interface Shopper {
	stores: StoreId[];
	cards: CardId[];
	/** The day it is, so that a special that has ended no longer counts. Filled in by data.svelte.ts; without it, the day of the files. */
	today?: string;
}
export interface Answer {
	q: string;
	/** How many were asked for ("2 x bread"); 1 when the search does not say. */
	count: number;
	/** Words typed that no product has ("inkomazi"); the list then shows the rest of what was asked. */
	missing: string[];
	/** Too vague for one best price ("fruit"): the kinds it can be, each with its best price. Empty otherwise; then `winner` can be set. */
	ask: AskPrice[];
	/** "milk and bread": the searches in it. Then there are no rows. */
	parts: string[];
	/** The best price with a store card this shopper has not ticked, when it beats `winner`. */
	cardWinner: Row | null;
	/** How we read the search, e.g. "Full cream milk, 2 l". Null when it is only words in a name. */
	reading: string | null;
	/** Set when nothing has the size that was asked ("3 l") and the best price is for another size. */
	otherSize: string | null;
	/** How many kinds of product are in the list. */
	kinds: number;
	/** All kinds of things (a search for a brand): sorted by kind, no "best price". */
	mixed: boolean;
	unitLabel: string;
	factor: number;
	winner: Row | null;
	/** A case or very big pack that is at least a tenth cheaper per unit than the winner; for a second line under it. */
	bulk: Row | null;
	/** A size was asked and the winner has it: the same thing in one pack of nearly that size, at least 5% cheaper at the till and per unit (near.ts). */
	near: Row | null;
	small: Row | null;
	/** The best price at each store, cheapest first; the first one is the winner. Empty when there is no winner. */
	stores: StoreBest[];
	/** Stores that sell what was asked at more than twice the best price: named, not listed. */
	dear: StoreId[];
	rows: Row[];
	total: number;
	facets: Facet[];
	/** Other searches that do have results. */
	tryThese: string[];
	ms: number;
}
export type Suggestion =
	| { kind: 'want'; text: string; want: NonNullable<ListItem['want']>; count: number; note: string }
	| { kind: 'product'; text: string; id: number; count: number; note: string };

/** One thing to put on the list, read from a text. */
export interface WantRead {
	want?: NonNullable<ListItem['want']>;
	productId?: number;
	count: number;
	label: string;
	/** Too vague to price ("fruit"): `want` has no kind, and the line on the list asks which one. */
	ask?: true;
}
/** One of the kinds that a vague word on the list can be. */
export interface Choice {
	label: string;
	want: NonNullable<ListItem['want']>;
}
/** One of those kinds in the search: what to search for next, and the best price that search answers with. */
export interface AskPrice {
	label: string;
	q: string;
	unitLabel: string;
	factor: number;
	offer: RowOffer;
}
export interface ListLine {
	key: string;
	title: string;
	/** The exact product is still in the list of prices. */
	known: boolean;
	detail: string;
	aisle: string;
	vat0: boolean;
	/** The kind of product, to turn an exact product into "any brand" and back. */
	any: NonNullable<ListItem['want']> | null;
	/** Cheapest way to buy it in any of the shopper's stores. */
	pick: Buy | null;
	size: string;
	/** No store has a price for this product now, because the special we saw there has ended. */
	ended?: { store: StoreId; day: string };
	/** Every store of the shopper where the special on this product has ended and we have not seen the new price. */
	over?: { store: StoreId; day: string }[];
	/** Set when the line covers quite different things: which one is it? Until then it has no price and counts nowhere. */
	ask?: Choice[];
}
export interface SwapRow {
	row: Row;
	save: number;
	otherVariant: boolean;
}
export type { Answer as ShopAnswer, Buy, Plan, Split } from '@tt/shared/optimise';
export interface StapleTag {
	q: string;
	name: string;
	unitLabel: string;
	unitPrice: number;
	factor: number;
	stores: StoreBest[];
	row: Row;
}
export type EngineState = { meta: Meta; from: 'phone' | 'network'; /** Old product id, new one. */ moved: [number, number][]; /** Not all prices are in yet: a question about a product goes quicker when it says of what kind it is. */ part?: true };
