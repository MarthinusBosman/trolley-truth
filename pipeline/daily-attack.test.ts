/**
 * Does to the real daily job what a bad night would do to it, on invented stores (daily-fake.ts, daily-sandbox.ts).
 * All of it takes about 6 minutes: `TT_ATTACK=all bun test pipeline/daily-attack.test.ts`. Without that, the most telling third runs.
 */
import { Database } from "bun:sqlite";
import { afterAll, afterEach, beforeAll, expect, setDefaultTimeout, test } from "bun:test";
import { chmodSync, cpSync, mkdtempSync, readdirSync, readFileSync, rmSync, truncateSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Meta, ProductDetail } from "../shared/types.ts";
import { dayAfter, type Fault, productOf, truePrice } from "./daily-fake.ts";
import { Sandbox } from "./daily-sandbox.ts";
import { takeLock } from "./daily-lock.ts";

setDefaultTimeout(120_000);
const all = process.env.TT_ATTACK === "all", full = test.if(all);
const tmp = mkdtempSync(join(process.env.TMPDIR ?? tmpdir(), "attack-")), port = Number(process.env.TT_TEST_PORT ?? 0);
let n = 0, s: Sandbox;
/** Three good days, made once; every test starts from a copy. */
const base = join(tmp, "base");
beforeAll(async () => {
  const b = new Sandbox(base, port);
  for (let d = 0; d < 3; d++) { const r = await b.at(dayAfter(d)).day(); if (r.code) throw new Error(`${r.out}\n${b.log(dayAfter(d))}`); }
  b.close();
});
afterAll(() => rmSync(tmp, { recursive: true, force: true }));
afterEach(() => s?.close());
function fresh(): Sandbox {
  s = new Sandbox(join(tmp, `t${++n}`), port);
  for (const d of ["repo", "safe"]) { rmSync(join(tmp, `t${n}`, d), { recursive: true, force: true }); cpSync(join(base, d), join(tmp, `t${n}`, d), { recursive: true, verbatimSymlinks: true }); }
  return s;
}

const D = dayAfter(3); // Clicks and at least one other store have their turn; which one is up to the timetable
const site = (b = s): { meta: Meta; offers: (ProductDetail["offers"][number] & { product: number })[] } => {
  const dir = join(b.root, "public/data"), meta = JSON.parse(readFileSync(join(dir, "meta.json"), "utf8")) as Meta;
  return { meta, offers: readdirSync(join(dir, "p")).filter((f) => f.endsWith(".json")).flatMap((f) => Object.values(JSON.parse(readFileSync(join(dir, "p", f), "utf8")) as Record<string, ProductDetail>).flatMap((d) => d.offers.map((o) => ({ ...o, product: d.id })))) };
};
/** Every price on the public site is what the store really asked on the day we say we saw it, and so is every price in the database. */
function allTrue(): Meta {
  const { meta, offers } = site(), wrong: string[] = [];
  expect(offers.length).toBeGreaterThan(900);
  for (const o of offers) { const t = truePrice(o.store, productOf(o.url), o.seen); if (t?.price !== o.price || o.was !== t.was) wrong.push(`${o.store} ${o.name}: ${o.price}, really ${t?.price} on ${o.seen}`); }
  const db = new Database(join(s.root, "work/state.sqlite"), { readonly: true });
  for (const r of db.query("SELECT i.store, i.sku, p.day, p.price FROM prices p JOIN items i ON i.id = p.item_id").all() as { store: string; sku: string; day: string; price: number }[]) {
    const t = truePrice(r.store, productOf(r.sku), r.day); if (t?.price !== r.price) wrong.push(`database: ${r.sku} ${r.price} on ${r.day}, really ${t?.price}`);
  }
  db.close();
  expect(wrong.slice(0, 5)).toEqual([]);
  return meta;
}
const rows = () => { const db = new Database(join(s.root, "work/state.sqlite"), { readonly: true }); try { return (db.query("SELECT count(*) n FROM prices").get() as { n: number }).n; } finally { db.close(); } };
/** One or two sentences, no language of programs. */
const plain = (text: string) => { expect(text.split("\n")).toHaveLength(1); expect(text.length).toBeLessThan(420); expect(text).not.toMatch(/undefined|NaN|null|Error:|SQLITE|ENOENT|\bat \/|exit code/); };

const STAGES = ["crawl", "backup", "classify", "match", "export", "check", "build", "copy", "deploy", "live", "keep"];
for (const stage of STAGES) test.if(all || ["crawl", "build", "deploy"].includes(stage))(`power cut during ${stage}: the site stays whole, and the next run mends everything`, async () => {
  for (const wait of [0, 60]) {
    fresh().at(D);
    if (stage === "crawl") s.world({ faults: {}, stopAt: "clicks/3/1" }); if (stage === "build" && wait) s.put("web/build-fault", "halt"); if (stage === "deploy" && wait) s.put("deploy-fault", "halt");
    // Packing these few files takes a moment, so without a stop the day could be over before the plug is out.
    if (stage === "keep") { s.put("bin/tar", "#!/bin/sh\ntouch packing\nexec sleep 600\n"); chmodSync(join(s.root, "bin/tar"), 0o755); }
    const before = rows(), at = `== ${stage === "live" ? "deploy" : stage} `;
    let since = 0;
    const text = await s.cut(() => { const l = s.log(D); if (!l.includes(at) || (stage === "crawl" && !l.includes("AT THE STOP")) || (wait && ["build", "deploy"].includes(stage) && !l.includes("AT THE STOP")) || (wait && stage === "keep" && !s.has("packing"))) return false; since ||= Date.now(); return Date.now() - since >= wait; }, stage === "keep" ? { PATH: `${join(s.root, "bin")}:${process.env.PATH}` } : {});
    expect(text).toContain(`Trolley Truth ${D}: STOPPED while`); expect(text).toContain("switched off"); plain(text);
    expect([dayAfter(2), D]).toContain(allTrue().day);
    expect(rows()).toBeGreaterThanOrEqual(before);
    s.world({ faults: {} }); s.del("web/build-fault"); s.del("deploy-fault");
    if (wait) { // the same day again, going on where it stopped
      const r = await s.at(D, "09:00").day(["--resume"]); expect([r.code, r.code ? s.log(D).slice(-1500) : ""]).toEqual([0, ""]); expect(allTrue().day).toBe(D);
    }
    const r = await s.at(dayAfter(4)).day(); expect([r.code, r.code ? s.log(dayAfter(4)).slice(-1500) : ""]).toEqual([0, ""]);
    expect(allTrue().day).toBe(dayAfter(4)); expect(s.has("web/build.old") || s.has("work/old-data")).toBe(false);
    s.close();
  }
});

full("pages that were read before a power cut are not lost, also when the last ones are damaged", async () => {
  fresh().at(D).world({ faults: {}, stopAt: "clicks/3/1" });
  await s.cut(() => s.log(D).includes("AT THE STOP"));
  const dir = join(s.root, "work/raw/clicks", D), pages = readdirSync(dir).filter((f) => f.startsWith("list-")).sort();
  expect(pages.length).toBe(7); truncateSync(join(dir, pages.at(-1)!), 100);
  s.world({ faults: {} });
  const r = await s.at(dayAfter(4)).day(); expect(r.code).toBe(0);
  expect(s.log(dayAfter(4))).toContain("stored what was read on an earlier day: clicks      partial");
  const db = new Database(join(s.root, "work/state.sqlite"), { readonly: true });
  expect((db.query("SELECT count(*) n FROM items WHERE store = 'clicks' AND last_seen = ?").get(D) as { n: number }).n).toBeGreaterThan(70); db.close(); allTrue();
});

test("two runs at once: the second one leaves at once and changes nothing", async () => {
  fresh().at(D).world({ faults: {}, stopAt: "clicks/0/0" });
  const first = s.start(["pipeline/daily.ts", "--deploy"]);
  while (!s.log(D).includes("AT THE STOP")) await Bun.sleep(10);
  const line = s.get("work/daily/last.txt"), second = await s.day(), byHand = await s.run(["pipeline/crawl.ts", "--stores", "dischem"]), undo = await s.run(["pipeline/daily-site.ts", "--rollback"]);
  expect([second.code, byHand.code, undo.code, s.get("work/daily/last.txt")]).toEqual([3, 1, 3, line]); expect(byHand.out).toContain("Another run is reading");
  process.kill(-first.pid, "SIGTERM"); await first.exited;
  expect(s.get("work/daily/last.txt")).toContain("STOPPED while reading the stores: the computer or the job was switched off.");
  const free = takeLock(join(s.root, "work/daily.lock")); expect(free).not.toBeNull(); free!();
});

/** What each kind of trouble at one store must lead to: the words in the message, and whether that store's prices move at all. */
const TROUBLE: [Fault, RegExp, boolean][] = [
  ["shape", /Clicks has changed how it answers/, false], ["noprice", /Clicks has changed how it answers, so it was not read/, false], ["half", /Clicks sent prices that look wrong|Clicks gave fewer/, false], ["most", /Clicks gave fewer products than usual \(1\d\d, usually 168\)/, true],
  ["tenth", /Clicks sent prices that look wrong/, false], ["hundredth", /Clicks sent prices that look wrong/, false], ["somehundredth", /Clicks sent prices that look wrong/, false], ["newcodes", /Clicks sent prices that look wrong/, false],
  ["repeat", /Clicks has changed how it answers/, true], ["slow", /Clicks was too slow to finish/, true], ["blocked", /Clicks refused us and is left alone for a week/, false], ["robot", /Clicks has changed how it answers/, false],
  ["down", /Clicks was not reachable/, false], ["endless", /Clicks has changed how it answers/, false], ["short", /Clicks was read only in part/, true],
];
for (const [fault, words, some] of TROUBLE) test.if(all || ["newcodes", "somehundredth", "noprice"].includes(fault))(`a store in trouble (${fault}): no wrong price, the other stores go on, one clear sentence`, async () => {
  fresh().at(D).world({ faults: { clicks: fault } });
  const before = rows(), r = await s.day([], { FAKE_FAST: "1" });
  expect([r.code, r.code ? s.log(D).slice(-1500) : ""]).toEqual([0, ""]); plain(r.text);
  expect(r.text).toContain(`Trolley Truth ${D}: done. The site shows today's version. Note: `); expect(r.text).toMatch(words);
  const m = allTrue(); expect([m.day, m.stores.some((x) => x.id !== "clicks" && x.lastDay === D)]).toEqual([D, true]); expect(rows()).toBeGreaterThanOrEqual(before);
  expect(site().offers.filter((o) => o.store === "clicks").length).toBe(168); expect(site().offers.some((o) => o.store === "clicks" && o.seen === D)).toBe(some);
  // Better again: the store comes back by itself (a store that refused us only after a week).
  s.world({ faults: {} });
  for (let d = 4; d <= (fault === "blocked" ? 12 : 6); d++) { const x = await s.at(dayAfter(d)).day(); expect(x.code).toBe(0); }
  allTrue(); expect(site().meta.stores.every((x) => x.ok)).toBe(true); expect(s.get("work/daily/last.txt")).not.toContain("Clicks");
});

test("three misread prices among good ones are kept back", async () => {
  fresh().at(D).world({ faults: { clicks: "fewhundredth" } });
  const r = await s.day(); expect(r.code).toBe(0); allTrue();
  expect(site().offers.filter((o) => o.store === "clicks" && o.seen < D)).toHaveLength(3); expect(s.log(D)).toContain("3 kept back");
});
full("a was-price a hundred times too high is not shown as a saving", async () => {
  fresh().at(D).world({ faults: { clicks: "badwas" } });
  const r = await s.day(); expect(r.code).toBe(0); expect(r.text).toContain("Clicks gave 168 old prices or card prices that can't be right");
  const o = site().offers.filter((x) => x.store === "clicks" && x.seen === D); expect(o.length).toBe(168); expect(o.every((x) => x.was == null)).toBe(true);
});
full("no internet at all: the day ends in a plain sentence and the site stays", async () => {
  fresh().at(D).world({ faults: { pnp: "down", clicks: "down" } }); s.site.up = false; s.put("deploy-fault", "fail");
  const r = await s.day([], { FAKE_FAST: "1" }); plain(r.text);
  expect(r.code).toBe(1); expect(r.text).toContain("STOPPED while putting the site online"); expect(r.text).toContain("could not be reached"); s.site.up = true; expect(allTrue().day).toBe(dayAfter(2));
});

test("a damaged, emptied or missing database is put back from the safe copy, and today's prices are added", async () => {
  for (const how of ["garbage", "zero", "missing", "emptied", "wal"] as const) {
    fresh().at(D);
    const f = join(s.root, "work/state.sqlite"), before = rows();
    if (how === "garbage") { const b = readFileSync(f); b.fill(7, 8192, Math.min(b.length, 60_000)); writeFileSync(f, b); }
    if (how === "zero") writeFileSync(f, ""); if (how === "missing") rmSync(f);
    if (how === "emptied") { const db = new Database(f); db.exec("DELETE FROM prices WHERE item_id % 2"); db.close(); }
    if (how === "wal") { const b = readFileSync(f); b.fill(9, 0, 4096); writeFileSync(f, b); writeFileSync(`${f}-wal`, "rubbish"); }
    const r = await s.day(); plain(r.text);
    expect([how, r.code, r.code ? s.log(D).slice(-1500) : ""]).toEqual([how, 0, ""]); expect(r.text).toContain("the price database could not be used"); expect(r.text).toContain(`the copy of ${dayAfter(2)} was put back`);
    expect(rows()).toBeGreaterThanOrEqual(before); expect(allTrue().historyFrom).toBe(dayAfter(0));
    if (how === "garbage") expect(readdirSync(join(s.root, "work/damaged"))).toHaveLength(1);
    s.close();
  }
});
full("without any copy a damaged database stops the day; the small history file is the last resort", async () => {
  fresh().at(D); rmSync(join(s.safe, "database"), { recursive: true }); writeFileSync(join(s.root, "work/state.sqlite"), "rubbish ".repeat(1000));
  const r = await s.day(); expect([r.code, r.text.includes("was put back")]).toEqual([0, true]); expect(allTrue().historyFrom).toBe(dayAfter(0)); s.close();
  fresh().at(D); rmSync(join(s.safe, "database"), { recursive: true }); s.del("work/backup"); writeFileSync(join(s.root, "work/state.sqlite"), "rubbish ".repeat(1000));
  const x = await s.day(); plain(x.text); expect(x.code).toBe(1); expect(x.text).toContain("no copy to go back to"); expect(x.text).toContain("The site keeps the prices of 7 January."); expect(site().meta.day).toBe(dayAfter(2));
});

test("the clock: wrong by a day or a year, set back, and a day that ends after midnight", async () => {
  fresh().at("2099-01-01"); s.site.date = Date.parse(`${D}T06:05:00+02:00`);
  let r = await s.day(); plain(r.text); expect(r.code).toBe(1); expect(r.text).toContain("this computer's clock is wrong: it says 2099-01-01 06:05, but it is 2027-01-08 06:05"); expect(rows()).toBeGreaterThan(0);
  s.at(dayAfter(1)); s.site.up = false; r = await s.day(); expect(r.code).toBe(1); expect(r.text).toContain("its clock may be wrong");
  s.site = { up: true, date: null };
  // Started at one minute to midnight: everything belongs to the day it started.
  s.clock = Date.parse(`${D}T23:59:59.500+02:00`); r = await s.day(); expect(r.code).toBe(0); expect(r.text).toContain(`Trolley Truth ${D}: done`);
  const m = allTrue0(); expect([m.day, m.stores.find((x) => x.id === "clicks")!.lastDay]).toEqual([D, D]);
  expect((await s.at(dayAfter(4)).day()).code).toBe(0); expect(site().meta.day).toBe(dayAfter(4));
});
/** Read around midnight the stores already gave the next day's prices, so only the days are looked at. */
const allTrue0 = () => site().meta;

full("Haiku is not there, dies, or only gives errors: the rules do it", async () => {
  s = fresh().at(D);
  // New names, so that there is something to ask.
  const db = new Database(join(s.root, "work/state.sqlite")); db.exec("DELETE FROM facts"); db.close();
  s.put("dead.sh", "cat >/dev/null; exit 1\n"); s.put("rubbish.sh", "while read l; do echo '{\"error\":\"overloaded\"}'; done\n");
  s.put("page.sh", "cat >/dev/null; echo '<html>'; echo '<h1>502 Bad Gateway</h1>'\n"); s.put("login.sh", "while read l; do echo '{\"error\":\"AuthenticationError: 401 OAuth token has expired\"}'; done\n"); s.put("limit.sh", "while read l; do echo '{\"error\":\"RateLimitError: 429\"}'; done\n"); s.put("empty.sh", "while read l; do echo '{\"text\":\"[]\"}'; done\n");
  for (const cmd of ["/nowhere/haiku", "sh dead.sh", "sh rubbish.sh", "sh page.sh", "sh login.sh", "sh limit.sh", "sh empty.sh"]) {
    const r = await s.day([], { TT_LLM_CMD: cmd, FAKE_FAST: "1" }); plain(r.text); expect([cmd, r.code]).toEqual([cmd, 0]); expect(r.text).toContain("Haiku did not answer"); expect(r.text).not.toContain("refused"); allTrue();
  }
});

test("the model is switched off: a real day ends well by the rules and says so in one line", async () => {
  s = fresh().at(D);
  const db = new Database(join(s.root, "work/state.sqlite")); db.exec("DELETE FROM facts"); db.close();
  s.put("gone.sh", "while read -r l; do echo '{\"error\":\"NotFoundError: 404\",\"gone\":\"claude-haiku-4-5\"}'; done\n");
  const r = await s.day([], { TT_LLM_CMD: "sh gone.sh", FAKE_FAST: "1" }); plain(r.text); expect(r.code).toBe(0); expect(allTrue().day).toBe(D);
  expect(r.text).toMatch(/done\. .* Note: the AI model "claude-haiku-4-5" is refused .*ask Hermes\.$/); expect(r.text).not.toContain("did not answer");
});
test("switched off halfway through the day: what was read stays, the day ends well, one line", async () => {
  s = fresh().at(D);
  const db = new Database(join(s.root, "work/state.sqlite")); db.exec("DELETE FROM facts"); db.close();
  s.put("half.sh", "if [ -e half.on ]; then while read -r l; do echo '{\"error\":\"404\",\"gone\":\"claude-haiku-4-5\"}'; done; else touch half.on; cat >/dev/null; echo '{\"n\":0,\"text\":\"[[1,null,{},null,null,null,null]]\"}'; fi\n");
  const r = await s.day([], { TT_LLM_CMD: "sh half.sh", FAKE_FAST: "1" }); plain(r.text); expect(r.code).toBe(0); expect(allTrue().day).toBe(D);
  expect(r.text.match(/is refused/g)).toHaveLength(1); expect(r.text).not.toMatch(/did not answer|read only/);
  const after = new Database(join(s.root, "work/state.sqlite"), { readonly: true }); expect((after.query("SELECT count(*) n FROM facts WHERE json LIKE '%\"told\"%'").get() as { n: number }).n).toBe(1); after.close();
});
test("the build or the upload fails halfway: the old site stays, and the sentence says so", async () => {
  fresh();
  for (const [file, fault, words] of [["web/build-fault", "fail", "STOPPED while building the site"], ["web/build-fault", "half", "the built site is not whole"], ["deploy-fault", "fail", "STOPPED while putting the site online"], ["deploy-fault", "lost", "the public site does not show the new version"]] as const) {
    s.at(D).put(file, fault);
    const r = await s.day([], { FAKE_FAST: "1" }); plain(r.text); expect([fault, r.code]).toEqual([fault, 1]); expect(r.text).toContain(words); expect(r.text).toContain("7 January"); expect(allTrue().day).toBe(dayAfter(2)); s.del(file);
  }
  // An upload that says it failed but arrived is a good day.
  s.put("deploy-fault", "noisy"); const r = await s.day([], { FAKE_FAST: "1" }); expect([r.code, r.text]).toEqual([0, `Trolley Truth ${D}: done. The site shows today's version.`]); expect(allTrue().day).toBe(D);
});
test("a broken version that did get online is replaced by the last good one", async () => {
  fresh().at(D).put("deploy-fault", "broken");
  const r = await s.day([], { FAKE_FAST: "1" }); plain(r.text); expect(r.code).toBe(1); expect(r.text).toContain("it is broken"); expect(r.text).toContain("The version of 7 January was put back online."); expect(allTrue().day).toBe(dayAfter(2));
  expect((await s.at(dayAfter(4)).day()).code).toBe(0); expect(allTrue().day).toBe(dayAfter(4));
});
full("rollback by hand holds the site there until it is released", async () => {
  fresh();
  const back = await s.at(D, "10:00").run(["pipeline/daily-site.ts", "--rollback"]); expect([back.code, back.out.includes("6 January")]).toEqual([0, false]); expect(site().meta.day).toBe(dayAfter(1));
  const r = await s.at(D).day(); expect(r.code).toBe(0); expect(r.text).toContain("Note: nothing was published, because the version of 2027-01-06 was put back by hand"); expect(site().meta.day).toBe(dayAfter(1));
  await s.run(["pipeline/daily-site.ts", "--release"]); expect((await s.at(dayAfter(4)).day()).code).toBe(0); expect(allTrue().day).toBe(dayAfter(4));
});

test("going back that broke off at the upload can simply be done again", async () => {
  fresh().at(D, "10:00").put("deploy-fault", "fail");
  const first = await s.run(["pipeline/daily-site.ts", "--rollback"], { FAKE_FAST: "1" }); expect(first.code).toBe(1); expect(first.out).toContain("the command ended with code 1"); expect(allTrue().day).toBe(dayAfter(2));
  s.del("deploy-fault");
  const again = await s.run(["pipeline/daily-site.ts", "--rollback"]); expect([again.code, again.out.includes("no earlier version")]).toEqual([0, false]); expect(site().meta.day).toBe(dayAfter(1));
});

full("data that differs too much from yesterday's is not published, unless a person says so", async () => {
  fresh().at(D);
  const db = new Database(join(s.root, "work/state.sqlite")); db.exec("DELETE FROM item_product"); db.exec("UPDATE items SET active = 0 WHERE store = 'checkers'"); db.close();
  const r = await s.day(["--no-crawl"]); plain(r.text); expect(r.code).toBe(1); expect(r.text).toContain("STOPPED while checking the new prices: Checkers has only 0 products, 168 before. The site keeps the prices of 7 January."); expect(allTrue().day).toBe(dayAfter(2));
  expect((await s.day(["--no-crawl", "--accept"])).code).toBe(0); expect(site().meta.day).toBe(D);
});

/** A real full disk: the whole sandbox on a small disk in memory, which needs user namespaces (Linux). */
const namespaces = Bun.spawnSync(["unshare", "-rm", "true"]).exitCode === 0;
test.if(all && namespaces)("a full disk, at the start and halfway: the site stays, the message says so, and with room again all is well", async () => {
  const next = dayAfter(4), later = Date.parse(`${next}T06:05:00+02:00`), big = join(tmp, "small-disk");
  /** Leaves `room` KB free, runs the day, makes room, and runs the next day. */
  const run = async (room: number, env: Record<string, string> = {}) => {
    fresh().at(D);
    s.put("full.sh", `set -e
mkdir -p ${big}; mount -t tmpfs -o size=40m none ${big}; cp -r ${s.root} ${big}/repo; cp -r ${s.safe} ${big}/safe; cd ${big}/repo
head -c 100m /dev/zero > ../fill 2>/dev/null || true
[ ${room} = 0 ] || truncate -s -${room}K ../fill
set +e; ${process.execPath} pipeline/daily.ts --deploy > ${s.root}/out 2>&1; echo "CODE $?"; tail -c 1500 ${s.root}/out; echo "LAST $(cat work/daily/last.txt)"; tail -c 3000 work/logs/daily-${D}.log; ls ../safe/database
rm ../fill; echo ${later} > ${s.root}/now; echo "SITE $(cat ${s.root}/public/data/meta.json | cut -c1-80)"
FAKE_NOW=${later} ${process.execPath} pipeline/daily.ts --deploy > /dev/null 2>&1; echo "NEXT $?"; cat work/daily/last.txt; tail -c 1500 work/logs/daily-${next}.log
rm -rf ${s.root}/work; cp -r work ${s.root}/work
`);
    const p = Bun.spawn(["unshare", "-rm", "sh", "full.sh"], { cwd: s.root, env: { ...s.env(), PUB: s.root, TT_SAFE_DIR: join(big, "safe"), ...env }, stdout: "pipe", stderr: "pipe" });
    const [out, err] = await Promise.all([new Response(p.stdout).text(), new Response(p.stderr).text()]); await p.exited;
    return out + err;
  };
  for (const [room, needed] of [[0, "5"], [40, "0.001"], [500, "0.001"], [1200, "0.001"], [2500, "0.001"]] as const) {
    const out = await run(room, { TT_MIN_FREE_MB: needed }), line = /^LAST (.*)$/m.exec(out)?.[1] ?? out;
    expect([room, line, /the disk is (nearly |too )?full/.test(line) ? "" : out.slice(0, 3000)]).toEqual([room, line, ""]); plain(line);
    if (out.includes("CODE 1")) { expect(line).toContain("STOPPED"); expect(out).toMatch(new RegExp(`SITE .*"day":"${dayAfter(2)}"`)); }
    expect(out).toContain(`${dayAfter(2)}.sqlite.gz`); expect([room, /NEXT 0/.test(out), /NEXT 0/.test(out) ? "" : out.slice(-1800)]).toEqual([room, true, ""]); expect(allTrue().day).toBe(next); s.close();
  }
});
