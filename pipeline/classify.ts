/**
 * bun pipeline/classify.ts: reads every active item's title into facts (type, attributes, size, brand).
 * Rules first; titles never seen before go to Haiku when TT_LLM_CMD is set. Answers are saved as they arrive, so a run that
 * stops halfway loses nothing. Options: --rules (no Haiku), --limit N (ask about at most N titles), --stats (only report).
 */
import type { Database } from "bun:sqlite";
import { DEF, TAXONOMY_VERSION } from "../shared/taxonomy.ts";
import { openDb } from "./db.ts";
import { BrandBook } from "./facts/brands.ts";
import { decide, type Stored, type Title, titleKey } from "./facts/decide.ts";
import { type Ask, buildPrompt, checkRow, type Told } from "./facts/haiku.ts";
import { type Asker, goneNote, jsonArray, llmCommand, makeAsker, type Usage } from "./facts/llm.ts";
import { readType, type TypeRead } from "./facts/rules.ts";
import { buildTie, checkTie } from "./facts/tie.ts";

export const BATCH = 80;
/** Haiku is asked in rounds of this many calls; every answer is saved at once. */
const ROUND = 48;

interface Row { id: number; store: string; name: string; brand_raw: string | null; store_category: string | null; size_text: string | null; per_kg: number }
export interface Work { key: string; title: Title; items: number; cats: string[][]; rule: TypeRead; stored: Stored | null }

const parseCategory = (s: string | null): string[] => { if (!s) return []; try { const v = JSON.parse(s); return Array.isArray(v) ? v.map(String) : [s]; } catch { return s.split(/\s*>\s*/); } };

/** Every distinct title among the active items, with what we already know about it. */
export function loadWork(db: Database): { work: Work[]; book: BrandBook } {
  const rows = db.query("SELECT id, store, name, brand_raw, store_category, size_text, per_kg FROM items WHERE active = 1 ORDER BY id").all() as Row[];
  const book = new BrandBook(rows.map((r) => r.brand_raw));
  const known = new Map((db.query("SELECT title_key AS k, json FROM facts WHERE version = ? AND title_key NOT LIKE 'pair:%'").all(TAXONOMY_VERSION) as { k: string; json: string }[]).map((r) => [r.k, r.json]));
  const by = new Map<string, Work>();
  for (const r of rows) {
    const title: Title = { store: r.store, name: r.name, brand: r.brand_raw, category: parseCategory(r.store_category), sizeText: r.size_text, perKg: !!r.per_kg };
    const key = titleKey(title), w = by.get(key);
    if (w) { w.items++; if (!w.cats.some((c) => c.join() === title.category.join())) w.cats.push(title.category); continue; }
    const j = known.get(key);
    by.set(key, { key, title, items: 1, cats: [title.category], rule: null as unknown as TypeRead, stored: j ? (JSON.parse(j) as Stored) : null });
  }
  for (const w of by.values()) {
    w.rule = readType(w.title.name, w.title.category);
    // Another shop may file the same title somewhere clearer.
    for (const c of w.cats.slice(1)) { const r = readType(w.title.name, c); if (r.confidence > w.rule.confidence) { w.rule = r; w.title = { ...w.title, category: c }; } }
  }
  return { work: [...by.values()], book };
}

export interface ClassifyReport { titles: number; /** new titles there were to ask about */ wanted: number; /** and how many got a usable answer */ asked: number; ties: number; usage: Usage }
const add = (a: Usage, b: Usage) => { a.calls += b.calls; a.failed += b.failed; a.in += b.in; a.out += b.out; if (b.gone) a.gone = b.gone; };
const chunk = <T>(xs: T[], n: number): T[][] => Array.from({ length: Math.ceil(xs.length / n) }, (_, i) => xs.slice(i * n, i * n + n));

export async function classify(db: Database, o: { ask?: Asker | null; limit?: number; log?: (s: string) => void } = {}): Promise<ClassifyReport> {
  const { work, book } = loadWork(db), log = o.log ?? (() => {});
  const usage: Usage = { calls: 0, failed: 0, in: 0, out: 0 };
  const put = db.query("INSERT INTO facts(title_key, json, source, version, at) VALUES(?,?,?,?,?) ON CONFLICT(title_key) DO UPDATE SET json=excluded.json, source=excluded.source, version=excluded.version, at=excluded.at WHERE facts.source <> 'manual'");
  const save = (ws: Work[]) => db.transaction(() => {
    for (const w of ws) {
      const s = w.stored, facts = decide(w.title, book, s?.told, s?.tie, w.rule);
      const json = JSON.stringify({ facts, ...(s?.told ? { told: s.told } : {}), ...(s?.tie ? { tie: s.tie } : {}), version: TAXONOMY_VERSION } satisfies Stored);
      put.run(w.key, json, facts.source === "rule" ? "rule" : "haiku", TAXONOMY_VERSION, new Date().toISOString());
    }
  })();

  let wanted = 0, asked = 0, ties = 0;
  if (o.ask) {
    // Sorted by aisle, so that each request needs the details of few types.
    const todo = work.filter((w) => !w.stored?.told).slice(0, o.limit ?? Infinity)
      .sort((a, b) => (a.rule.aisles.join() + a.title.category.join()).localeCompare(b.rule.aisles.join() + b.title.category.join()));
    wanted = todo.length;
    const run = async (list: Work[], size: number) => {
      const t0 = Date.now(); let done = 0;
      for (const round of chunk(chunk(list, size), ROUND)) {
        add(usage, await o.ask!(round.map((b) => buildPrompt(b.map(toAsk))), (i, text) => {
          const got: Work[] = [];
          for (const row of (text && jsonArray(text)) || []) {
            const r = checkRow(row), w = r && round[i]![r.id - 1];
            if (w && r) { w.stored = { ...(w.stored ?? { facts: null as never, version: TAXONOMY_VERSION }), told: r.told }; got.push(w); }
          }
          save(got); asked += got.length; done += round[i]!.length;
        }));
        log(`Haiku: ${done} of ${list.length} titles, ${usage.in} tokens in, ${usage.out} out, ${Math.round((Date.now() - t0) / 1000)} s`);
      }
    };
    await run(todo, BATCH);
    const missed = todo.filter((w) => !w.stored?.told);
    if (missed.length) { log(`${missed.length} titles without a usable answer, asking again in small groups`); await run(missed, 20); }
    // Rules and Haiku disagree: a second look with only the choices in question.
    const open = work.filter((w) => w.stored?.told && !w.stored.tie && w.rule.type && w.rule.confidence >= 0.5 && w.stored.told.type !== w.rule.type);
    for (const round of chunk(chunk(open, 40), ROUND)) {
      const items = round.map((b) => b.map((w) => ({ name: w.title.name, brand: w.title.brand, category: w.cats.map((c) => c.slice(-2).join(" > ")).slice(0, 2).join("; "), choices: [...new Set([w.rule.type!, w.stored!.told!.type, ...w.rule.candidates.slice(0, 3)])].filter((x): x is string => !!x && DEF.has(x)) })));
      add(usage, await o.ask(items.map(buildTie), (i, text) => {
        const got: Work[] = [];
        for (const row of (text && jsonArray(text)) || []) { const r = checkTie(row, items[i]!), w = r && round[i]![r.id - 1]; if (w && r) { w.stored!.tie = r.type; got.push(w); } }
        save(got); ties += got.length;
      }));
      log(`Second look: ${ties} of ${open.length}`);
    }
  }
  save(work);
  return { titles: work.length, wanted, asked, ties, usage };
}
const toAsk = (w: Work): Ask => ({ name: w.title.name, brand: w.title.brand, category: w.title.category, aisles: w.rule.aisles, candidates: w.rule.candidates });

/** Told answers that no longer fit the taxonomy are never used. */
export const usable = (t: Told): boolean => t.type === null || DEF.has(t.type);

function stats(db: Database): string {
  const n = (sql: string) => (db.query(sql).get() as { n: number }).n;
  const rows = db.query("SELECT json, source FROM facts WHERE version = ? AND title_key NOT LIKE 'pair:%'").all(TAXONOMY_VERSION) as { json: string; source: string }[];
  const c: Record<string, number> = {}; let sized = 0, typed = 0, food = 0;
  for (const r of rows) { const f = (JSON.parse(r.json) as Stored).facts; c[f.source] = (c[f.source] ?? 0) + 1; if (f.grocery) { food++; if (f.type) typed++; if (f.type && f.qty) sized++; } }
  return `items ${n("SELECT count(*) n FROM items WHERE active = 1")}, titles ${rows.length}, by ${JSON.stringify(c)}; groceries ${food}: type known ${pct(typed, food)}, type and size ${pct(sized, food)}`;
}
const pct = (a: number, b: number) => `${(100 * a / Math.max(1, b)).toFixed(1)}%`;

if (import.meta.main) {
  const arg = (k: string) => { const i = process.argv.indexOf(k); return i < 0 ? undefined : process.argv[i + 1]; };
  const db = openDb(), cmd = process.argv.includes("--rules") ? null : llmCommand();
  if (!process.argv.includes("--stats")) {
    if (!cmd) console.log("No TT_LLM_CMD: rules only.");
    const r = await classify(db, { ask: cmd && makeAsker(cmd), limit: arg("--limit") ? Number(arg("--limit")) : undefined, log: console.log });
    console.log(`${r.titles} titles; Haiku read ${r.asked} of ${r.wanted}, second look at ${r.ties}; ${r.usage.calls} calls, ${r.usage.in} tokens in, ${r.usage.out} out, ${r.usage.failed} failed`);
    const note = goneNote(r.usage); if (note) console.log(note);
  }
  console.log(stats(db));
  db.close();
}
