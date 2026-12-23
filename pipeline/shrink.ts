/**
 * Shrinkflation: the same store sells the same thing in a smaller pack for about the same money.
 * Two ways to see it: the store changed the size on the same product page, or an old item vanished and a smaller twin appeared.
 */
import { daysBetween } from "@tt/shared/format";
import type { ShrinkRow } from "@tt/shared/types";
import { packAttrs } from "@tt/shared/price";
import type { Source, SrcItem, SrcProduct } from "./export/source.ts";

/** New size as a share of the old one. Smaller than 60% is another pack size, not a shrunk one. */
const MIN_RATIO = 0.6, MAX_RATIO = 0.98;
/** "About the same price": from 8% cheaper to 20% dearer. */
const MIN_PRICE = 0.92, MAX_PRICE = 1.2;
/** The new pack must turn up from 30 days before to 45 days after the old one was last seen. */
const BEFORE = 30, AFTER = 45;
/** Items present from the start were not "new". */
const SETTLE_DAYS = 14;

/** Shelf price without the special: a special on one side must not look like a price change. */
const normalPrice = (i: SrcItem, which: "first" | "last"): number => {
  const plain = i.rows.filter((r) => !(r.was && r.was > r.price));
  const r = (which === "last" ? plain.at(-1) : plain[0]) ?? (which === "last" ? i.rows.at(-1)! : i.rows[0]!);
  return r.was && r.was > r.price ? r.was : r.price;
};
const words = (name: string) => new Set(name.toLowerCase().replace(/\d+(?:[.,]\d+)?\s*(?:x\s*)?(?:kg|g|ml|l|s|pack|pk)?\b/g, " ").split(/[^a-z]+/).filter((w) => w.length > 1));
/** Same words apart from the size. */
function sameName(a: string, b: string): boolean {
  const x = words(a), y = words(b);
  let both = 0; for (const w of x) if (y.has(w)) both++;
  return both > 0 && both / Math.max(x.size, y.size) >= 0.8;
}
const row = (i: SrcItem, p: SrcProduct, fromQty: number, toQty: number, fromPrice: number, toPrice: number, day: string): ShrinkRow => ({
  store: i.store, name: p.name, brand: p.brand, fromQty, toQty, unit: p.unit!, fromPrice, toPrice, day,
  unitPct: Math.round((toPrice / toQty / (fromPrice / fromQty) - 1) * 1000) / 10, id: p.id,
});

export function findShrink(src: Source): ShrinkRow[] {
  const products = new Map(src.products.map((p) => [p.id, p])), lastDay = new Map(src.stores.map((s) => [s.id, s.lastDay ?? src.day]));
  const out: ShrinkRow[] = [];
  const items = new Map(src.items.map((i) => [i.id, i]));
  for (const c of src.sizeChanges ?? []) {
    const i = items.get(c.itemId), p = i && i.productId != null ? products.get(i.productId) : undefined, ratio = c.toQty / c.fromQty;
    if (!i || !p || !p.unit || i.perKg || p.qty !== c.toQty || ratio < MIN_RATIO || ratio > MAX_RATIO) continue;
    const old = i.rows.filter((r) => r.day < c.day).at(-1), now = i.rows.filter((r) => r.day >= c.day)[0] ?? old;
    if (!old || !now || now.price < old.price * MIN_PRICE || now.price > old.price * MAX_PRICE) continue;
    out.push(row(i, p, c.fromQty, c.toQty, old.price, now.price, c.day));
  }
  const groups = new Map<string, SrcItem[]>();
  for (const i of src.items) {
    const p = i.productId != null ? products.get(i.productId) : undefined;
    if (!p?.type || !p.brand || !p.qty || !p.unit || i.perKg || !i.rows.length) continue;
    const k = [i.store, p.brand, p.type, p.variant ?? "", packAttrs(p.attrs), p.unit, p.packs].join("|").toLowerCase();
    (groups.get(k) ?? groups.set(k, []).get(k)!).push(i);
  }
  for (const g of groups.values()) {
    if (g.length < 2) continue;
    const used = new Set<number>();
    for (const old of g) {
      if (old.lastSeen >= lastDay.get(old.store)!) continue; // still sold
      const a = products.get(old.productId!)!, pa = normalPrice(old, "last");
      const twins = g.filter((n) => {
        const b = products.get(n.productId!)!, ratio = b.qty! / a.qty!, gap = daysBetween(old.lastSeen, n.firstSeen), pb = normalPrice(n, "first");
        return n !== old && !used.has(n.id) && ratio >= MIN_RATIO && ratio <= MAX_RATIO && gap >= -BEFORE && gap <= AFTER
          && daysBetween(src.historyFrom, n.firstSeen) >= SETTLE_DAYS && pb >= pa * MIN_PRICE && pb <= pa * MAX_PRICE && sameName(old.name, n.name);
      });
      if (twins.length !== 1) continue; // none, or can't tell which
      const n = twins[0]!, b = products.get(n.productId!)!;
      used.add(n.id);
      out.push(row(n, b, a.qty!, b.qty!, pa, normalPrice(n, "first"), n.firstSeen));
    }
  }
  return out.sort((x, y) => (x.day < y.day ? 1 : x.day > y.day ? -1 : y.unitPct - x.unitPct));
}
