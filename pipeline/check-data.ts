/**
 * Checks the exported files: `bun pipeline/check-data.ts [folder] [--all] [--against folder]`. Exits 1 on nonsense (the build must stop), and lists odd
 * rows for a person to look at. With --against it also stops when the new data differs from the last good data in a way that one day can't explain.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { rand } from "@tt/shared/format";
import type { MealsFile } from "@tt/shared/meals/types";
import { Barcodes } from "@tt/shared/shelf/barcode";
import { PRODUCT_SHARDS, type IndexFile, type Offer, type ProductDetail } from "@tt/shared/types";
import type { Built } from "./export/build.ts";
import { DATA_DIR } from "./export/write.ts";
import { exportStores } from "./config.ts";
import { SAMPLE_STORES, STORES } from "./export/stores.ts";
import { NONSENSE, ODD, oddOnes, seen, type Seen } from "./export/sanity.ts";

export interface Report { errors: string[]; review: string[]; /** How many of `review` were not there in the last good data. */ fresh?: number }
/** R20 000 for one grocery item is a misread price. */
const TOO_DEAR = 2_000_000;
/** Nor does one serving of a home-cooked meal cost R500. (It can cost more than its share of the till: oil and flour from the cupboard count in it.) */
const DEAR_PLATE = 50_000;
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
  safely("basket.json", errors, () => checkBasket(b, ids, typeSlugs, errors, review));
  safely("usual.json", errors, () => checkUsual(b, typeSlugs, errors, review));
  if (b.barcodes) {
    try {
      const lost = new Barcodes(b.barcodes).ids().filter((id) => !details.has(id));
      if (lost.length) errors.push(`${lost.length} barcodes point to a product without a file, first ${lost[0]}`);
      if (!b.barcodes.n) review.push("no barcodes: scanning a pack will find nothing");
    } catch (e) { errors.push((e as Error).message); }
  }
  return { errors, review };
}

/** A file with a part missing must stop the build with its name, not with "undefined is not an object". */
function safely(file: string, errors: string[], check: () => void) {
  try { check(); } catch (e) { errors.push(`${file} is damaged: ${(e as Error).message}`); }
}
const UNITS = new Set<unknown>(["ml", "g", "each"]);

/** The same basics at every store. The total must be what its parts add up to, or the ranking of the stores is wrong. */
function checkBasket(b: Built, stores: Set<string>, types: Set<string>, errors: string[], review: string[]) {
  const { staples, days } = b.basket, later = (b.basket as { later?: typeof days }).later ?? [];
  if (!staples.length) errors.push("basket: no staples");
  if (new Set(staples.map((s) => s.key)).size !== staples.length) errors.push("basket: a staple is in it twice");
  for (const s of staples) {
    if (!types.has(s.type)) errors.push(`staple "${s.name}": unknown type "${s.type}"`);
    if (!(s.qty > 0) || !UNITS.has(s.unit)) errors.push(`staple "${s.name}": bad size ${s.qty} ${s.unit}`);
  }
  [...days, ...later].forEach((d, i, all) => {
    if (!DAY.test(d.day) || (i > 0 && d.day <= all[i - 1]!.day)) errors.push(`basket: day "${d.day}" is out of order`);
    if (i < days.length && d.day > b.meta.day) errors.push(`basket: day ${d.day} is after the day of the data`);
    for (const [s, x] of Object.entries(d.stores)) {
      const known = x.items.filter((c) => c != null);
      if (!stores.has(s) || x.items.length !== staples.length || !known.every(cents) || x.missing !== x.items.length - known.length || x.total !== known.reduce<number>((a, c) => a + c!, 0)) errors.push(`basket ${d.day} ${s} is broken`);
    }
  });
  const last = days.at(-1);
  if (!last) review.push("basket: no days");
  else staples.forEach((s, i) => { if (Object.values(last.stores).every((x) => x.items[i] == null)) review.push(`staple "${s.name}": no store has it`); });
}

/** What a kind normally costs. The page says "R12 more than usual" from it, so a wrong one is worse than none. */
function checkUsual(b: Built, types: Set<string>, errors: string[], review: string[]) {
  const u = b.usual;
  if (!u !== !b.meta.usual) errors.push(u ? "usual.json is there, but meta.json doesn't say so" : "meta.json says there is a usual.json, but it is missing");
  if (!u) return;
  if (u.v !== 1 || !DAY.test(u.from) || u.from > b.meta.day) errors.push(`usual.json: version ${u.v}, from "${u.from}"`);
  if (u.built !== b.meta.builtAt) errors.push(`usual.json was made at ${u.built}, the rest at ${b.meta.builtAt}`);
  if (!Object.keys(u.kinds).length) errors.push("usual.json has no kinds");
  for (const [slug, rows] of Object.entries(u.kinds)) {
    if (!types.has(slug)) errors.push(`usual.json: unknown type "${slug}"`);
    if (!rows.length || new Set(rows.map((r) => `${r[1]}${r[0]}`)).size !== rows.length) errors.push(`usual.json: ${slug} is empty or has a row twice`);
    for (const [attrs, unit, sizes] of rows) {
      if (![0, 1, 2].includes(unit) || !sizes.length) errors.push(`usual.json: ${slug} ${attrs}: bad unit ${unit} or no sizes`);
      for (const [band, usual, now, count] of sizes) {
        const what = `usual.json: ${slug} ${attrs || "(all)"}, size step ${band}`;
        if ((band !== null && !Number.isInteger(band)) || !cents(usual) || !cents(now) || !cents(count)) { errors.push(`${what}: ${JSON.stringify([usual, now, count])}`); continue; }
        // The middle of several shops' prices does not do this in two months; a lost or doubled factor of ten does.
        const times = Math.max(usual / now, now / usual);
        if (times >= 8) errors.push(`${what}: usually ${rand(usual)}, now ${rand(now)}`); else if (times > 2) review.push(`${what}: usually ${rand(usual)}, now ${rand(now)}`);
      }
    }
  }
}

/** The recipes and what their ingredients cost: every pack must be a product we sell a price for, at that price. */
export function checkMeals(m: MealsFile, b: Built): Report {
  const errors: string[] = [], review: string[] = [], stores = new Set(b.meta.stores.map((s) => s.id)), types = new Set(b.types.types.map((t) => t.slug));
  safely("meals.json", errors, () => {
    if (m.v !== 1 || m.day !== b.meta.day) errors.push(`meals.json: version ${m.v} of ${m.day}, the data is of ${b.meta.day}`);
    if (!m.recipes.length || !m.ingredients.length) errors.push(`meals.json has ${m.recipes.length} recipes and ${m.ingredients.length} ingredients`);
    const keys = new Set(m.ingredients.map((i) => i.key)), ids = new Set(m.recipes.map((r) => r.id));
    if (keys.size !== m.ingredients.length || ids.size !== m.recipes.length) errors.push("meals.json: an ingredient or a recipe is in it twice");
    for (const i of m.ingredients) {
      const sold = Object.values(i.packs).some((l) => l.length);
      // The demo has few kinds, so there an ingredient can be of a kind it doesn't know; then nothing may be sold as it.
      if (!UNITS.has(i.unit) || (sold && !types.has(i.want.type))) errors.push(`meals.json: ${i.key}: unit ${i.unit}, type "${i.want.type}"`);
      if (!sold) review.push(`meals.json: no store has ${i.key}`);
      for (const [list, ahead] of [[i.packs, false], [i.later ?? {}, true]] as const) for (const [store, packs] of Object.entries(list)) for (const p of packs) {
        const what = `meals.json: ${i.key}, ${p.name} (${store})`, offers = b.shards.get(p.id % PRODUCT_SHARDS)?.[p.id]?.offers.filter((o) => o.store === store) ?? [];
        if (!stores.has(store)) errors.push(`${what}: unknown store`);
        else if (!offers.some((o) => o.price === p.price)) errors.push(`${what}: ${p.price} cents, but the product file says ${offers.map((o) => o.price).join(", ") || "nothing"}`);
        if (!(p.size > 0 && Number.isFinite(p.size)) || !cents(p.price)) errors.push(`${what}: size ${p.size}, price ${p.price}`);
        if (p.cardPrice != null && (!cents(p.cardPrice) || p.cardPrice >= p.price)) errors.push(`${what}: card price ${p.cardPrice}`);
        if (p.deal && (!cents(p.deal.total) || p.deal.n < 1 || p.deal.total >= p.price * p.deal.n)) errors.push(`${what}: deal ${JSON.stringify(p.deal)}`);
        if ((p.ends !== undefined && !(DAY.test(p.ends) && p.ends >= m.day)) || (ahead ? !(p.from && DAY.test(p.from) && p.from > m.day) : p.from !== undefined)) errors.push(`${what}: from ${p.from}, ends ${p.ends}`);
      }
    }
    for (const r of m.recipes) {
      if (!r.uses.length || !(r.serves > 0)) errors.push(`recipe ${r.id}: ${r.uses.length} ingredients for ${r.serves}`);
      for (const u of r.uses) if (!keys.has(u.key) || !(u.qty > 0)) errors.push(`recipe ${r.id}: ${u.qty} of "${u.key}"`);
      if (r.base && (!stores.has(r.base.store) || !cents(r.base.serving) || r.base.serving > DEAR_PLATE || !(Number.isInteger(r.base.till) && r.base.till >= 0))) errors.push(`recipe ${r.id}: price ${JSON.stringify(r.base)}`);
    }
  });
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
  if (t?.open && t.verdict !== "watching") errors.push(`${what}: "${t.verdict}" can't be open`);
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

function readJson(dir: string, f: string) {
  try { return JSON.parse(readFileSync(join(dir, f), "utf8")); } catch (e) { throw new Error(`${f} can't be read: ${(e as Error).message}`); }
}
/** The recipes with their prices, as the exporter wrote them. */
export const readMeals = (dir = DATA_DIR): MealsFile => readJson(dir, "meals.json");
/** Reads the exported folder back. */
export function readBuilt(dir = DATA_DIR): Built {
  const j = (f: string) => readJson(dir, f);
  const shards = new Map(readdirSync(join(dir, "p")).filter((f) => f.endsWith(".json")).map((f) => [parseInt(f), j(`p/${f}`)] as [number, Record<string, ProductDetail>]));
  const { more = [], ...index } = j("index.json") as IndexFile;
  for (const f of more) index.products.push(...(j(f) as IndexFile).products);
  return { meta: j("meta.json"), index, types: j("types.json"), specials: j("specials.json"), movers: j("movers.json"), shrink: j("shrink.json"), basket: j("basket.json"), shards, ...(existsSync(join(dir, "barcodes.json")) ? { barcodes: j("barcodes.json") } : {}), ...(existsSync(join(dir, "usual.json")) ? { usual: j("usual.json") } : {}) };
}

/** A row says the same as yesterday when only its amounts moved. */
const sameRow = (line: string) => line.replace(/R\d[\d ]*(?:\.\d+)?|\b\d+(?:\.\d+)?(?:x off|% off)|\d{4}-\d\d-\d\d/g, "");
/** Most rows are dear or cheap things that a person has seen before. What was not there in the last good data comes first, because that is where a new fault is. */
export function newFirst(review: readonly string[], before: readonly string[]): { review: string[]; fresh: number } {
  const known = new Set(before.map(sameRow)), fresh = review.filter((l) => !known.has(sameRow(l)));
  return { review: [...fresh, ...review.filter((l) => known.has(sameRow(l)))], fresh: fresh.length };
}

export function summary(b: Built, r: Report): string {
  const v: Record<string, number> = {}; for (const s of b.specials) v[s.truth.verdict] = (v[s.truth.verdict] ?? 0) + 1;
  const sized = b.index.products.filter((p) => p[6]).length, typed = b.index.products.filter((p) => p[3] >= 0).length, multi = b.index.products.filter((p) => p[9].length > 1).length, n = b.index.products.length || 1;
  return [`Day ${b.meta.day}, history from ${b.meta.historyFrom}: ${b.meta.counts.products} products, ${b.meta.counts.items} prices, ${b.meta.counts.specials} specials ${JSON.stringify(v)}`,
    `size known ${((sized / n) * 100).toFixed(1)}%, type known ${((typed / n) * 100).toFixed(1)}%, at 2+ stores ${((multi / n) * 100).toFixed(1)}%`,
    ...b.meta.stores.map((s) => `  ${s.name}: ${s.items} prices, last read ${s.lastDay ?? "never"}${s.ok ? "" : " (STALE)"}`),
    `${b.barcodes?.n ?? 0} barcodes`, `${r.errors.length} errors, ${r.review.length} rows to look at${r.fresh === undefined ? "" : `, ${r.fresh} of them new`}`].join("\n");
}

if (import.meta.main) {
  const all = process.argv.includes("--all"), args = process.argv.slice(2), at = args.indexOf("--against"), against = at < 0 ? null : args.splice(at, 2)[1] ?? null, dir = args.find((a) => !a.startsWith("--"));
  let b: Built, r: Report;
  try {
    b = readBuilt(dir); r = checkBuilt(b);
    const m = checkMeals(readMeals(dir), b); r.errors.push(...m.errors); r.review.push(...m.review);
  } catch (e) { console.log(`ERROR ${(e as Error).message}`); process.exit(1); }
  if (against && existsSync(join(against, "meta.json"))) {
    let before: Built | null = null;
    try { before = readBuilt(against); } catch (e) { console.log(`look: the earlier data can't be read, so nothing to compare with (${(e as Error).message})`); }
    const changed = before ? compare(before, b, exportStores()) : [];
    // Earlier data that can't be judged by today's rules says nothing about which rows are new; that is no reason to stop.
    if (before) try { const m = checkMeals(readMeals(against), before); r = { ...r, ...newFirst(r.review, [...checkBuilt(before).review, ...m.review]) }; } catch { /* no count of new rows */ }
    // More than one reason is for the log; the daily job's message takes the first.
    if (changed.length) { for (const c of changed) console.log(`STOP ${c}`); r.errors.unshift(...changed); }
  }
  console.log(summary(b, r));
  for (const e of r.errors.slice(0, all ? undefined : 40)) console.log(`ERROR ${e}`);
  for (const e of r.review.slice(0, all ? undefined : 40)) console.log(`look: ${e}`);
  if (r.errors.length) process.exit(1);
}
