/**
 * Joins products drawn by risky.ts with the answers: bun pipeline/gold/risky-label.ts DRAWN.json ANSWERS.txt OUT.json [--show]
 * "7=2,3" titles 2 and 3 do not belong to product 7, "12?" can't be told, all others were read and are right. Prints the counts per group and how
 * many wrong ones changed the lowest price. --show lists what is wrong or open with the barcodes: look at those only after answering.
 */
import { falselyCheap, type Risky } from "./risky.ts";

const [drawn, answers, out] = process.argv.slice(2) as [string, string, string], list = (await Bun.file(drawn).json()) as Risky[], show = process.argv.includes("--show");
const titles = (r: Risky) => [...new Set(r.lines.map((l) => l.name))];
for (const r of list) r.label = "right";
for (const w of (await Bun.file(answers).text()).split(/\s+/).filter(Boolean)) {
  const m = /^(\d+)(?:(\?)|=([\d,]+))$/.exec(w), r = m && list[Number(m[1]) - 1]; if (!m || !r) throw new Error(`can't read "${w}"`);
  r.label = m[2] ? "unsure" : "wrong";
  if (m[3]) { const names = m[3].split(",").map((n) => titles(r)[Number(n) - 1]); if (names.some((n) => !n)) throw new Error(`no such title: ${w}`); r.odd = r.lines.flatMap((l, i) => (names.includes(l.name) ? [i] : [])); }
}
await Bun.write(out, `[\n${list.map((r) => JSON.stringify(r)).join(",\n")}\n]\n`);
for (const g of new Set(list.map((r) => r.group))) {
  const l = list.filter((r) => r.group === g), wrong = l.filter((r) => r.label === "wrong"), open = l.filter((r) => r.label === "unsure").length;
  console.log(`${g}: ${l.length} read, ${wrong.length} wrong (${wrong.filter(falselyCheap).length} give a false cheapest shop), ${open} can't be told`);
}
if (show) list.forEach((r, i) => { if (r.label !== "right") console.log(`${i + 1} ${r.label} [${r.method}]\n${r.lines.map((l, k) => `   ${r.odd?.includes(k) ? "x" : " "} ${l.store} R${(l.price / 100).toFixed(0)} ${l.code ?? "-"} ${l.name}`).join("\n")}`); });
