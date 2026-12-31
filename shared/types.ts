/**
 * The contract between the pipeline (writes) and the web app (reads). Money is integer cents, days are YYYY-MM-DD (SAST).
 * Change it only by adding optional fields; tell the coordinator about anything else.
 */

export type StoreId = string; // "pnp" | "checkers" | "shoprite" | "woolworths" | "clicks" | "dischem" | ...
export type Unit = "ml" | "g" | "each";
/** Loyalty cards a user can tick. */
export type CardId = "smart-shopper" | "xtra-savings" | "clubcard" | "wrewards" | "dischem-benefits" | (string & {});

/** One product exactly as a store lists it today (collector output). */
export interface RawItem {
  store: StoreId;
  sku: string;
  name: string;
  brand?: string | null;
  /** The store's own size field, if any. */
  sizeText?: string | null;
  /** The store's own category path, broad to narrow, e.g. ["Beverages","Soft Drinks","Colas"]. */
  category?: string[];
  /** What anyone pays for one, now. */
  price: number;
  /** The store's claimed previous price. */
  was?: number | null;
  /** Price for one with a loyalty card. */
  cardPrice?: number | null;
  card?: CardId | null;
  /** Promotion text as shown (max 200 characters). */
  promo?: string | null;
  promoEnds?: string | null;
  /** True when `price` is per kg (loose produce, butchery). */
  perKg?: boolean;
  inStock?: boolean | null;
  url: string;
}

/** What a title means, once read (rules or Haiku). */
export interface Facts {
  grocery: boolean;
  /** Taxonomy slug, e.g. "milk-fresh"; null when unsure. */
  type: string | null;
  brand: string | null;
  /** Flavour, cut, scent or range that makes it a different product ("strawberry", "lean", "zero sugar"). Lower case. */
  variant: string | null;
  /** Only names and values allowed by the taxonomy type, e.g. { fat: "full-cream" }. */
  attrs: Record<string, string>;
  /** Whole pack: 6 x 330 ml = 1980 "ml". Null when unknown. */
  qty: number | null;
  unit: Unit | null;
  packs: number;
  confidence: number;
}

export interface TaxonomyType {
  slug: string;
  name: string; // "Fresh milk"
  aisle: string; // "Dairy & eggs"
  /** Everything a South African might type, including Afrikaans; lower case. */
  synonyms: string[];
  unit: Unit;
  attrs: Record<string, { values: string[]; /** search words that mean a value: { "full-cream": ["whole","volroom"] } */ words?: Record<string, string[]> }>;
  /** Attributes that must be equal for two products to be "the same kind". */
  keyAttrs: string[];
  /** Every product of this type is zero-rated for VAT. Bread, flour and oil depend on the product: use the flag on the product instead. */
  vat0?: boolean;
  /** A mixed family ("baby gear", "stomach medicine"): never offer one of these as a cheaper swap for another. */
  loose?: true;
}

export interface Deal { n: number; total: number; card?: CardId | null } // "Buy 2 for R56" = { n: 2, total: 5600 }

export type Verdict = "genuine" | "fake" | "weak" | "beaten" | "watching";
export interface Truth {
  verdict: Verdict;
  /** One plain sentence with the evidence, e.g. "Each time we looked in the 60 days before the special it cost R29.99 or more, so R24.99 is a real 17% saving." */
  why: string;
  daysWatched: number;
  usual?: number | null;
  /** Only with "watching": an answer can still come while this special lasts. Without it the site says "No verdict" (web/src/lib/verdict.ts). */
  open?: true;
}

// ---------------------------------------------------------------- web/static/data

export interface StoreMeta {
  id: StoreId; name: string; colour: string; items: number; lastDay: string | null; ok: boolean; note: string;
  cards: { id: CardId; name: string }[];
  /** The newest visit, when it brought less than the whole list: some products missing, or no prices at all. Left out when all is well, also when it was not this store's turn. */
  missed?: { day: string; got: "part" | "nothing" };
}
/** data/meta.json */
export interface Meta { builtAt: string; day: string; historyFrom: string; stores: StoreMeta[]; counts: { items: number; products: number; specials: number };
  /** One plain line about how fresh the prices are; `ok` is false when a store's prices are older than they should be. Written by the daily job. */
  status?: { ok: boolean; text: string };
  /** data/usual.json is there. Left out while no price has been watched for 21 days. */
  usual?: true }

/**
 * One price in the index: [storeIndex in meta.stores, price, cardPrice|0, dealN|0, dealTotal|0, flags, ends?, next?].
 * `ends`, only on a price with a special that has a last day: that day, counted from `day` in meta.json (0 = the special ends today). Below 0 it had
 * ended when the files were made, and FLAG_STALE is set too. From the day after it, the price of the product is not known until the next visit.
 * `next`, only next to `ends`: the store lists the product a second time, and this is the price that counts from the day after `ends`.
 */
export type IndexPrice = [store: number, price: number, cardPrice: number, dealN: number, dealTotal: number, flags: number, ends?: number, next?: IndexPrice];
export const FLAG_SPECIAL = 1, FLAG_OUT_OF_STOCK = 2, FLAG_PER_KG = 4, FLAG_STALE = 8;
/** Only next to `ends` (16 is taken, see price.ts): what ends is a card price or a multi-buy, and `price` is the normal price we saw next to it. */
export const FLAG_NORMAL = 32;
/** The price for anyone, buying one, is the normal one: only a lower card price, a multi-buy or a price for several things together ("Combo for R64.99") goes with the special. */
export const sawNormal = (o: { was?: number | null; cardPrice?: number | null; deal?: object | null; promo?: string | null }): boolean => !o.was && !!(o.cardPrice || o.deal || /\b(?:combo|bundle deal)\b/i.test(o.promo ?? ""));

/** data/index.json: { v: 1, products: IndexRow[] }. Rows without a size have qty 0. */
export type IndexRow = [
  id: number, name: string, brand: string, typeIndex: number /* in types.json, -1 unknown */, attrs: string /* "fat=full-cream;pack=bottle" */,
  variant: string, qty: number, unit: 0 | 1 | 2 /* ml, g, each */, packs: number, prices: IndexPrice[],
  vat0?: 0 | 1 /* 1: no VAT on this product; left out otherwise, or 0 when `more` follows */,
  more?: string /* folded words that only another shop's title of this product has, "toilet cleaner"; left out when there are none */,
];
/** `more` names further files in the same folder (index-2.json, ...) when one would be too big; each is an IndexFile without `more`. */
/** `moved`: product ids of before that are now part of another product, [old, new], so saved lists and links keep working. */
/** `built`: `builtAt` of the meta.json it was made with. */
export interface IndexFile { v: 1; products: IndexRow[]; more?: string[]; moved?: [number, number][]; built?: string }
/**
 * data/start.json, for the first search on a new phone: every brand in index order, words that stand in several titles ("word count" per line)
 * and how many products each kind has (by number in types.json). With it and the kind files asked for, a search gives the answer the whole index gives.
 */
export interface StartFile { v: 1; built: string; brands: string[]; words: string; kinds: number[];
  /** Where index-2.json, ... begin: [weight, id] of their first product (shared/start.ts), so that kinds put together stand in index order. */
  cuts?: [number, number][] }
/** data/k/<slug of the kind>.json: all rows of that kind, in index order. k/unknown.json: those we know no kind of. */
export interface KindFile { v: 1; built: string; products: IndexRow[] }
/** data/b/<number>.json, for a search that names only a brand: every product a few brands answer with, in index order. `brands`: name in start.json, places in `products`. */
export interface BrandFile { v: 1; built: string; products: IndexRow[]; brands: [string, number[]][] }
/** data/w/<number>.json, for a search on words in a name: "word 3,17" per line, the kinds (by number in types.json, -1 unknown) that have a product with that word. */
export interface WordFile { v: 1; built: string; words: string }
/** data/types.json */
export interface TypesFile { v: 1; types: TaxonomyType[] }

export interface Offer {
  store: StoreId; name: string; url: string; price: number; was: number | null; cardPrice: number | null; card: CardId | null;
  deal: Deal | null; promo: string | null; promoEnds: string | null; perKg: boolean; inStock: boolean | null; seen: string; truth: Truth | null;
  /** The day of the last visit, when the store did list this product, but at a price so far from `price` that we wait for a second visit to believe it. */
  held?: string;
  /** Changes only, oldest first: [day, price, bestPriceForOne incl. card]. The last one holds until `seen`. */
  history: [string, number, number][];
}
export interface ProductDetail {
  id: number; slug: string; name: string; brand: string | null; type: string | null; attrs: Record<string, string>; variant: string | null;
  qty: number | null; unit: Unit | null; packs: number; offers: Offer[];
  /** No VAT on this product. */
  vat0?: true;
}
/** data/p/<id % PRODUCT_SHARDS>.json: { [id]: ProductDetail } */
export const PRODUCT_SHARDS = 512;

/** data/specials.json */
export interface SpecialRow { id: number; store: StoreId; name: string; type: string | null; price: number; was: number | null; card: CardId | null; deal: Deal | null; savePct: number; truth: Truth; ends: string | null; unitPrice: number | null; unit: Unit | null }
/**
 * data/usual.json, only when meta.json says `usual`: what a kind of product normally costs. Per type: [key attributes as in the index ("" = all),
 * unit (0 ml, 1 g, 2 each), [size step (sizeBand in shared/trend.ts; null = sold by weight, any size), usual, now, how many prices][]].
 * `usual` and `now` are cents per litre, kg or item: the middle of the same products, over the last 60 days and today. Read it with usualKind().
 */
export interface UsualFile { v: 1; built: string; /** First day of the prices. */ from: string; kinds: Record<string, [attrs: string, unit: 0 | 1 | 2, sizes: [number | null, number, number, number][]][]> }
/** data/movers.json */
export interface MoverRow { id: number; store: StoreId; name: string; from: number; to: number; day: string; pct: number }
/** data/shrink.json */
export interface ShrinkRow { store: StoreId; name: string; brand: string | null; fromQty: number; toQty: number; unit: Unit; fromPrice: number; toPrice: number; day: string; unitPct: number; id: number | null }
/** data/basket.json: the same staple basket at each store; `items` says what was used, missing ones are named. */
export interface BasketFile {
  v: 1; staples: { key: string; name: string; type: string; attrs: Record<string, string>; qty: number; unit: Unit }[];
  days: { day: string; stores: Record<StoreId, { total: number; /** cents, scaled to the staple's size */ items: (number | null)[]; missing: number }> }[];
  /**
   * What the last day becomes when a special in it ends before there are new files: the stores as they stand from `day` on. Only the days on which
   * something changes, oldest first, at most a week ahead. Read it with basketOn() (web/src/lib/later.ts).
   */
  later?: BasketFile["days"];
}

// ---------------------------------------------------------------- in the browser

export interface ListItem {
  key: string;
  /** Exact product, or a generic want ("full cream milk, 2 l"). */
  productId?: number;
  want?: { text: string; type: string; attrs: Record<string, string>; variant?: string; brand?: string; /** Folded words the title must have ("weetbix", "strawberry"). */ words?: string[]; /** size of ONE unit wanted */ qty?: number; unit?: Unit };
  count: number;
  done?: boolean;
}
export interface Prefs { stores: StoreId[]; cards: CardId[]; tripCost: number; theme?: "light" | "dark" | "auto" }
