/** What scripts/pages.ts works out from the prices before a build, and the pages made in advance read. Money in cents; unit prices exact. */
import type { Unit } from '@tt/shared/types';
import type { Later } from '../later.ts';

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
	/** The last day of the special that goes with this price. The store gives none, or there is no special, when it is left out. */
	until?: string;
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
/** A page, and what it says from a later day on because a special in it has ended; null = too little is left to compare. */
export type GroceryMade = GroceryPage & { later?: Later<GroceryPage | null>[] };
export type PairMade = PairPage & { later?: Later<PairPage | null>[] };
export interface Made { /** The last day a store was read: "prices seen up to". */ day: string; /** The day the pages were worked out, for the sitemap: a special can end on a day without a visit. */ built?: string; historyFrom: string; groceries: GroceryMade[]; pairs: PairMade[] }
