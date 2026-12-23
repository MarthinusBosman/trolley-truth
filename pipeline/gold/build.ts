/** Joins drawn titles (sample.ts) with hand-written labels: "12 milk-uht|milk-fresh 6000 ml fat=full-cream". "*" = size not scored, "null" = no size printed, "x" = not a grocery. */
import { DEF } from "../../shared/taxonomy.ts";
const [titles, labels, out] = process.argv.slice(2) as [string, string, string];
const list = await Bun.file(titles).json(), rows: unknown[] = [];
for (const l of (await Bun.file(labels).text()).split("\n")) {
  if (!l.trim()) continue;
  const [n, type, ...rest] = l.trim().split(/\s+/), t = list[Number(n) - 1], types = type!.split("|");
  if (!t) throw new Error(`no title ${n}`);
  for (const x of types) if (x !== "x" && x !== "null" && !DEF.has(x)) throw new Error(`line ${n}: unknown type ${x}`);
  const size = rest[0] === "*" ? "any" : rest[0] === "null" || !rest[0] ? null : { qty: Number(rest[0]), unit: rest[1] };
  const attrs = Object.fromEntries((rest.at(-1)?.includes("=") ? rest.at(-1)!.split(",") : []).map((a) => a.split("=") as [string, string]));
  for (const [k, v] of Object.entries(attrs)) if (!types.some((x) => DEF.get(x)?.attrs[k]?.values.includes(v))) throw new Error(`line ${n}: unknown ${k}=${v}`);
  rows.push({ ...t, label: { types, size, attrs } });
}
await Bun.write(out, `[\n${rows.map((r) => JSON.stringify(r)).join(",\n")}\n]\n`);
console.log(`${rows.length} labelled titles -> ${out}`);
