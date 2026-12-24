/** Cheaper swaps: the same kind of product for at least 10% less per litre, kilogram or item. */
import { compared } from "./taxonomy/compare.ts";
import type { CardId, StoreId, TaxonomyType } from "./types.ts";
import { oddOne } from "./odd.ts";
import { lowestEach, unitPrice, type Best, type CatalogItem, type CatalogOffer } from "./price.ts";

export interface Swap {
  item: CatalogItem; offer: CatalogOffer; best: Best;
  /** Cents per litre / kg / item. */
  unitPrice: number;
  /** 0.23 = 23% less per unit. */
  saving: number;
  /** The flavour, cut or scent is not the same (or not known to be). Say so. */
  otherVariant: boolean;
}
export interface SwapOptions { stores: readonly StoreId[]; cards: readonly CardId[]; /** Smallest saving; default 10%. */ min?: number; limit?: number }

/** Sizes further apart than this are not a fair swap (nobody swaps 500 g of rice for a 10 kg sack). */
const MAX_SIZE_RATIO = 2.5;

/** Same type, and every key attribute known to be equal. Unknown on one side only = not the same. */
export function sameKind(a: CatalogItem, b: CatalogItem, type: Pick<TaxonomyType, "slug" | "keyAttrs" | "loose"> | undefined): boolean {
  if (!type || a.type !== type.slug || b.type !== type.slug) return false;
  return type.keyAttrs.every((k) => a.attrs[k] === b.attrs[k]) && oddOne(a.type, a.name) === oddOne(b.type, b.name);
}

/** The cheapest usable price per unit for an item in the chosen stores. Out-of-stock and stale prices don't count. */
export function bestUnit(item: CatalogItem, o: SwapOptions): { offer: CatalogOffer; best: Best; unitPrice: number } | null {
  const by = compared(item);
  let win: { offer: CatalogOffer; best: Best; unitPrice: number } | null = null;
  for (const offer of item.offers) {
    if (!offer.inStock || offer.stale || !o.stores.includes(offer.store)) continue;
    const best = lowestEach(offer, o.cards), u = unitPrice(best.each, by.qty, by.unit, offer.perKg);
    if (u != null && (!win || u < win.unitPrice)) win = { offer, best, unitPrice: u };
  }
  return win;
}

/** `from` = the price per unit to beat; default is the product's own best price in the chosen stores. */
export function findSwaps(target: CatalogItem, catalog: Iterable<CatalogItem>, type: Pick<TaxonomyType, "slug" | "keyAttrs" | "loose"> | undefined, o: SwapOptions, from?: number): Swap[] {
  const now = from ?? bestUnit(target, o)?.unitPrice;
  // In a mixed family the "same kind" can be a dummy and a bottle warmer.
  if (!now || !type || type.loose || !target.unit) return [];
  const min = o.min ?? 0.1, out: Swap[] = [], own = compared(target);
  for (const item of catalog) {
    if (item.id === target.id || compared(item).unit !== own.unit || !sameKind(target, item, type)) continue;
    const loose = item.offers.some((x) => x.perKg) || target.offers.some((x) => x.perKg), ratio = compared(item).qty! / own.qty!;
    if (!loose && (ratio > MAX_SIZE_RATIO || ratio < 1 / MAX_SIZE_RATIO)) continue;
    const b = bestUnit(item, o);
    if (!b) continue;
    const saving = 1 - b.unitPrice / now;
    if (saving >= min - 1e-9) out.push({ item, ...b, saving, otherVariant: (item.variant ?? "") !== (target.variant ?? "") });
  }
  return out.sort((a, b) => Number(a.otherVariant) - Number(b.otherVariant) || b.saving - a.saving || a.item.id - b.item.id).slice(0, o.limit ?? 5);
}
