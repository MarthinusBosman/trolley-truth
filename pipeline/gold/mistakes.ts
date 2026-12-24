/**
 * Does a misread size still get caught? Puts 30 typical mistakes in a copy of the saved prices, one at a time, and says what the exporter and check-data do.
 *   bun --smol pipeline/gold/mistakes.ts [--db FILE] [--day YYYY-MM-DD]
 * Nothing is written. The product is drawn with a fixed seed from all that fit, so the list can't be picked to look good.
 */
import { Database } from "bun:sqlite";
import { exportStores } from "../config.ts";
import { loadSource } from "../export/load.ts";
import { clean, IGNORE, NONSENSE, oddOnes, seen, type Limit, type Seen } from "../export/sanity.ts";
import type { Source, SrcProduct } from "../export/source.ts";
import { TAXONOMY } from "../../shared/taxonomy.ts";

/** [kind, words in the title, how many times too much (under 1: too little), how it happens] */
export const MISTAKES: [string, RegExp, number, string][] = [
  // The parts whose right sizes came back.
  ["eye-ear", /solution/i, 10, "a nought too many"], ["eye-ear", /solution/i, 1 / 1000, "litres read as ml"], ["eye-ear", /drops/i, 10, "1.5 ml read as 15"],
  ["flour", /almond/i, 10, "a nought too many"], ["flour", /cake/i, 1 / 1000, "kg read as g"], ["tick-flea", /shampoo|powder|spray/i, 10, "a nought too many"],
  ["face-serum", /toner/i, 10, "a nought too many"], ["face-serum", /serum/i, 10, "a nought too many"], ["toothbrush", /electric|power|rechargeable/i, 100, "a model number read as a pack"], ["toothbrush", /medium|soft/i, 24, "a case read as a pack"],
  // Daily goods, where a false bargain does the most harm.
  ["milk-fresh", /./, 10, "a nought too many"], ["milk-long-life", /./, 6, "6 packs counted twice"], ["rice", /./, 10, "a nought too many"], ["rice", /./, 1 / 1000, "kg read as g"], ["maize-meal", /./, 1 / 10, "a nought lost"],
  ["sugar", /./, 10, "a nought too many"], ["oil-cooking", /./, 1000, "ml read as litres"], ["eggs", /./, 30, "trays counted twice"], ["butter", /./, 10, "a nought too many"], ["coffee-instant", /./, 10, "a nought too many"],
  ["tea-rooibos", /./, 10, "a nought too many"], ["toilet-paper", /./, 100, "sheets read as rolls"], ["nappies", /./, 10, "a nought too many"], ["washing-powder", /./, 10, "a nought too many"], ["dishwasher", /./, 24, "a case read as a pack"],
  ["cheese", /./, 10, "a nought too many"], ["beef-mince", /./, 10, "a nought too many"], ["chicken-pieces", /./, 1 / 10, "a nought lost"], ["body-lotion", /./, 10, "a nought too many"], ["spice-single", /./, 1000, "g read as kg"],
];

type Row = { p: SrcProduct; store: string; price: number; perKg: boolean };
export const rowsOf = (s: Source): Row[] => { const by = new Map(s.products.map((p) => [p.id, p])); return s.items.flatMap((i) => { const p = i.productId != null ? by.get(i.productId) : undefined, r = i.rows.at(-1); return p?.type && r ? [{ p, store: i.store, price: r.price, perKg: i.perKg }] : []; }); };
const caught = (rows: readonly Row[], id: number, limit: Limit) => oddOnes(rows.flatMap((x): Seen[] => { const y = seen(x.p, x.store, x.price, x.perKg); return y ? [y] : []; }), limit).some((o) => o.productId === id);

export interface Outcome { kind: string; name: string; how: string; times: number; size: string; read: string; exporter: boolean; check: boolean }
/** `s` must be clean already: the only thing wrong in it is what we put there. */
export function plant(s: Source): (Outcome | string)[] {
  let seed = 20261225; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647, all = Map.groupBy(rowsOf(s), (r) => r.p.type!);
  return MISTAKES.map(([kind, words, times, how]) => {
    const shelf = all.get(kind) ?? [], fits = [...new Set(shelf.filter((r) => !r.perKg && r.p.qty && words.test(r.p.name)).map((r) => r.p))];
    if (!fits.length) return `${kind} ${words}: no such product`;
    const p = fits[Math.floor(rnd() * fits.length)]!, qty = p.qty! * times, bad = { ...p, qty }, rows = shelf.map((r) => (r.p === p ? { ...r, p: bad } : r));
    return { kind, name: p.name, how, times, size: `${p.qty} ${p.unit}`, read: `${+qty.toPrecision(6)} ${p.unit}`, exporter: caught(rows, p.id, IGNORE), check: caught(rows, p.id, NONSENSE) };
  });
}
export function print(s: Source): void {
  const list = plant(clean(s).source), found = list.filter((x) => typeof x !== "string");
  for (const x of list) console.log(typeof x === "string" ? `??  ${x}` : `${x.exporter ? "caught " : "MISSED "} ${x.check ? "stops the build " : "                "} ${x.kind}: ${x.name}, ${x.size} read as ${x.read} (${x.how})`);
  console.log(`${found.filter((x) => x.exporter).length} of ${found.length} lose the size in the exporter; ${found.filter((x) => x.check).length} would stop the build if the exporter had let them through`);
}

if (import.meta.main) {
  const arg = (n: string) => { const i = process.argv.indexOf(`--${n}`); return i > 0 ? process.argv[i + 1] : undefined; };
  const db = new Database(arg("db") ?? "work/state.sqlite"), day = arg("day") ?? new Date().toISOString().slice(0, 10);
  print(loadSource(db, { day, builtAt: `${day}T04:00:00Z`, types: TAXONOMY, only: exportStores() }));
}
