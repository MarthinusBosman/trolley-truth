/**
 * The best price someone can really pay, and the price per litre, kilogram or item.
 * Every answer says which card or how many you must buy to get it. Pure and small: runs in the browser.
 */
import {
  FLAG_OUT_OF_STOCK, FLAG_PER_KG, FLAG_SPECIAL, FLAG_STALE,
  type CardId, type Deal, type IndexPrice, type IndexRow, type Offer, type StoreId, type StoreMeta, type TaxonomyType, type Unit,
} from "./types.ts";

/** Index flag (added to the ones in types.ts): the multi-buy in this row needs the store's loyalty card. */
export const FLAG_DEAL_CARD = 16;

export interface Priced { price: number; cardPrice?: number | null; card?: CardId | null; deal?: Deal | null; perKg?: boolean }

/** What you must do to get the price. Both null = anyone, buying one. */
export interface Needs { card: CardId | null; buy: number | null }
export interface Best {
  /** Cents for one (can be a fraction for multi-buys: 3 for R100 = 3333.33). */
  each: number;
  /** Cents for the whole `count`. */
  total: number;
  count: number;
  needs: Needs;
}

const has = (cards: readonly CardId[], card: CardId | null | undefined) => !card || cards.includes(card);

/** Price of one, using a card only when the user has it. A card price that isn't lower is ignored. */
export function priceForOne(o: Priced, cards: readonly CardId[]): Best {
  let each = o.price, card: CardId | null = null;
  // A card price whose card we don't know can't be promised to anyone.
  if (o.cardPrice && o.card && o.cardPrice < each && cards.includes(o.card)) { each = o.cardPrice; card = o.card; }
  if (o.deal && o.deal.n === 1 && o.deal.total < each && has(cards, o.deal.card)) { each = o.deal.total; card = o.deal.card ?? null; }
  return { each, total: each, count: 1, needs: { card, buy: null } };
}

/** Cheapest way to pay for exactly `count` items: as many full multi-buys as help, the rest at the single price. */
export function priceForCount(o: Priced, cards: readonly CardId[], count: number): Best {
  const n = Math.max(1, Math.floor(count));
  const one = priceForOne(o, cards);
  const d = o.deal;
  if (d && d.n > 1 && n >= d.n && d.total < one.each * d.n && has(cards, d.card)) {
    const times = Math.floor(n / d.n), rest = n - times * d.n;
    const total = times * d.total + rest * one.each;
    return { each: total / n, total, count: n, needs: { card: d.card ?? (rest ? one.needs.card : null), buy: d.n } };
  }
  return { each: one.each, total: one.each * n, count: n, needs: one.needs };
}

/** The lowest price each at any quantity: this is what "best price" lists sort by. `count` is how many you must buy. */
export function lowestEach(o: Priced, cards: readonly CardId[]): Best {
  const one = priceForOne(o, cards);
  if (!o.deal || o.deal.n <= 1) return one;
  const multi = priceForCount(o, cards, o.deal.n);
  return multi.each < one.each ? multi : one;
}

/** What the store itself counts as its best offer, whatever cards the shopper has (used for the truth check). */
export function storeBest(o: Priced): { single: number; dealEach: number | null } {
  const single = Math.min(o.price, o.cardPrice || Infinity);
  return { single, dealEach: o.deal ? o.deal.total / o.deal.n : null };
}

/** On special = a claimed was-price above the price, a lower card price, or a multi-buy that saves something. */
export function isSpecial(o: Priced & { was?: number | null }): boolean {
  return (!!o.was && o.was > o.price) || (!!o.cardPrice && o.cardPrice < o.price) || (!!o.deal && o.deal.total / o.deal.n < o.price);
}

// ---------------------------------------------------------------- per litre, per kg, per item

/** Cents per litre, per kilogram or per item, exact (not rounded). Null when the size is unknown. */
export function unitPrice(cents: number, qty: number | null | undefined, unit: Unit | null | undefined, perKg = false): number | null {
  if (!(cents > 0)) return null;
  if (perKg) return cents;
  if (!qty || !unit || !(qty > 0)) return null;
  return unit === "each" ? cents / qty : (cents * 1000) / qty;
}

export interface UnitShow { /** Multiply a unitPrice() by this. */ factor: number; label: string }
/** [type slug, what one of it is called]. First match wins. Whole slugs: "laundry" also fits a bag of pegs, and "tea" a steak. */
const NOUNS: [RegExp, string][] = [
  [/^(?:toilet-paper|kitchen-towel)$/, "roll"], [/^eggs/, "egg"], [/^nappies$/, "nappy"], [/^(?:tea-.*|refuse-bags|food-bags|oven-bags)$/, "bag"],
  [/^washing-(?:powder|liquid)$/, "wash"], [/^dishwasher$/, "tablet"], [/wipe|^moist-toilet-tissue$/, "wipe"],
];
/**
 * How to show unit prices for a list: per 100 g / 100 ml when most packs are small (up to 250), otherwise per kg / litre.
 * Pass the sizes of everything in the list, so all rows use the same unit.
 */
export function unitShow(unit: Unit, qtys: readonly number[] = [], type: string | null = null): UnitShow {
  if (unit === "each") return { factor: 1, label: `per ${NOUNS.find(([re]) => type && re.test(type))?.[1] ?? "item"}` };
  const s = qtys.filter((q) => q > 0).sort((a, b) => a - b);
  const small = s.length > 0 && s[(s.length - 1) >> 1]! <= 250;
  return small ? { factor: 0.1, label: unit === "ml" ? "per 100 ml" : "per 100 g" } : { factor: 1, label: unit === "ml" ? "per litre" : "per kg" };
}

// ---------------------------------------------------------------- the index, unpacked

export interface CatalogOffer extends Priced { store: StoreId; perKg: boolean; inStock: boolean; stale: boolean; special: boolean }
export interface CatalogItem {
  id: number; name: string; brand: string | null; type: string | null; attrs: Record<string, string>; variant: string | null;
  qty: number | null; unit: Unit | null; packs: number; offers: CatalogOffer[];
  vat0?: boolean;
  /** Words of the other shops' titles, see IndexRow. */
  more?: string;
}
const UNITS: Unit[] = ["ml", "g", "each"];

/** "fat=full-cream;pack=bottle" <-> { fat: "full-cream", pack: "bottle" } */
export const packAttrs = (a: Record<string, string>): string => Object.keys(a).sort().map((k) => `${k}=${a[k]}`).join(";");
export function parseAttrs(s: string): Record<string, string> {
  const out: Record<string, string> = {};
  if (s) for (const kv of s.split(";")) { const i = kv.indexOf("="); if (i > 0) out[kv.slice(0, i)] = kv.slice(i + 1); }
  return out;
}

export function unpackPrice(p: IndexPrice, stores: readonly Pick<StoreMeta, "id" | "cards">[]): CatalogOffer {
  const s = stores[p[0]], card = s?.cards[0]?.id ?? null, f = p[5];
  return {
    store: s?.id ?? "", price: p[1], cardPrice: p[2] || null, card: p[2] ? card : null,
    deal: p[3] ? { n: p[3], total: p[4], card: f & FLAG_DEAL_CARD ? card : null } : null,
    perKg: !!(f & FLAG_PER_KG), inStock: !(f & FLAG_OUT_OF_STOCK), stale: !!(f & FLAG_STALE), special: !!(f & FLAG_SPECIAL),
  };
}
export function unpackRow(r: IndexRow, stores: readonly Pick<StoreMeta, "id" | "cards">[], types: readonly Pick<TaxonomyType, "slug">[]): CatalogItem {
  return {
    id: r[0], name: r[1], brand: r[2] || null, type: types[r[3]]?.slug ?? null, attrs: parseAttrs(r[4]), variant: r[5] || null,
    qty: r[6] || null, unit: r[6] ? UNITS[r[7]]! : null, packs: r[8], offers: r[9].map((p) => unpackPrice(p, stores)), vat0: r[10] === 1, ...(r[11] ? { more: r[11] } : {}),
  };
}
/**
 * Pack an offer for the index. `storeCard` is the store's first card in meta.json: the index can only name that one, so prices for
 * any other club (e.g. a coffee club) are left out here and shown on the product page only.
 */
export function packPrice(storeIndex: number, o: Pick<Offer, "price" | "was" | "cardPrice" | "card" | "deal" | "perKg" | "inStock">, stale: boolean, storeCard: CardId | null): IndexPrice {
  const card = o.cardPrice && o.card && o.card === storeCard ? o.cardPrice : 0;
  const deal = o.deal && (!o.deal.card || o.deal.card === storeCard) ? o.deal : null;
  const flags = (isSpecial({ ...o, cardPrice: card || null, deal }) ? FLAG_SPECIAL : 0) | (o.inStock === false ? FLAG_OUT_OF_STOCK : 0) | (o.perKg ? FLAG_PER_KG : 0)
    | (stale ? FLAG_STALE : 0) | (deal?.card ? FLAG_DEAL_CARD : 0);
  return [storeIndex, o.price, card, deal?.n ?? 0, deal?.total ?? 0, flags];
}
