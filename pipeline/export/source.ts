/** What the exporter needs, whatever it comes from (the real database or the demo generator). */
import type { CardId, Facts, StoreId, StoreMeta, TaxonomyType } from "@tt/shared/types";

/** One row of price history: something changed on `day`. */
export interface SrcRow { day: string; price: number; was: number | null; cardPrice: number | null; promo: string | null; inStock: boolean | null }
export interface SrcItem {
  id: number; store: StoreId; name: string; url: string; perKg: boolean; firstSeen: string; lastSeen: string; productId: number | null;
  card: CardId | null; promoEnds: string | null;
  /** As the store gives it, unchecked. */
  barcode?: string | null;
  /** The day we saw it at a price we do not believe yet (applyItems in db.ts); the last one we do believe is of `lastSeen`. */
  held?: string;
  /** Oldest first, at least one. */
  rows: SrcRow[];
}
export interface SrcProduct extends Pick<Facts, "type" | "brand" | "variant" | "attrs" | "qty" | "unit" | "packs"> { id: number; slug: string; name: string }
/** A pack that got another size under the same store code: written down by the exporter each day (see shrink.ts). */
export interface SizeChange { itemId: number; day: string; fromQty: number; toQty: number }
export interface Source {
  day: string; builtAt: string; historyFrom: string;
  stores: Omit<StoreMeta, "items">[];
  types: TaxonomyType[];
  items: SrcItem[]; products: SrcProduct[];
  /** Days a store was not read at all. */
  gaps: Record<StoreId, [string, string][]>;
  sizeChanges?: SizeChange[];
  /** Product ids that are no longer used, and the product they became part of. */
  moved?: [number, number][];
}
