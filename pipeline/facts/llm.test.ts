import { afterEach, beforeEach, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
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
test("an answer never goes to the wrong question: a stray line, an error page, an empty answer", async () => {
  const go = async (body: string, n = 3) => { const got: (string | null)[] = [], u = await makeAsker(program(body), 1, 1)(ask(n), (i, t) => { got[i] = t; }); return [got, u.failed, u.gone]; };
  const say = (...l: string[]) => "cat >/dev/null\n" + l.map((x) => "echo '" + x + "'").join("\n");
  expect(await go(say("Warning: slow", '{"n":0,"text":"a"}', '{"n":1,"text":"b"}', '{"n":2,"text":"c"}'))).toEqual([["a", "b", "c"], 0, undefined]);
  // Without numbers nobody can tell any more: then no answer is better than another one's.
  expect(await go(say('{"text":"a"}', "Warning: slow", '{"text":"b"}', '{"text":"c"}'))).toEqual([["a", null, null], 2, undefined]);
  expect(await go(say("<html>", "<h1>502 Bad Gateway</h1>", "</html>"))).toEqual([[null, null, null], 3, undefined]);
  expect(await go(say("null", "7", "[]"))).toEqual([[null, null, null], 3, undefined]);
  expect(await go(say('{"n":0,"text":""}', '{"n":1,"text":"  "}', '{"n":2,"text":"c"}', '{"n":2,"text":"d"}', '{"n":9,"text":"e"}'))).toEqual([[null, null, "c"], 2, undefined]);
});
test("refused halfway: what was answered is kept and nothing more is asked; a refusal before an answer was a hiccup", async () => {
  const got: (string | null)[] = [], a = makeAsker(program('cat >/dev/null\necho \'{"n":0,"text":"a"}\'\necho \'{"n":1,"error":"404","gone":"m"}\'\necho \'{"n":2,"error":"404","gone":"m"}\''), 3, 1);
  const u = await a(ask(3), (i, t) => { got[i] = t; }); expect([got, u.failed, u.gone, await starts()]).toEqual([["a", null, null], 2, "m", 1]);
  const h = makeAsker(program('cat >/dev/null\necho \'{"n":0,"error":"404","gone":"m"}\'\necho \'{"n":1,"text":"b"}\''), 1, 1), v = await h(ask(2), () => {}); expect([v.failed, v.gone, goneNote(v)]).toEqual([1, undefined, null]);
});
const python = Bun.which("python3");
(python ? test : test.skip)("haiku.py says that the model is gone only when its maker says so", async () => {
  mkdirSync(join(dir, "agent")); writeFileSync(join(dir, "hermes_bootstrap.py"), ""); writeFileSync(join(dir, "agent/__init__.py"), "");
  writeFileSync(join(dir, "agent/auxiliary_client.py"), "class E(Exception):\n    pass\ndef call_llm(messages, **k):\n    code, text = messages[1]['content'].split(' ', 1)\n    e = E(text)\n    e.status_code = int(code)\n    raise e\n");
  const cases: [string, boolean][] = [["404 {'type': 'not_found_error', 'message': 'model: claude-x-1'}", true], ["404 <html>Not Found</html>", false], ["404 {'type': 'not_found_error', 'message': 'Not found'}", false], ["429 rate_limit_error for model claude-x-1", false], ["401 authentication_error: OAuth token has expired", false], ["529 overloaded_error", false], ["400 claude-x-1: prompt is too long", false]];
  const p = Bun.spawnSync([python!, join(import.meta.dir, "../llm/haiku.py")], { env: { ...process.env, HERMES_AGENT_DIR: dir, TT_LLM_MODEL: "claude-x-1" }, stdin: new TextEncoder().encode(cases.map(([user]) => JSON.stringify({ system: "s", user })).join("\n")) });
  const out = p.stdout.toString().trim().split("\n").map((l) => JSON.parse(l) as { n: number; error: string; gone?: string }); expect(out.map((o) => o.n)).toEqual(cases.map((_, i) => i));
  expect(out.map((o) => o.gone ?? null)).toEqual(cases.map(([, yes]) => (yes ? "claude-x-1" : null)));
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
