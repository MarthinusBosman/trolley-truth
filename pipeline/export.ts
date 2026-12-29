/**
 * Writes web/static/data/ from work/state.sqlite: `bun pipeline/export.ts [--db file] [--out folder] [--day YYYY-MM-DD]`.
 * TT_STORES=woolworths,clicks puts only those stores on the site. `--sample` needs no database: invented stores, products and prices only.
 * Checks the result before it replaces the old files; on any error the old files stay.
 */
import { Database } from "bun:sqlite";
import { existsSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { TaxonomyType } from "@tt/shared/types";
import { checkBuilt, summary } from "./check-data.ts";
import { exportStores } from "./config.ts";
import { sampleSource } from "./demo.ts";
import { build } from "./export/build.ts";
import { loadSource } from "./export/load.ts";
import { clean, describeOdd } from "./export/sanity.ts";
import { moreSize } from "./export/more.ts";
import { DATA_DIR, writeData } from "./export/write.ts";

const ROOT = join(import.meta.dir, "..");
/** Today in South Africa (UTC+2, no daylight saving). */
export const todaySast = (now = new Date()): string => new Date(now.getTime() + 2 * 3600_000).toISOString().slice(0, 10);

export async function loadTypes(): Promise<TaxonomyType[]> {
  const m = (await import("../shared/taxonomy.ts" as string)) as Record<string, unknown>;
  const list = m.TAXONOMY ?? m.taxonomy ?? m.TYPES ?? m.default;
  if (!Array.isArray(list) || !list.length) throw new Error("shared/taxonomy.ts has no list of types");
  return list as TaxonomyType[];
}

export async function exportData(o: { db?: string; out?: string; day?: string; types?: TaxonomyType[]; /** Store ids; default: TT_STORES, or all we read. */ stores?: string[] } = {}) {
  const file = o.db ?? (process.env.TT_STATE || join(ROOT, "work/state.sqlite"));
  if (!existsSync(file)) throw new Error(`No database at ${file}. Run the collector first, or use pipeline/demo.ts.`);
  const db = new Database(file), day = o.day ?? todaySast();
  db.run("PRAGMA busy_timeout = 10000");
  try {
    const { source, removed, dropped, errors } = clean(loadSource(db, { day, builtAt: new Date().toISOString(), types: o.types ?? (await loadTypes()), only: o.stores ?? exportStores() }));
    if (!source.items.length) throw new Error("The database has no items: nothing exported.");
    const built = build(source), check = checkBuilt(built);
    check.errors.unshift(...errors);
    check.review.unshift(...dropped.map((d) => `left out: ${d}`), ...removed.map((r) => `size ignored: ${describeOdd(r)}`));
    if (check.errors.length) throw new Error(`Export stopped, ${check.errors.length} errors:\n${check.errors.slice(0, 30).join("\n")}`);
    return { built, check, removed, dropped, sizes: writeData(built, o.out ?? DATA_DIR) };
  } finally { db.close(); }
}

/** The public demo: nothing in it comes from a store. */
export function exportSample(o: { out?: string; day?: string } = {}) {
  const built = build(sampleSource(o.day ?? todaySast())), check = checkBuilt(built);
  if (check.errors.length) throw new Error(`Sample stopped, ${check.errors.length} errors:\n${check.errors.slice(0, 30).join("\n")}`);
  return { built, check, removed: [], dropped: [], sizes: writeData(built, o.out ?? DATA_DIR) };
}

if (import.meta.main) {
  const arg = (n: string) => { const i = process.argv.indexOf(`--${n}`); return i > 0 ? process.argv[i + 1] : undefined; };
  const t0 = performance.now();
  try {
    const r = process.argv.includes("--sample") ? exportSample({ out: arg("out"), day: arg("day") }) : await exportData({ db: arg("db"), out: arg("out"), day: arg("day") });
    if (arg("report")) writeFileSync(arg("report")!, r.check.review.join("\n") + "\n");
    console.log(summary(r.built, r.check));
    console.log(`${r.sizes.files} files, ${(r.sizes.bytes / 1e6).toFixed(1)} MB, biggest ${r.sizes.biggest[0]} ${(r.sizes.biggest[1] / 1e6).toFixed(2)} MB, index ${(r.sizes.indexGzip / 1e6).toFixed(2)} MB gzipped (about ${(moreSize(r.built.index.products) / 1e3).toFixed(0)} KB of it words of other shops' titles, budget 60), ${((performance.now() - t0) / 1000).toFixed(1)} s`);
  } catch (e) { console.error((e as Error).message); process.exit(1); }
}
