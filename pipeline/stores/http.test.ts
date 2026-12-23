import { expect, test } from "bun:test";
import { BadAnswer, Http, inVisitWindow, StoreRefused, WindowClosed, type FetchFn } from "./http.ts";

/** A clock that only moves when something sleeps. */
function setup(fetchFn: FetchFn, start = "2026-12-23T06:00:00Z") {
  let t = Date.parse(start);
  const waits: number[] = [];
  const http = new Http({ fetchFn, now: () => t, sleep: async (ms) => { waits.push(ms); t += ms; } });
  return { http, waits };
}
const ok = (body = "{}") => new Response(body);

test("waits between requests to one site, not between sites, and says who it is", async () => {
  const agents: string[] = [];
  const { http, waits } = setup(async (_u, i) => { agents.push((i.headers as any)["user-agent"]); return ok(); });
  await Promise.all([http.text("a", "https://a.co.za/", { delayMs: 3000 }), http.text("a", "https://a.co.za/", { delayMs: 3000 }), http.text("b", "https://b.co.za/", { delayMs: 3000 })]);
  expect(waits).toEqual([3000]);
  expect(agents[0]).toContain("TrolleyTruthBot");
});

test("visiting hours apply to the store's own site only", async () => {
  expect([inVisitWindow(new Date("2026-12-23T03:59:00Z")), inVisitWindow(new Date("2026-12-23T04:00:00Z")), inVisitWindow(new Date("2026-12-23T08:45:00Z"))]).toEqual([false, true, false]);
  const { http } = setup(async () => ok(), "2026-12-23T09:00:00Z");
  for (const u of ["https://www.pnp.co.za/x", "https://clicks.co.za/x"]) await expect(http.text("p", u, { delayMs: 0 })).rejects.toBeInstanceOf(WindowClosed);
  expect(await http.text("k", "https://x-dsn.algolia.net/", { delayMs: 0 })).toBe("{}");
  expect(http.requests).toBe(1);
});

test("stops a large answer while it streams", async () => {
  let sent = 0;
  const { http } = setup(async () => new Response(new ReadableStream({ pull(c) { sent++; c.enqueue(new Uint8Array(1000)); } })));
  await expect(http.text("a", "https://a.co.za/", { delayMs: 0, maxBytes: 5000 })).rejects.toBeInstanceOf(BadAnswer);
  expect(sent).toBeLessThan(12);
});

test("redirects: same site only", async () => {
  const to = (loc: string): FetchFn => async (u) => (u.endsWith("/start") ? new Response(null, { status: 302, headers: { location: loc } }) : ok("there"));
  expect(await setup(to("https://www.a.co.za/end")).http.text("a", "https://a.co.za/start", { delayMs: 0 })).toBe("there");
  for (const bad of ["https://b.co.za/", "http://a.co.za/", "https://127.0.0.1/"]) await expect(setup(to(bad)).http.text("a", "https://a.co.za/start", { delayMs: 0 })).rejects.toBeInstanceOf(BadAnswer);
  await expect(setup(to("/start")).http.text("a", "https://a.co.za/start", { delayMs: 0 })).rejects.toThrow("too many times");
});

test("a refusal is told apart from a broken answer", async () => {
  await expect(setup(async () => new Response("", { status: 403 })).http.text("a", "https://a.co.za/", { delayMs: 0 })).rejects.toBeInstanceOf(StoreRefused);
  await expect(setup(async () => new Response("", { status: 500 })).http.text("a", "https://a.co.za/", { delayMs: 0 })).rejects.toBeInstanceOf(BadAnswer);
  await expect(setup(async () => ok("<html>")).http.json("a", "https://a.co.za/", { delayMs: 0 })).rejects.toThrow("unreadable");
});

test("a slow store is asked less often, and an overloaded one is left alone", async () => {
  let t = 0; const waits: number[] = [];
  const http = new Http({ now: () => t, sleep: async (ms) => { waits.push(ms); t += ms; }, fetchFn: async () => { t += 20_000; return new Response("{}"); } });
  for (let i = 0; i < 3; i++) await http.text("a", "https://a.co.za/", { delayMs: 3000 });
  expect(waits).toEqual([40_000, 40_000]); // twice the 20 seconds it needed
  const busy = new Http({ fetchFn: async () => new Response("", { status: 503 }) });
  await expect(busy.text("a", "https://a.co.za/", { delayMs: 0 })).rejects.toBeInstanceOf(StoreRefused);
});
