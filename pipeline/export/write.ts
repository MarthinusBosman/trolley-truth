/** Puts the built files on disk: checks sizes first, writes next to the target, then swaps the folders. */
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { brandFiles, kindFiles, startFile, weight, wordFiles } from "@tt/shared/start";
import type { IndexRow } from "@tt/shared/types";
import { buildMeals } from "../meals/build.ts";
import type { Built } from "./build.ts";

export const MAX_FILE = 5_000_000, MAX_INDEX_GZIP = 2_000_000, MAX_FILES = 15_000;
export const DATA_DIR = join(import.meta.dir, "../../web/static/data");
const GITIGNORE = "# Written by pipeline/export.ts or pipeline/demo.ts, never committed.\n*\n!.gitignore\n";

/** Rows in one or more files of at most `limit` bytes; the ones most people look for go first. Every file keeps the order of the ids. */
export function splitIndex(rows: readonly IndexRow[], limit: number): IndexRow[][] {
  const size = (r: IndexRow) => Buffer.byteLength(JSON.stringify(r)) + 1;
  if (rows.reduce((a, r) => a + size(r), 0) <= limit) return [[...rows]];
  const rank = (r: IndexRow) => weight(r[9].length, r[3] >= 0, r[6]);
  const parts: IndexRow[][] = [[]];
  let left = limit;
  for (const r of [...rows].sort((a, b) => rank(b) - rank(a) || a[0] - b[0])) { const n = size(r); if (n > left) { parts.push([]); left = limit; } parts.at(-1)!.push(r); left -= n; }
  return parts.map((p) => p.sort((a, b) => a[0] - b[0]));
}

/** File name -> JSON text. */
export function toFiles(b: Built, indexLimit = MAX_FILE * 0.9): Map<string, string> {
  const f = new Map<string, string>();
  const put = (name: string, v: unknown) => f.set(name, JSON.stringify(v));
  put("meta.json", b.meta); const parts = splitIndex(b.index.products, indexLimit), built = b.meta.builtAt, [first, ...more] = parts.map((products) => ({ v: 1, products }));
  const names = more.map((_, i) => `index-${i + 2}.json`);
  put("index.json", { ...first, built, ...(b.index.moved ? { moved: b.index.moved } : {}), ...(names.length ? { more: names } : {}) }); more.forEach((m, i) => put(names[i]!, m));
  put("start.json", startFile(parts, b.types.types, built)); for (const [slug, k] of kindFiles(parts, b.types.types, built)) put(`k/${slug}.json`, k);
  for (const [n, x] of brandFiles(parts, built)) put(`b/${n}.json`, x); for (const [n, x] of wordFiles(parts, built)) put(`w/${n}.json`, x);
  put("types.json", b.types); put("specials.json", b.specials);
  put("movers.json", b.movers); put("shrink.json", b.shrink); put("basket.json", b.basket);
  put("meals.json", buildMeals(b));
  if (b.barcodes) put("barcodes.json", b.barcodes);
  if (b.usual) put("usual.json", b.usual);
  for (const [n, s] of [...b.shards].sort((x, y) => x[0] - y[0])) put(`p/${n}.json`, s);
  return f;
}

export interface SizeReport { files: number; bytes: number; indexGzip: number; biggest: [string, number]; problems: string[] }
export function checkSizes(files: Map<string, string>): SizeReport {
  const problems: string[] = [];
  let bytes = 0, biggest: [string, number] = ["", 0];
  for (const [name, text] of files) {
    const n = Buffer.byteLength(text); bytes += n;
    if (n > biggest[1]) biggest = [name, n];
    if (n > MAX_FILE) problems.push(`${name} is ${(n / 1e6).toFixed(1)} MB (limit 5 MB)`);
  }
  const indexGzip = [...files].filter(([n]) => n.startsWith("index")).reduce((a, [, text]) => a + Bun.gzipSync(Buffer.from(text)).length, 0);
  if (indexGzip > MAX_INDEX_GZIP) problems.push(`the search index is ${(indexGzip / 1e6).toFixed(2)} MB gzipped (limit 2 MB)`);
  if (files.size > MAX_FILES) problems.push(`${files.size} files (limit ${MAX_FILES})`);
  return { files: files.size, bytes, indexGzip, biggest, problems };
}

/** Readers see the old folder or the new one, never half of each. Throws, leaving the old data alone, when over budget. */
export function writeData(b: Built, dir = DATA_DIR): SizeReport {
  const files = toFiles(b), report = checkSizes(files);
  if (report.problems.length) throw new Error(`Export too big: ${report.problems.join("; ")}`);
  const next = `${dir}.next`, old = `${dir}.old`;
  rmSync(next, { recursive: true, force: true }); rmSync(old, { recursive: true, force: true });
  for (const sub of ["p", "k", "b", "w"]) mkdirSync(join(next, sub), { recursive: true });
  for (const [name, text] of files) writeFileSync(join(next, name), text);
  writeFileSync(join(next, ".gitignore"), existsSync(join(dir, ".gitignore")) ? readFileSync(join(dir, ".gitignore")) : GITIGNORE);
  mkdirSync(dirname(dir), { recursive: true });
  if (existsSync(dir)) renameSync(dir, old);
  renameSync(next, dir);
  rmSync(old, { recursive: true, force: true });
  return report;
}
