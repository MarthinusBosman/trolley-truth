import { afterEach, beforeEach, expect, test } from "bun:test";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { classify } from "../classify.ts";
import { openDb } from "../db.ts";
import { goneNote, makeAsker, type Asker, type Prompt } from "./llm.ts";

let dir: string;
beforeEach(() => { dir = mkdtempSync(join(process.env.TMPDIR ?? tmpdir(), "llm-")); });
afterEach(() => rmSync(dir, { recursive: true, force: true }));
/** A program in place of the model. Every start adds a line to `starts`. */
const program = (body: string): string[] => { const f = join(dir, "llm.sh"); writeFileSync(f, `echo x >> ${dir}/starts\n${body}\n`); return ["sh", f]; };
const starts = async () => (await Bun.file(join(dir, "starts")).text()).trim().split("\n").length;
const ask = (n: number): Prompt[] => Array.from({ length: n }, (_, i) => ({ system: "s", user: `u${i}`, max_tokens: 9 }));

test("a model that is gone is asked once, not three times, and never again in that run", async () => {
  const a = makeAsker(program(`while read -r l; do echo '{"error":"NotFoundError: 404","gone":"claude-haiku-4-5"}'; done`), 3, 1), got: (string | null)[] = [];
  const u = await a(ask(3), (i, t) => { got[i] = t; });
  expect([u.failed, u.gone, got, await starts()]).toEqual([3, "claude-haiku-4-5", [null, null, null], 1]);
  const again = await a(ask(2), () => {}); expect([again.failed, again.calls, again.gone, await starts()]).toEqual([2, 0, "claude-haiku-4-5", 1]);
  expect(goneNote(u)).toMatch(/^NOTE the AI model "claude-haiku-4-5" is refused .*read by the rules alone/);
});
test("any other error is tried again, and is no reason to say that the model is gone", async () => {
  const u = await makeAsker(program(`while read -r l; do echo '{"error":"overloaded"}'; done`), 3, 1)(ask(1), () => {});
  expect([u.failed, u.gone, goneNote(u), await starts()]).toEqual([1, undefined, null, 3]);
});
test("the model is named in one place", () => {
  const root = join(import.meta.dir, ".."), files = (readdirSync(root, { recursive: true }) as string[]).filter((f) => /\.(?:ts|py)$/.test(f) && !/\.test\.ts$|node_modules/.test(f));
  expect(files.filter((f) => /claude-[a-z]+-\d/.test(readFileSync(join(root, f), "utf8")))).toEqual(["llm/haiku.py"]);
});
test("another model asks only the names nobody has read: kept answers go by title", async () => {
  const db = openDb(":memory:"), add = (n: number, name: string) => db.query("INSERT INTO items(store, sku, name, url, first_seen, last_seen) VALUES('pnp', ?, ?, 'https://x.co.za', '2026-12-30', '2026-12-30')").run(String(n), name);
  add(1, "Clover Full Cream Fresh Milk 2L"); add(2, "Koo Baked Beans 410g");
  const asked: string[] = [], model = (slug: string): Asker => async (ps, on) => { ps.forEach((p, i) => {
    const l = p.user.split("TITLES:\n")[1]?.split("\n"); if (l) { asked.push(...l); return on(i, JSON.stringify(l.map((_, k) => [k + 1, slug, {}, null, null, null, null]))); }
    on(i, JSON.stringify([...p.user.matchAll(/^(\d+)\. .* => ([\w-]+)/gm)].map((m) => [Number(m[1]), m[2]]))); // the second look: takes the first choice
  }); return { calls: ps.length, failed: 0, in: 0, out: 0 }; };
  await classify(db, { ask: model("milk-fresh"), log: () => {} }); expect(asked.filter((x) => /^\d+\. /.test(x)).length).toBeGreaterThanOrEqual(2);
  const before = db.query("SELECT title_key, json FROM facts ORDER BY 1").all(); asked.length = 0;
  add(3, "Tastic Rice 2kg");
  await classify(db, { ask: model("rice"), log: () => {} });
  expect(asked.map((x) => x.replace(/ \|.*/, ""))).toEqual(["1. Tastic Rice 2kg"]);
  expect(db.query("SELECT title_key, json FROM facts WHERE title_key NOT LIKE 'tastic%' ORDER BY 1").all()).toEqual(before); db.close();
});
