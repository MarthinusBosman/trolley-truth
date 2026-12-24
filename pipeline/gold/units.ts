/**
 * Is every kind compared in the right unit? Holds what a shopper compares (units.txt) against what the site does.
 *   bun pipeline/gold/units.ts [--facts FILE] [--all]
 * With --facts (made by shelves.ts --facts) it also counts what the titles of each kind give: how many can be compared at all, and in what.
 */
import { join } from "node:path";
import { unitShow } from "../../shared/price.ts";
import { TAXONOMY } from "../../shared/taxonomy.ts";
import type { Unit } from "../../shared/types.ts";

/** "per kg" for grams, and so on; what one of it is called otherwise. */
const word = (slug: string, unit: Unit) => (unit === "ml" ? "litre" : unit === "g" ? "kg" : unitShow("each", [], slug).label.replace("per ", ""));
const measured = new Set(["kg", "litre"]);

/** kind -> [what it is compared by, the parts of it that go by something else] */
export async function wanted(): Promise<Map<string, { by: string; parts: string[] }>> {
  const out = new Map<string, { by: string; parts: string[] }>();
  for (const line of (await Bun.file(join(import.meta.dir, "units.txt")).text()).split("\n")) {
    if (!line.trim() || line.startsWith("#")) continue;
    const [by, kinds] = line.split("|").map((x) => x.trim()) as [string, string];
    for (const k of kinds.split(/\s+/)) {
      const [slug, part] = k.split("/") as [string, string | undefined], had = out.get(slug);
      if (had && had.by !== by) throw new Error(`units.txt: ${slug} is there twice`);
      if (had) had.parts.push(part ?? ""); else out.set(slug, { by, parts: part ? [part] : [] });
    }
  }
  return out;
}

if (import.meta.main) {
  const want = await wanted(), at = process.argv.indexOf("--facts"), units = new Map<string, Record<string, number>>();
  for (const s of want.keys()) if (!TAXONOMY.some((t) => t.slug === s)) throw new Error(`units.txt: no kind ${s}`);
  if (at > 0) for (const l of (await Bun.file(process.argv[at + 1]!).text()).split("\n")) {
    const [, , type, size] = l.split("\t"); if (!type) continue;
    const u = /[a-z]+/.exec(size!)?.[0] ?? "none", n = units.get(type) ?? units.set(type, {}).get(type)!; n[u] = (n[u] ?? 0) + 1;
  }
  let same = 0;
  for (const t of TAXONOMY) {
    const w = want.get(t.slug); if (!w) { console.log(`MISSING ${t.slug}`); continue; }
    const has = word(t.slug, t.unit), n = units.get(t.slug) ?? {}, all = Object.values(n).reduce((a, b) => a + b, 0);
    // The unit itself is wrong, only its name is, or both are right.
    const kind = has === w.by ? "" : measured.has(has) !== measured.has(w.by) ? "UNIT" : measured.has(has) ? "KG/L" : "NAME";
    if (!kind) same++;
    if (kind || process.argv.includes("--all")) console.log(`${kind.padEnd(5)}${t.slug}: shopper ${w.by}${w.parts.length ? ` (${w.parts.join(", ")})` : ""}, site ${has}${all ? `; ${["ml", "g", "ea", "none"].filter((u) => n[u]).map((u) => `${u} ${n[u]}`).join(", ")}` : ""}`);
  }
  console.log(`${same} of ${TAXONOMY.length} the same`);
}
