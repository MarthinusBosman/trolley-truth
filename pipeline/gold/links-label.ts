/** Joins links drawn by links.ts with the answers: bun pipeline/gold/links-label.ts LINKS.json ANSWERS.txt OUT.json. "7" = wrong, "12?" = can't be told, all others were read and are right. */
interface Side { store: string; name: string; price: number }
const [links, answers, out] = process.argv.slice(2) as [string, string, string], list = await Bun.file(links).json() as { a: Side; b: Side; from: number[] }[];
const said = new Map((await Bun.file(answers).text()).split(/\s+/).filter(Boolean).map((w) => { const m = /^(\d+)(\?)?$/.exec(w); if (!m || !list[Number(m[1]) - 1]) throw new Error(`can't read "${w}"`); return [Number(m[1]), m[2] ? "unsure" : "different"] as const; }));
const rows = list.map(({ a, b, from }, i) => ({ a, b, label: said.get(i + 1) ?? "same", from }));
await Bun.write(out, `[\n${rows.map((r) => JSON.stringify(r)).join(",\n")}\n]\n`);
for (const k of new Set(rows.flatMap((r) => r.from))) { const l = rows.filter((r) => r.from.includes(k)), bad = l.filter((r) => r.label === "different").length, open = l.filter((r) => r.label === "unsure").length; console.log(`drawn from ${k === 0 ? "this database" : "the other one"}: ${l.length} links, ${bad} wrong, ${open} can't be told; right ${(100 * (l.length - bad - open) / (l.length - open)).toFixed(1)}% of the ones that can`); }
export {};
