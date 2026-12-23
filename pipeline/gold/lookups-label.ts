/**
 * Turns answered questions (lookups.ts) into a gold file: bun pipeline/gold/lookups-label.ts QUESTIONS.json ANSWERS.txt OUT.json
 * Answers: "19c 21a 5a? 40ac": question number, the choices that are the same product, "?" when the titles don't tell. A choice
 * that is not named was read and is another product. Questions without a choice are left out.
 */
interface Row { store: string; name: string; price: number }
const [questions, answers, out] = process.argv.slice(2) as [string, string, string];
const list = await Bun.file(questions).json() as { q: Row; shop: string; choices: Row[] }[], label = new Map<string, "same" | "unsure">();
for (const w of (await Bun.file(answers).text()).split(/\s+/).filter(Boolean)) {
  const m = /^(\d+)([a-z]+)(\?)?$/.exec(w); if (!m) throw new Error(`can't read "${w}"`);
  for (const c of m[2]!) { if (!list[Number(m[1]) - 1]?.choices["abcdefghijklmnop".indexOf(c)]) throw new Error(`no choice ${w}`); label.set(`${m[1]}${c}`, m[3] ? "unsure" : "same"); }
}
const side = (r: Row) => ({ store: r.store, name: r.name, price: r.price }), rows: object[] = [];
list.forEach((x, i) => x.choices.forEach((c, k) => rows.push({ n: i + 1, a: side(x.q), b: side(c), label: label.get(`${i + 1}${"abcdefghijklmnop"[k]}`) ?? "different" })));
await Bun.write(out, `[\n${rows.map((r) => JSON.stringify(r)).join(",\n")}\n]\n`);
console.log(`${rows.length} pairs from ${list.length} questions: ${rows.filter((r: any) => r.label === "same").length} the same, ${rows.filter((r: any) => r.label === "unsure").length} unsure`);
export {};
