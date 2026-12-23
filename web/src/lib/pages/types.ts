/** What scripts/pages.ts works out from the prices before a build, and the pages made in advance read. Money in cents; unit prices exact. */
import type { StoreMeta, Unit } from '@tt/shared/types';

export interface Line {
	id: number;
	name: string;
	store: string;
	/** What one costs, at best, without a loyalty card. */
	each: number;
	/** How many you must buy for that price; null = one. */
	buy: number | null;
	/** Per litre, kilogram or item, as `unitLabel` says. */
	unitPrice: number;
	/** Whole pack. */
	qty: number;
	unit: Unit;
	packs: number;
	perKg: boolean;
	special: boolean;
	seen: string;
}
export interface GroceryPage {
	slug: string;
	aisle: string;
	/** English label, e.g. "per litre"; shown with unitName(). */
	unitLabel: string;
	/** How many products were compared, in how many stores. */
	products: number;
	/** Cheapest first: the best one of every store. */
	stores: Line[];
	/** The cheapest ten. */
	top: Line[];
	/** The best price for each common pack size, small to big. */
	sizes: Line[];
	/** What the middle product costs per unit. */
	middle: number;
	vat0: boolean;
}
export interface PairGrocery { slug: string; unitLabel: string; a: number; b: number }
export interface PairPage {
	slug: string;
	a: string;
	b: string;
	/** Products both sell, with the same brand, kind and size. */
	shared: number;
	aCheaper: number;
	bCheaper: number;
	same: number;
	/** Middle price difference of the products that are not the same price, as a fraction of the dearer one. */
	gap: number;
	aisles: { aisle: string; shared: number; aCheaper: number; bCheaper: number; same: number }[];
	groceries: PairGrocery[];
	/** The staple basket, when both stores sell enough of it. */
	basket: { a: number; b: number; things: number } | null;
}
export interface FrontTag { q: string; unitLabel: string; unitPrice: number; store: string; buy: number | null }
/** For the front page, so that the first visit has prices at once. Goes to every visitor: keep it small. */
export interface Front { day: string; builtAt: string; historyFrom: string; stores: StoreMeta[]; tags: FrontTag[] }
export interface Made { day: string; historyFrom: string; groceries: GroceryPage[]; pairs: PairPage[] }
