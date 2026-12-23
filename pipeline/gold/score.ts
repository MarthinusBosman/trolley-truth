/**
 * Scores the engine against hand labels: bun pipeline/gold/score.ts titles-1.json [titles-2.json ...] [--rules] [--errors]
 * --rules ignores everything Haiku said. Precision: of the answers given, how many are right. Coverage: how many got an answer.
 */
import { openDb } from "../db.ts";
import { loadWork } from "../classify.ts";
import { decide, type FullFacts, titleKey } from "../facts/decide.ts";
import { readType } from "../facts/rules.ts";
import type { Unit } from "../../shared/types.ts";

export interface GoldTitle { name: string; brand: string | null; store: string; category: string[]; sizeText?: string; perKg?: boolean; label: { types: string[]; size: "any" | null | { qty: number; unit: Unit }; attrs: Record<string, string> } }
export interface Score { n: number; typeRight: number; typeWrong: number; typeNone: number; sizeN: number; sizeRight: number; sizeWrong: number; sizeNone: number; attrN: number; attrRight: number; attrWrong: number; errors: string[] }

export function score(gold: GoldTitle[], read: (g: GoldTitle) => FullFacts): Score {
  const s: Score = { n: gold.length, typeRight: 0, typeWrong: 0, typeNone: 0, sizeN: 0, sizeRight: 0, sizeWrong: 0, sizeNone: 0, attrN: 0, attrRight: 0, attrWrong: 0, errors: [] };
  for (const g of gold) {
    const f = read(g), want = g.label.types, ok = f.type ? want.includes(f.type) : want.includes("null") || want.includes("x");
    if (ok) s.typeRight++; else { if (f.type) s.typeWrong++; else s.typeNone++; s.errors.push(`type ${f.type ?? "-"} (${f.source} ${f.confidence}), should be ${want.join("|")}: ${g.name}`); }
    if (g.label.size !== "any" && !(want.length === 1 && want[0] === "x")) {
      s.sizeN++;
      const z = g.label.size, right = z ? f.qty === z.qty && f.unit === z.unit : f.qty === null;
      if (right) s.sizeRight++; else { if (f.qty === null) s.sizeNone++; else s.sizeWrong++; s.errors.push(`size ${f.qty} ${f.unit}, should be ${z ? `${z.qty} ${z.unit}` : "none"}: ${g.name}`); }
    }
    if (ok) for (const [k, v] of Object.entries(g.label.attrs)) { s.attrN++; if (f.attrs[k] === v) s.attrRight++; else { if (f.attrs[k]) s.attrWrong++; s.errors.push(`${k}=${f.attrs[k] ?? "-"}, should be ${v}: ${g.name}`); } }
  }
  return s;
}
const pct = (a: number, b: number) => `${(100 * a / Math.max(1, b)).toFixed(1)}%`;
export function report(name: string, s: Score): string {
  return `${name}: ${s.n} titles. Type: right ${pct(s.typeRight, s.n)}, wrong ${s.typeWrong}, no answer ${s.typeNone}. Size: right ${pct(s.sizeRight, s.sizeN)} of ${s.sizeN}, wrong ${s.sizeWrong}, no answer ${s.sizeNone}. Attributes: right ${pct(s.attrRight, s.attrN)} of ${s.attrN}, wrong ${s.attrWrong}.`;
}

if (import.meta.main) {
  const files = process.argv.slice(2).filter((a) => !a.startsWith("--")), rules = process.argv.includes("--rules");
  const db = openDb(), { work, book } = loadWork(db), by = new Map(work.map((w) => [w.key, w]));
  let untold = 0; const all: GoldTitle[] = [];
  const read = (g: GoldTitle): FullFacts => { const w = by.get(titleKey(g)), told = rules ? null : w?.stored?.told; if (!told && !rules) untold++; return decide(g, book, told, rules ? null : w?.stored?.tie, w?.rule ?? readType(g.name, g.category)); };
  for (const f of files) {
    const gold = (await Bun.file(f.includes("/") ? f : new URL(f, import.meta.url).pathname).json()) as GoldTitle[], s = score(gold, read);
    all.push(...gold); console.log(report(f, s)); if (process.argv.includes("--errors")) console.log(`  ${s.errors.join("\n  ")}`);
  }
  if (files.length > 1) console.log(report("all", score(all, read)));
  if (untold) console.log(`${untold} readings were by rules alone, because Haiku has not seen the title`);
}
