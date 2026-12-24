/**
 * Runs written searches through the real search (the one in the browser) over the real exported data and says which answers are wrong.
 *   bun pipeline/gold/searches.ts [--set 1,2,8] [--show] [--only text] [--cards] [--data folder]
 * Without --show only the wrong ones are printed. Reads web/static/data; make that with `bun pipeline/export.ts`.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { Engine } from "../../web/src/lib/engine.ts";
import type { Answer, Row } from "../../web/src/lib/model.ts";
import { TAXONOMY } from "../../shared/taxonomy.ts";
import type { IndexFile, Meta, TypesFile } from "../../shared/types.ts";

export interface Wish { q: string; types: string[]; is: RegExp | null; win: RegExp | null; not: RegExp | null; qty: number | null; unit: string | null; count: number | null; least: number; mixed: boolean; none: boolean; told: boolean; /** Too vague for one price: offers kinds to choose from. */ asks: boolean; /** Several things in one search. */ parts: boolean }
const GROUPS: Record<string, string> = {
  "@milk": "milk-fresh milk-uht", "@cheese": "cheese-cheddar cheese-gouda cheese-mozzarella cheese-other",
  "@chicken": "chicken-whole chicken-portions chicken-breast chicken-thigh chicken-drumstick chicken-wings",
  "@beef": "beef-mince beef-steak beef-stew beef-roast beef-other", "@lamb": "lamb-chops lamb-roast lamb-stew lamb-mince", "@pork": "pork-chops pork-rashers pork-ribs pork-roast pork-mince",
};
export function readWishes(text: string): Wish[] {
  return text.split("\n").filter((l) => l.trim() && !l.startsWith("#")).map((l) => {
    const [q, types = "", ...rest] = l.split(" | ").map((x) => x.trim()), c = rest.join(" | ");
    const re = (sign: string) => { const m = new RegExp(`(?:^|\\s)${sign}/(.*?)/(i?)(?=\\s|$)`).exec(c); return m ? new RegExp(m[1]!, m[2]) : null; };
    const size = /(?:^|\s)#([\d.]+)(ml|g|each)/.exec(c), n = /(?:^|\s)x(\d+)/.exec(c), least = /(?:^|\s)>(\d+)/.exec(c);
    return { q: q!, types: types.split(/\s+/).filter((t) => t && t !== "-").flatMap((t) => (GROUPS[t] ?? t).split(" ")), least: Number(least?.[1] ?? 0), is: re("="), win: re("\\^"), not: re("!"), qty: size ? Number(size[1]) : null, unit: size?.[2] ?? null, count: n ? Number(n[1]) : null, mixed: /\bmixed$/.test(c), none: /\bnone$/.test(c), told: /\btold$/.test(c), asks: /\basks$/.test(c), parts: /\bparts$/.test(c) };
  });
}
/** What is wrong with an answer; empty when it is what the shopper expects. */
export function judge(w: Wish, a: Answer, count: number): string[] {
  const bad: string[] = [], top = a.rows.slice(0, 10), kind = (r: Row) => !w.types.length || w.types.includes(r.type ?? "");
  if (w.parts) return a.parts.length > 1 ? [] : ["does not see several things"];
  if (a.parts.length && !w.none) return [`splits it: ${a.parts.join(" + ")}`];
  if (w.told && !a.rows.length) return []; // "nothing found" says it too
  if (w.none) return a.rows.length ? ["should find nothing"] : a.tryThese.length ? [] : ["no suggestions"];
  if (!top.length) return ["nothing found"];
  const ask = a.ask;
  if (w.asks) return a.winner ? ["names one winner"] : ask.length < 3 || ask.length > 6 ? [`${ask.length} choices`] : [];
  if (ask.length) return [`asks: ${ask.map((c) => c.label).join(", ")}`];
  const off = top.filter((r) => !kind(r)); if (off.length) bad.push(`${off.length} of another kind (${[...new Set(off.map((r) => r.type))].join(" ")})`);
  if (!a.winner && !w.mixed && !w.told && !a.mixed && a.rows.some((r) => r.offers[0]!.inStock && !r.offers[0]!.stale && !r.unsure.length && r.qty)) bad.push("no best price");
  if (w.mixed && a.winner) bad.push("a best price over mixed things");
  if (a.total < w.least) bad.push(`only ${a.total} products`);
  if (w.told && !a.missing.length) bad.push("does not say that nobody has it");
  if (!w.told && a.missing.length) bad.push(`says nobody has ${a.missing}`);
  // A row that says itself what is not known about it ("grain not stated") is honest, and never wins.
  const first = [...top.slice(0, 5).filter((r) => !r.unsure.length), ...(a.winner ? [a.winner] : [])], words = (r: Row) => `${r.brand ?? ""} ${r.name}`;
  if (w.is && first.some((r) => !w.is!.test(words(r)))) bad.push(`not ${w.is}: ${first.find((r) => !w.is!.test(words(r)))!.name}`);
  if (w.win && a.winner && !w.win.test(words(a.winner))) bad.push(`winner is not ${w.win}`);
  if (w.not && first.some((r) => w.not!.test(words(r)))) bad.push(`is ${w.not}: ${first.find((r) => w.not!.test(words(r)))!.name}`);
  if (w.qty && a.winner && !a.otherSize && !((a.winner.qty === w.qty || (a.winner.qty ?? 0) / a.winner.packs === w.qty))) bad.push(`winner is ${a.winner.size}`);
  if (w.count && count !== w.count) bad.push(`read as ${count}`);
  const o = a.winner?.offers[0]; if (o && (!o.inStock || o.stale)) bad.push("winner not for sale");
  if (a.winner?.unsure.length) bad.push("winner unsure");
  return bad;
}
const DATA = join(import.meta.dir, "../../web/static/data");
export function loadEngine(dir = DATA): Engine {
  const read = <T>(f: string) => JSON.parse(readFileSync(join(dir, f), "utf8")) as T, first = read<IndexFile>("index.json");
  // The words of today's code, not those of the last export; the order of the kinds must still be the same.
  const saved = read<TypesFile>("types.json"), types = saved.types.every((t, i) => TAXONOMY[i]?.slug === t.slug) ? { v: 1 as const, types: TAXONOMY } : saved;
  return new Engine({ v: 1, products: first.products.concat(...(first.more ?? []).map((f) => read<IndexFile>(f).products)) }, types, read<Meta>("meta.json"));
}
export const wishes = (set: string | number): Wish[] => readWishes(readFileSync(join(import.meta.dir, `searches-${set}.txt`), "utf8"));

if (import.meta.main) {
  const arg = (n: string) => { const i = process.argv.indexOf(`--${n}`); return i > 0 ? process.argv[i + 1] : undefined; };
  if (!existsSync(join(arg("data") ?? DATA, "index.json"))) throw new Error("No exported data: run `bun pipeline/export.ts` first.");
  const e = loadEngine(arg("data")), show = process.argv.includes("--show"), only = arg("only"), sets = (arg("set") ?? "1,2,3").split(",").filter((s) => existsSync(join(import.meta.dir, `searches-${s}.txt`)));
  const who = { stores: [], cards: process.argv.includes("--cards") ? e.meta.stores.flatMap((s) => s.cards.map((c) => c.id)) : [] };
  for (const set of sets) {
    const list = wishes(set).filter((w) => !only || w.q.includes(only)), times: number[] = []; let wrong = 0;
    for (const w of list) {
      const t = performance.now(), a = e.search(w.q, {}, who); times.push(performance.now() - t);
      const bad = judge(w, a, a.count); if (bad.length) wrong++;
      if (!bad.length && !show) continue;
      const line = (r: Row) => `${r.name.slice(0, 58)}${r.type === w.types[0] ? "" : ` {${r.type}}`} ${r.offers[0]!.unitPrice ? ((r.offers[0]!.unitPrice! * (r.show?.factor ?? a.factor)) / 100).toFixed(2) : "?"}${r.unsure.length ? "~" : ""}`;
      console.log(`${bad.length ? "BAD" : "ok "} ${w.q}${bad.length ? `  << ${bad.join("; ")}` : ""}\n    [${a.reading ?? "words"}; ${a.total}${a.otherSize ? `; no ${a.otherSize}` : ""}] WIN ${a.winner ? line(a.winner) : "-"} ${a.unitLabel} | ${a.rows.slice(0, 10).filter((r) => r.id !== a.winner?.id).map(line).join(" | ")}${a.tryThese.length ? ` try: ${a.tryThese.join(", ")}` : ""}${a.missing.length ? ` NOBODY HAS: ${a.missing.join(" ")}` : ""}${a.ask.map((c) => `\n      ? ${c.label} -> "${c.q}" ${((c.offer.unitPrice ?? 0) * c.factor / 100).toFixed(2)} ${c.unitLabel} at ${c.offer.store}`).join("")}`);
    }
    times.sort((x, y) => x - y);
    console.log(`Set ${set}: ${list.length - wrong} of ${list.length} right, ${wrong} wrong. Middle ${times[times.length >> 1]?.toFixed(1)} ms, slowest ${times.at(-1)?.toFixed(1)} ms.`);
  }
}
