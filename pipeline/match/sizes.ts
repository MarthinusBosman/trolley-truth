/**
 * Sizes that the prices or the barcodes contradict. A title can hide a tray ("Coca-Cola Zero 300ml" for R58.49), claim one that is
 * not there ("Zam-Buk 7g 36-Pack" for R10.99) or hold a typing error ("1600 ml" for 160 ml). A wrong size makes a wrong "cheapest",
 * so what can't be right is corrected from another shop with the same barcode, or left open. Pure; changes `facts` of the items.
 */
import { median } from "../../shared/format.ts";
import { DEF } from "../../shared/taxonomy.ts";
import { difference, type Item } from "./compare.ts";
import { CARE } from "./disputed.ts";

export interface SizeFix { item: Item; from: string; to: string | null; why: string }

/** Smaller differences are old and new packs under one barcode. */
const OTHER_PACK = 1.9;
/** Shops with the same pack rarely differ more than this. */
const SAME_PRICE = 1.6;
/** Three times the usual price, or a third of it, is another number of packs. */
const FAR = 2.8;

/** So near is the price of the same size in one range, and so many are enough to call it usual (and so many times more than of the other size). */
const USUAL_PRICE = 1.25, MANY = 5;

const ratio = (a: number, b: number) => Math.max(a / b, b / a);
const show = (qty: number | null, unit: string | null) => (qty ? `${qty}${unit}` : "?");
function set(i: Item, qty: number | null, packs: number, why: string): void {
  const f = i.facts, old = `${f.qty}${f.unit}`, now = `${qty}${f.unit}`;
  i.facts = { ...f, qty, unit: qty ? f.unit : null, packs, sizeDoubt: qty ? null : why, sizes: qty ? f.sizes.map((s) => (s === old ? now : s)) : f.sizes.filter((s) => s !== old) };
}

export function fixSizes(items: readonly Item[]): SizeFix[] {
  const fixes: SizeFix[] = [], groups = <K>(key: (i: Item) => K | null) => { const m = new Map<K, Item[]>(); for (const i of items) { const k = key(i); if (k !== null) { const l = m.get(k); if (l) l.push(i); else m.set(k, [i]); } } return m; };
  const usable = (i: Item) => !i.perKg && !!i.facts.qty && !!i.facts.unit && !!i.price && !!i.facts.type;
  const fix = (i: Item, qty: number | null, packs: number, why: string) => { fixes.push({ item: i, from: show(i.facts.qty, i.facts.unit), to: qty ? show(qty, i.facts.unit) : null, why }); set(i, qty, packs, why); };
  const alike = (a: Item, b: Item) => { const d = difference(a, b); return !d.a.length && !d.b.length; };

  // One barcode, about one price, two sizes: one of the titles is wrong. Most shops win; at a draw the smaller size, because that
  // never makes a false bargain. Three exceptions: "1.25g" for 1.25 kg, "one item" that only stands for a title without a number, and a size that
  // the brand sells many of at this price while the other one costs something else ("Nivea Men spray" for R52.99 is 150 ml, not 50 ml).
  // Not for medicine and baby milk: there two sizes under one barcode stay two products (disputed.ts).
  const range = groups((i) => (usable(i) && i.brand && i.facts.unit !== "each" ? `${i.brand}|${i.facts.type}|${i.facts.unit}` : null));
  for (const g of groups((i) => (i.barcode && usable(i) ? `${i.barcode}|${i.facts.unit}` : null)).values()) {
    if (new Set(g.map((i) => i.facts.qty)).size < 2) continue;
    const like = new Map(g.map((i) => [i, new Set([...new Set(g.map((x) => x.brand))].flatMap((b) => range.get(`${b}|${i.facts.type}|${i.facts.unit}`) ?? []).filter((x) => !g.includes(x) && ratio(x.facts.qty!, i.facts.qty!) < 1.1 && ratio(x.price!, i.price!) <= USUAL_PRICE)).size]));
    const usual = (i: Item) => like.get(i)! >= MANY && g.every((x) => ratio(x.facts.qty!, i.facts.qty!) < 1.1 || like.get(i)! >= MANY * like.get(x)!);
    const votes = (i: Item) => new Set(g.filter((x) => ratio(x.facts.qty!, i.facts.qty!) < 1.1).map((x) => x.store)).size, vague = (i: Item) => i.facts.unit === "each" && i.facts.qty === 1;
    const best = [...g].sort((a, b) => Number(vague(a)) - Number(vague(b)) || votes(b) - votes(a) || Number(usual(b)) - Number(usual(a)) || (ratio(a.facts.qty!, b.facts.qty!) > 900 ? b.facts.qty! - a.facts.qty! : a.facts.qty! - b.facts.qty!) || a.id - b.id)[0]!;
    for (const i of g) if (i.store !== best.store && !CARE.has(i.facts.type!) && i.facts.type === best.facts.type && ratio(i.facts.qty!, best.facts.qty!) >= OTHER_PACK && ratio(i.price!, best.price!) <= SAME_PRICE)
      fix(i, best.facts.qty!, best.facts.packs, `the same barcode is ${show(best.facts.qty, i.facts.unit)} at ${best.store}`);
  }
  // The same product by its words and size, but a price from another world: a tray under the title of one can, or a "6 x" that is one.
  for (const g of groups((i) => (usable(i) && i.brand && i.facts.unit !== "each" ? `${i.brand}|${i.facts.type}|${i.facts.qty}${i.facts.unit}` : null)).values()) {
    if (g.length < 2) continue;
    const wrong: [Item, number][] = [];
    for (const i of g) {
      const same = g.filter((x) => x !== i && alike(x, i)); if (!same.length) continue;
      const mid = median(same.map((x) => x.price!)), far = i.price! / mid;
      // One other shop can have a clearance price, so then it takes more to be sure.
      const enough = same.length > 1 ? FAR : 3.5;
      if ((far >= enough && i.facts.packs === 1) || (far <= 1 / enough && i.facts.packs > 1)) wrong.push([i, far]);
    }
    for (const [i, far] of wrong) fix(i, null, 1, `${far.toFixed(1)}x the price of the same product elsewhere`);
  }
  // "6 x 100g" for the price of one 100 g box: the six are the portions inside it.
  const one = groups((i) => (usable(i) && i.brand && i.facts.packs === 1 && i.facts.unit !== "each" ? `${i.brand}|${i.facts.type}|${i.facts.qty}${i.facts.unit}` : null));
  for (const i of items) {
    if (!usable(i) || i.facts.packs < 3 || i.facts.unit === "each") continue;
    const single = i.facts.qty! / i.facts.packs, same = (one.get(`${i.brand}|${i.facts.type}|${single}${i.facts.unit}`) ?? []).filter((x) => alike(x, i));
    if (same.length && i.price! <= 1.25 * median(same.map((x) => x.price!))) fix(i, single, 1, `costs as much as one of ${show(single, i.facts.unit)}`);
  }
  // Against the whole kind: "Peach Ice Tea 15L" for R30 is 1.5 litres, "8 x 20g" for R8.99 is one sachet. Only when the price fits exactly
  // that mistake and is far under everything else; a real bargain stays.
  for (const g of groups((i) => (usable(i) && i.facts.unit === DEF.get(i.facts.type!)?.unit ? i.facts.type! : null)).values()) {
    if (g.length < 25) continue;
    const per = (i: Item) => i.price! / i.facts.qty!, sorted = g.map(per).sort((a, b) => a - b), at = (p: number) => sorted[Math.floor(p * (sorted.length - 1))]!, low = at(0.05);
    for (const i of g) {
      const u = per(i), fits = (x: number) => x >= low * 0.9 && x <= at(0.95), packs = i.facts.packs;
      if (u >= low * 0.55) continue;
      if (packs >= 5 && i.facts.unit !== "each" && fits(u * packs)) fix(i, null, 1, `the price is that of one, not of ${packs}`);
      else if (packs === 1 && i.facts.qty! >= 8000 && i.facts.unit !== "each" && u < low * 0.35 && fits(u * 10)) fix(i, null, 1, "ten times too much for this price");
    }
  }
  return fixes;
}
