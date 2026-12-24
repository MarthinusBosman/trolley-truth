/**
 * Checks the exported files: `bun pipeline/check-data.ts [folder] [--all] [--against folder]`. Exits 1 on nonsense (the build must stop), and lists odd
 * rows for a person to look at. With --against it also stops when the new data differs from the last good data in a way that one day can't explain.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { rand } from "@tt/shared/format";
import { Barcodes } from "@tt/shared/shelf/barcode";
import { PRODUCT_SHARDS, type IndexFile, type Offer, type ProductDetail } from "@tt/shared/types";
import type { Built } from "./export/build.ts";
import { DATA_DIR } from "./export/write.ts";
import { exportStores } from "./config.ts";
import { SAMPLE_STORES, STORES } from "./export/stores.ts";
import { NONSENSE, ODD, oddOnes, seen, type Seen } from "./export/sanity.ts";

export interface Report { errors: string[]; review: string[] }
/** R20 000 for one grocery item is a misread price. */
const TOO_DEAR = 2_000_000;
const DAY = /^20\d\d-[01]\d-[0-3]\d$/;
const VERDICTS = new Set(["genuine", "fake", "weak", "beaten", "watching"]);
const cents = (n: unknown) => Number.isInteger(n) && (n as number) > 0;

export function checkBuilt(b: Built): Report {
  const errors: string[] = [], review: string[] = [];
  const ids = new Set(b.meta.stores.map((s) => s.id)), names = new Set([...STORES, ...SAMPLE_STORES].map((s) => s.id)), typeSlugs = new Set(b.types.types.map((t) => t.slug));
  const stale = new Set(b.meta.stores.filter((s) => !s.ok).map((s) => s.id));
  if (SAMPLE_STORES.some((s) => ids.has(s.id)) && STORES.some((s) => ids.has(s.id))) errors.push("invented and real stores in one export");
  for (const s of b.meta.stores) {
    if (!names.has(s.id)) errors.push(`unknown store "${s.id}": add it to pipeline/export/stores.ts`);
    if (!s.items) review.push(`store ${s.id} has no products`);
    if (stale.has(s.id)) review.push(`store ${s.id} not read lately (last day ${s.lastDay ?? "never"})`);
  }
  const details = new Map<number, ProductDetail>();
  for (const [n, shard] of b.shards) for (const [k, d] of Object.entries(shard)) {
    if (d.id !== +k || d.id % PRODUCT_SHARDS !== n) errors.push(`product ${k} is in the wrong file p/${n}.json`);
    details.set(d.id, d);
  }
  const units: Seen[] = [];
  for (const d of details.values()) {
    const what = `#${d.id} ${d.name}`;
    if (!d.name.trim()) errors.push(`${what}: no name`);
    if (d.type && !typeSlugs.has(d.type)) errors.push(`${what}: unknown type "${d.type}"`);
    if (d.qty != null && !(d.qty > 0 && d.unit)) errors.push(`${what}: bad size ${d.qty} ${d.unit}`);
    if (!d.offers.length) errors.push(`${what}: no prices`);
    const prices = d.offers.map((o) => o.price), lo = Math.min(...prices), hi = Math.max(...prices);
    if (new Set(d.offers.map((o) => o.store)).size > 1 && hi > lo * 2.5) review.push(`${what}: ${rand(lo)} to ${rand(hi)} for "the same" product, wrong match?`);
    for (const o of d.offers) {
      checkOffer(o, `${what} (${o.store})`, ids, errors, review);
      const u = seen(d, o.store, o.price, o.perKg); if (u) units.push(u);
    }
  }
  // The exporter's own check, a little looser: what stops the build here is something the exporter didn't see.
  const nonsense = new Set<string>(), at = (x: { productId: number; store: string; unitPrice: number }) => `${x.productId} ${x.store} ${x.unitPrice}`;
  for (const x of oddOnes(units, NONSENSE)) { nonsense.add(at(x)); errors.push(`#${x.productId} ${x.name} (${x.store}): ${rand(x.unitPrice)} per unit, ${x.times.toFixed(0)}x off the middle of ${x.type} (${rand(x.normal)})`); }
  for (const x of oddOnes(units, ODD)) if (!nonsense.has(at(x))) review.push(`#${x.productId} ${x.name} (${x.store}): ${rand(x.unitPrice)} per unit, ${x.times.toFixed(1)}x off the middle of ${x.type}`);
  // Every pointer between files must land somewhere.
  if (b.index.products.length !== details.size) errors.push(`index has ${b.index.products.length} products, the product files ${details.size}`);
  for (const r of b.index.products) {
    if (!details.has(r[0])) errors.push(`index row ${r[0]} has no product file`);
    if (r[3] < -1 || r[3] >= b.types.types.length) errors.push(`index row ${r[0]}: type number ${r[3]} does not exist`);
    if (!r[9].length) errors.push(`index row ${r[0]}: no prices`);
    for (const p of r[9]) if (!b.meta.stores[p[0]] || !cents(p[1]) || p[2] < 0 || (p[2] && p[2] >= p[1]) || (p[3] && !cents(p[4]))) errors.push(`index row ${r[0]}: bad price ${JSON.stringify(p)}`);
  }
  for (const s of b.specials) {
    if (!details.has(s.id)) errors.push(`special ${s.id} has no product file`);
    if (!(s.savePct >= 0 && s.savePct < 100)) errors.push(`special ${s.id}: saving ${s.savePct}%`);
    if (s.savePct > 70) review.push(`#${s.id} ${s.name} (${s.store}): ${s.savePct}% off, too good to be true?`);
  }
  for (const m of [...b.movers, ...b.shrink]) if (m.id != null && !details.has(m.id)) errors.push(`${"pct" in m ? "mover" : "shrink row"} ${m.id} has no product file`);
  for (const d of b.basket.days) for (const [s, x] of Object.entries(d.stores)) if (!ids.has(s) || x.items.length !== b.basket.staples.length || !Number.isFinite(x.total)) errors.push(`basket ${d.day} ${s} is broken`);
  for (const s of b.basket.staples) if (!typeSlugs.has(s.type)) errors.push(`staple "${s.name}": unknown type "${s.type}"`);
  if (b.barcodes) {
    try {
      const lost = new Barcodes(b.barcodes).ids().filter((id) => !details.has(id));
      if (lost.length) errors.push(`${lost.length} barcodes point to a product without a file, first ${lost[0]}`);
      if (!b.barcodes.n) review.push("no barcodes: scanning a pack will find nothing");
    } catch (e) { errors.push((e as Error).message); }
  }
  const last = b.basket.days.at(-1);
  if (last) b.basket.staples.forEach((s, i) => { if (Object.values(last.stores).every((x) => x.items[i] == null)) review.push(`staple "${s.name}": no store has it`); });
  return { errors, review };
}

function checkOffer(o: Offer, what: string, stores: Set<string>, errors: string[], review: string[]) {
  if (!stores.has(o.store)) errors.push(`${what}: unknown store`);
  if (!cents(o.price) || o.price > TOO_DEAR) errors.push(`${what}: price ${o.price}`);
  if (o.was != null && (!cents(o.was) || o.was <= o.price)) errors.push(`${what}: was ${o.was}, now ${o.price}`);
  if (o.was != null && o.was > o.price * 4) review.push(`${what}: was ${rand(o.was)}, now ${rand(o.price)}`);
  if (o.cardPrice != null && (!cents(o.cardPrice) || o.cardPrice >= o.price)) errors.push(`${what}: card price ${o.cardPrice}, shelf price ${o.price}`);
  if (o.deal && (!cents(o.deal.total) || o.deal.n < 1 || o.deal.total >= o.price * o.deal.n)) errors.push(`${what}: deal ${JSON.stringify(o.deal)} at ${o.price}`);
  let ok = false; try { const u = new URL(o.url); ok = u.protocol === "https:" && u.hostname.includes("."); } catch { /* not a link */ }
  if (!ok) errors.push(`${what}: broken link "${o.url}"`);
  if (!DAY.test(o.seen)) errors.push(`${what}: seen "${o.seen}"`);
  const h = o.history;
  if (!h.length || h.some((x, i) => !DAY.test(x[0]) || !cents(x[1]) || !cents(x[2]) || (i > 0 && x[0] <= h[i - 1]![0]))) errors.push(`${what}: broken history`);
  else {
    if (h.at(-1)![1] !== o.price) errors.push(`${what}: history ends at ${h.at(-1)![1]}, price is ${o.price}`);
    for (let i = 1; i < h.length; i++) if (h[i]![1] > h[i - 1]![1] * 3 || h[i]![1] < h[i - 1]![1] / 3) { review.push(`${what}: jumped from ${rand(h[i - 1]![1])} to ${rand(h[i]![1])} on ${h[i]![0]}`); break; }
  }
  const t = o.truth;
  if (t && (!VERDICTS.has(t.verdict) || !t.why || /NaN|undefined|Infinity/.test(t.why))) errors.push(`${what}: bad verdict ${JSON.stringify(t)}`);
  if (t && t.daysWatched < 21 && !["watching", "beaten"].includes(t.verdict)) errors.push(`${what}: "${t.verdict}" on ${t.daysWatched} days of history`);
}

/**
 * What one day can't do to the data: lose a store, a third of the products, the start of the history or most of the matches, or make many
 * prices three times higher or lower. `wanted` are the stores that should be on the site: one that was taken off on purpose is no error.
 */
export function compare(before: Built, after: Built, wanted: readonly string[]): string[] {
  const out: string[] = [], nr = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " "), now = new Map(after.meta.stores.map((s) => [s.id, s.items]));
  if (after.meta.day < before.meta.day) out.push(`the new data is of ${after.meta.day}, older than the ${before.meta.day} we have`);
  const both = before.meta.stores.filter((s) => wanted.includes(s.id));
  for (const s of both) if (s.items >= 50 && (now.get(s.id) ?? 0) < s.items * 0.6) out.push(`${s.name} has only ${nr(now.get(s.id) ?? 0)} products, ${nr(s.items)} before`);
  // Stores that were taken off on purpose would change all of the counts below.
  if (both.length < before.meta.stores.length) return out;
  const multi = (b: Built) => b.index.products.filter((p) => p[9].length > 1).length, a = before.index.products.length, b = after.index.products.length;
  if (a >= 100 && b < a * 0.7) out.push(`there are only ${nr(b)} products, ${nr(a)} before`);
  if (multi(before) >= 100 && multi(after) < multi(before) * 0.6) out.push(`only ${nr(multi(after))} products are compared between stores, ${nr(multi(before))} before`);
  const old = new Map<string, { price: number; first: string }>();
  for (const s of before.shards.values()) for (const d of Object.values(s)) for (const o of d.offers) old.set(`${o.store} ${o.url}`, { price: o.price, first: o.history[0]?.[0] ?? "" });
  let known = 0, far = 0, shorter = 0;
  for (const s of after.shards.values()) for (const d of Object.values(s)) for (const o of d.offers) {
    const was = old.get(`${o.store} ${o.url}`); if (!was) continue;
    known++;
    if (o.price >= was.price * 3 || o.price * 3 <= was.price) far++;
    if ((o.history[0]?.[0] ?? "") > was.first) shorter++;
  }
  if (far >= 20 && far > known * 0.02) out.push(`${nr(far)} of ${nr(known)} prices are three times higher or lower than before`);
  if (shorter >= 20 && shorter > known * 0.01) out.push(`${nr(shorter)} of ${nr(known)} products lost the start of their price history`);
  return out;
}

/** Reads the exported folder back. */
export function readBuilt(dir = DATA_DIR): Built {
  const j = (f: string) => JSON.parse(readFileSync(join(dir, f), "utf8"));
  const shards = new Map(readdirSync(join(dir, "p")).filter((f) => f.endsWith(".json")).map((f) => [parseInt(f), j(`p/${f}`)] as [number, Record<string, ProductDetail>]));
  const { more = [], ...index } = j("index.json") as IndexFile;
  for (const f of more) index.products.push(...(j(f) as IndexFile).products);
  return { meta: j("meta.json"), index, types: j("types.json"), specials: j("specials.json"), movers: j("movers.json"), shrink: j("shrink.json"), basket: j("basket.json"), shards, ...(existsSync(join(dir, "barcodes.json")) ? { barcodes: j("barcodes.json") } : {}) };
}

export function summary(b: Built, r: Report): string {
  const v: Record<string, number> = {}; for (const s of b.specials) v[s.truth.verdict] = (v[s.truth.verdict] ?? 0) + 1;
  const sized = b.index.products.filter((p) => p[6]).length, typed = b.index.products.filter((p) => p[3] >= 0).length, multi = b.index.products.filter((p) => p[9].length > 1).length, n = b.index.products.length || 1;
  return [`Day ${b.meta.day}, history from ${b.meta.historyFrom}: ${b.meta.counts.products} products, ${b.meta.counts.items} prices, ${b.meta.counts.specials} specials ${JSON.stringify(v)}`,
    `size known ${((sized / n) * 100).toFixed(1)}%, type known ${((typed / n) * 100).toFixed(1)}%, at 2+ stores ${((multi / n) * 100).toFixed(1)}%`,
    ...b.meta.stores.map((s) => `  ${s.name}: ${s.items} prices, last read ${s.lastDay ?? "never"}${s.ok ? "" : " (STALE)"}`),
    `${b.barcodes?.n ?? 0} barcodes`, `${r.errors.length} errors, ${r.review.length} rows to look at`].join("\n");
}

if (import.meta.main) {
  const all = process.argv.includes("--all"), args = process.argv.slice(2), at = args.indexOf("--against"), against = at < 0 ? null : args.splice(at, 2)[1] ?? null, dir = args.find((a) => !a.startsWith("--")), b = readBuilt(dir), r = checkBuilt(b);
  if (against && existsSync(join(against, "meta.json"))) {
    let before: Built | null = null;
    try { before = readBuilt(against); } catch (e) { console.log(`look: the earlier data can't be read, so nothing to compare with (${(e as Error).message})`); }
    const changed = before ? compare(before, b, exportStores()) : [];
    // More than one reason is for the log; the daily job's message takes the first.
    if (changed.length) { for (const c of changed) console.log(`STOP ${c}`); r.errors.unshift(...changed); }
  }
  console.log(summary(b, r));
  for (const e of r.errors.slice(0, all ? undefined : 40)) console.log(`ERROR ${e}`);
  for (const e of r.review.slice(0, all ? undefined : 40)) console.log(`look: ${e}`);
  if (r.errors.length) process.exit(1);
}
