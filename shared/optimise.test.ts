import { describe, expect, test } from "bun:test";
import type { CatalogItem, CatalogOffer } from "./price.ts";
import { lookup, optimise, optionsFor, packsFor, rankBasket } from "./optimise.ts";
import { TAXONOMY } from "./taxonomy.ts";
import type { ListItem } from "./types.ts";

const offer = (store: string, price: number, x: Partial<CatalogOffer> = {}): CatalogOffer => ({ store, price, perKg: false, inStock: true, stale: false, special: false, ...x });
const item = (id: number, type: string, qty: number | null, offers: CatalogOffer[], x: Partial<CatalogItem> = {}): CatalogItem => ({ id, name: `${type} ${id}`, brand: "B", type, attrs: {}, variant: null, qty, unit: qty ? "ml" : null, packs: 1, offers, ...x });
const want = (type: string, qty: number | undefined, count = 1, x = {}): ListItem => ({ key: `${type}${qty}`, count, want: { text: `${type} ${qty ?? ""}`.trim(), type, attrs: {}, qty, unit: qty ? "ml" : undefined, ...x } });
const trip = (stores: string[], tripCost = 0, cards: string[] = []) => ({ stores, cards, tripCost });

describe("whole packs", () => {
  test("sensible pack counts", () => {
    expect(packsFor(2000, 2000, 1)).toBe(1); expect(packsFor(2000, 1000, 1)).toBe(2); expect(packsFor(2000, 12000, 1)).toBe(0); expect(packsFor(2000, 3000, 1)).toBe(0);
    expect(packsFor(2000, 500, 1)).toBe(4); expect(packsFor(2000, 250, 1)).toBe(0); expect(packsFor(12000, 12000, 6)).toBe(1); expect(packsFor(2000, 1900, 1)).toBe(1); expect(packsFor(2000, 1500, 1)).toBe(0); expect(packsFor(0, 5, 1)).toBe(0);
  });
  test("one 2 l against two 1 l against a case of 12 l", () => {
    const l = lookup([item(1, "milk", 2000, [offer("a", 4000)]), item(2, "milk", 1000, [offer("a", 1900)]), item(3, "milk", 12000, [offer("a", 3000)])]);
    expect(optimise([want("milk", 2000)], l, trip(["a"])).best!.picks[0]).toMatchObject({ productId: 2, packs: 2, cost: 3800, got: 2000 });
  });
  test("two 1 l can win on a buy-2 deal", () => {
    const l = lookup([item(1, "milk", 2000, [offer("a", 3500)]), item(2, "milk", 1000, [offer("a", 1900, { deal: { n: 2, total: 3000 } })])]);
    expect(optimise([want("milk", 2000)], l, trip(["a"])).best!.picks[0]).toMatchObject({ packs: 2, cost: 3000, needs: { card: null, buy: 2 } });
  });
  test("no size asked: the usual size, not the smallest pack", () => {
    const l = lookup([item(1, "milk", 250, [offer("a", 900)]), item(2, "milk", 2000, [offer("a", 3600), offer("b", 3700)]), item(3, "milk", 2000, [offer("a", 3500)])]);
    const r = optimise([want("milk", undefined)], l, trip(["a", "b"]));
    expect(r.best!.picks[0]!.productId).toBe(3); expect(Object.values(r.assumed)).toEqual(["2 l"]);
  });
  test("loose goods are costed by weight", () => {
    const l = lookup([item(1, "onion", 1000, [offer("a", 2000, { perKg: true })], { unit: "g" }), item(2, "onion", 2000, [offer("a", 4500)], { unit: "g" })]);
    expect(optimise([want("onion", 2000, 1, { unit: "g" })], l, trip(["a"])).best!.picks[0]).toMatchObject({ productId: 1, packs: 0, grams: 2000, cost: 4000 });
  });
});

describe("missing things are named, never hidden", () => {
  const l = lookup([item(1, "milk", 2000, [offer("a", 4000), offer("b", 3000)]), item(2, "bread", 700, [offer("a", 2000)]), item(3, "tea", 100, [offer("z", 5)]), item(4, "bread", 1000, [offer("b", 1500)])]);
  const r = optimise([want("milk", 2000), want("bread", 700), want("tea", 100)], l, trip(["a", "b"], 500));
  test("a store without everything is not the cheapest just for that", () => expect(r.singles.map((p) => [p.stores[0], p.total, p.ranked])).toEqual([["b", 3000, 5000], ["a", 6000, 6000]]));
  test("named, with a stand-in that is not in the total", () => { expect(r.best!.missing).toMatchObject([{ text: "bread 700", standIn: { productId: 4, cost: 1500 } }]); expect(r.nowhere.map((m) => m.text)).toEqual(["tea 100"]); });
  test("the split says what it adds", () => expect(r.two).toMatchObject({ total: 5000, adds: ["bread 700"], saving: 0, net: -500, worthIt: false }));
});

describe("a plain word on a list means the everyday thing, as in the search", () => {
  const bread = (id: number, name: string, offers: CatalogOffer[], qty = 700, x: Partial<CatalogItem> = {}) => item(id, "bread", qty, offers, { name, attrs: { grain: "brown" }, unit: "g", ...x });
  const loaves = "ABCDEFGH".split("").map((l, i) => bread(i + 1, `${l} Brown Bread 700g`, [offer("a", 1700 + i)])), maize = (stores: string[]) => bread(20, "Brown Maize Bread Loaf 600g", stores.map((s) => offer(s, 900)), 600);
  const line: ListItem = { key: "k", count: 1, want: { text: "brown bread", type: "bread", attrs: { grain: "brown" } } }, types = TAXONOMY;
  const at = (l: CatalogItem[], x: ListItem = line) => optionsFor(x, lookup(l, types), trip(["a", "b"]));
  test("the maize loaf loses from a normal one, however cheap", () => expect(at([...loaves, maize(["a"])]).at.get("a")).toMatchObject({ productId: 1, cost: 1700 }));
  test("a store with only the special kind still sells something, and it is marked", () => {
    const o = at([...loaves, maize(["b"])]); expect(o.at.get("b")).toMatchObject({ productId: 20, apart: true }); expect(o.at.get("a")!.apart).toBeUndefined();
    const r = optimise([line], lookup([...loaves, maize(["b"])], types), trip(["a", "b"])); expect(r.best!.stores).toEqual(["a"]); // R9 for another thing does not make a store the cheapest
  });
  test("also when that is the only store the shopper uses", () => expect(optionsFor(line, lookup([...loaves, maize(["b"])], types), trip(["b"])).at.get("b")).toMatchObject({ productId: 20, apart: true, cost: 900 }));
  test("asked for by name it is no special kind", () => expect(at([...loaves, maize(["a"])], { ...line, want: { ...line.want!, text: "brown maize bread", words: ["maize"] } }).at.get("a")).toMatchObject({ productId: 20, cost: 900 }));
  test("a pack of six is six in the pack, not six millilitres", () => {
    const milk = (id: number, packs: number, price: number) => item(id, "milk-uht", 1000 * packs, [offer("a", price)], { name: `M${id} Long Life Milk ${packs} x 1L`, packs });
    expect(at([milk(1, 1, 1700), milk(2, 6, 9900), milk(3, 6, 9800)], { key: "k", count: 1, want: { text: "Long-life milk 6", type: "milk-uht", attrs: {}, qty: 6, unit: "each" } }).at.get("a")).toMatchObject({ productId: 3, packs: 1, cost: 9800 });
  });
  test("one title with a size does not speak for many without", () => {
    const wrap = (id: number, qty: number | null) => item(id, "cling-wrap", qty, [offer(id % 2 ? "a" : "b", 2000 + id)], { name: `W${id} Cling Wrap`, unit: qty ? "each" : null });
    const o = at([...[1, 2, 3, 4, 5].map((n) => wrap(n, null)), wrap(6, 100)], { key: "k", count: 1, want: { text: "Cling wrap", type: "cling-wrap", attrs: {} } }); expect([o.at.has("a"), o.at.has("b"), o.assumed]).toEqual([true, true, "any size"]);
  });
  test("the name of the kind in the text of a line asks for nothing", () => {
    const razor = (id: number, name: string, price: number) => item(id, "shaving", 5, [offer("a", price)], { name, unit: "each" }), l = [razor(1, "Lion Super Stainless Blades 5ea", 900), razor(2, "Clicks Disposable Razors 5 Pack", 1700)];
    expect(at(l, { key: "k", count: 1, want: { text: TAXONOMY.find((t) => t.slug === "shaving")!.name, type: "shaving", attrs: {} } }).at.get("a")).toMatchObject({ productId: 2 });
  });
  test("nothing in the right size: the nearest pack, as a stand-in", () => { const o = at([...loaves, bread(30, "Z Brown Bread 2kg", [offer("b", 5000)], 2000)]); expect(o.at.has("b")).toBe(false); expect(o.standIns.get("b")).toMatchObject({ productId: 30, cost: 5000 }); });
  test("fresh milk first; long-life where there is no fresh", () => {
    const milk = (id: number, name: string, type: string, stores: string[], price: number) => item(id, type, 1000, stores.map((s) => offer(s, price)), { name, attrs: { fat: "full-cream" } });
    const l = [..."ABCDEFGH".split("").map((x, i) => milk(i + 1, `${x} Full Cream Milk 1L`, "milk-fresh", ["a"], 1900)), milk(20, "Z Long Life Full Cream Milk 1L", "milk-uht", ["a", "b"], 1500)];
    const o = at(l, { key: "k", count: 1, want: { text: "full cream milk", type: "milk-fresh", attrs: { fat: "full-cream" } } }); expect(o.at.get("a")).toMatchObject({ productId: 1 }); expect(o.at.get("b")).toMatchObject({ productId: 20, apart: true });
  });
});

test("a store that has it, only without a price we can use, is named", () => {
  const l = lookup([item(1, "milk", 2000, [offer("a", 4000, { stale: true }), offer("b", 5000), offer("c", 4000, { stale: true, inStock: false })])]), line = want("milk", 2000);
  expect(optimise([line], l, trip(["a"])).nowhere).toMatchObject([{ text: "milk 2000", unseen: ["a"] }]);
  const two = optimise([line], l, trip(["a", "b", "c"])); expect(two.nowhere).toEqual([]); expect(two.best!.stores).toEqual(["b"]);
  expect(optimise([line, want("bread", 700)], lookup([...l.byId.values(), item(2, "bread", 700, [offer("a", 1500)])]), trip(["a", "b"])).singles.find((p) => p.stores[0] === "a")!.missing).toMatchObject([{ unseen: ["a"] }]);
  expect(optimise([line], l, trip(["c"])).nowhere[0]!.unseen).toBeUndefined(); // out of stock is not an unknown price
  expect(optimise([{ key: "p", productId: 1, count: 1 }], l, trip(["a"])).nowhere).toMatchObject([{ unseen: ["a"] }]);
  expect(optimise([want("milk", 500)], l, trip(["a"])).nowhere[0]!.unseen).toBeUndefined(); // another size
});

test("less than a rand apart: the store that has more of the list goes first", () => {
  const l = (bread: number) => lookup([item(1, "milk", 2000, [offer("a", 2000), offer("b", 2000)]), item(2, "bread", 700, [offer("b", bread), offer("c", 1500)])]);
  // At "a" the bread counts for 15.00, the highest price elsewhere.
  const best = (bread: number) => optimise([want("milk", 2000), want("bread", 700)], l(bread), trip(["a", "b", "c"])).singles.slice(0, 2).map((p) => [p.stores[0], p.ranked, p.missing.length]);
  expect(best(1500)).toEqual([["b", 3500, 0], ["a", 3500, 1]]);
  const dear = (more: number) => optimise([want("milk", 2000), want("bread", 700)], lookup([item(1, "milk", 2000, [offer("a", 2000), offer("b", 2000 + more)]), item(2, "bread", 700, [offer("b", 1500)])]), trip(["a", "b"]));
  expect(dear(99).best!.stores).toEqual(["b"]); expect(dear(99).singles.map((p) => p.stores[0])).toEqual(["b", "a"]);
  expect(dear(100).best!.stores).toEqual(["a"]);
});

test("the second stop is only worth it when it beats the trip cost", () => {
  const l = lookup([item(1, "milk", 2000, [offer("a", 4000), offer("b", 3000)]), item(2, "bread", 700, [offer("a", 2000), offer("b", 3500)])]);
  const list = [want("milk", 2000), want("bread", 700)];
  expect(optimise(list, l, trip(["a", "b"], 500)).two).toMatchObject({ total: 5000, saving: 1000, net: 500, worthIt: true });
  expect(optimise(list, l, trip(["a", "b"], 1000)).two).toMatchObject({ net: 0, worthIt: false });
});
test("no split when one store has the best of everything", () => {
  const l = lookup([item(1, "milk", 2000, [offer("a", 3000), offer("b", 4000)])]);
  expect(optimise([want("milk", 2000)], l, trip(["a", "b"]))).toMatchObject({ two: null, three: null });
});
test("exact products: other brands are offered as stand-ins only", () => {
  const l = lookup([item(1, "milk", 2000, [offer("a", 4000)], { brand: "Clover" }), item(2, "milk", 2000, [offer("a", 3000), offer("b", 2500)], { brand: "House" })]);
  const r = optimise([{ key: "k", productId: 1, count: 2 }], l, trip(["a", "b"]));
  expect(r.best).toMatchObject({ stores: ["a"], total: 8000 }); expect(r.singles).toHaveLength(1);
  expect(optimise([{ key: "k", productId: 1, count: 2 }], l, trip(["b"])).nowhere[0]).toMatchObject({ standIn: { productId: 2, packs: 2, cost: 5000 } });
  expect(optimise([{ key: "k", productId: 99, count: 1 }], l, trip(["a"])).nowhere).toHaveLength(1);
});
test("brand lock, attributes, out of stock, stale, ticked items, empty list", () => {
  const l = lookup([item(1, "milk", 2000, [offer("a", 4000)], { brand: "Clover", attrs: { fat: "low" } }), item(2, "milk", 2000, [offer("a", 1000)], { attrs: {} }), item(3, "milk", 2000, [offer("a", 900, { inStock: false }), offer("b", 800, { stale: true })], { attrs: { fat: "low" } })]);
  expect(optimise([want("milk", 2000, 1, { attrs: { fat: "low" } })], l, trip(["a", "b"])).best!.picks[0]!.productId).toBe(1);
  expect(optimise([want("milk", 2000, 1, { brand: "clover" })], l, trip(["a"])).best!.picks[0]!.productId).toBe(1);
  expect(optimise([{ ...want("milk", 2000), done: true }], l, trip(["a"])).best).toBeNull(); expect(optimise([], l, trip([])).singles).toEqual([]);
});

test("a product that doesn't say is a stand-in, never the answer", () => {
  const l = lookup([item(1, "rice", 2000, [offer("a", 3000)], { attrs: {} }), item(2, "rice", 2000, [offer("a", 1000)], { attrs: { rice: "brown" } })]);
  const r = optimise([want("rice", 2000, 1, { attrs: { rice: "white" } })], l, trip(["a"]));
  expect(r.best).toBeNull(); expect(r.nowhere[0]!.standIn).toMatchObject({ productId: 1 });
});

// ---------------------------------------------------------------- against brute force
let seed = 3; const r = () => (seed = (seed * 48271) % 2147483647) / 2147483647, int = (a: number, b: number) => a + Math.floor(r() * (b - a + 1));
const S = ["a", "b", "c", "d"], CARDS = ["x"];
function world() {
  const types = ["t0", "t1", "t2"], cat: CatalogItem[] = [];
  for (let id = 1; id <= int(3, 9); id++) {
    const offers = S.filter(() => r() < 0.55).map((s) => offer(s, int(5, 60) * 100, { inStock: r() > 0.1, stale: r() < 0.05, ...(r() < 0.3 ? { deal: { n: int(2, 3), total: int(8, 90) * 100, card: r() < 0.5 ? "x" : null } } : {}), ...(r() < 0.3 ? { cardPrice: int(4, 50) * 100, card: "x" } : {}) }));
    cat.push(item(id, types[int(0, 2)]!, [500, 1000, 1500, 2000, 6000][int(0, 4)]!, offers));
  }
  const list: ListItem[] = types.slice(0, int(1, 3)).map((t, i) => (r() < 0.3 ? { key: `k${i}`, productId: int(1, cat.length), count: int(1, 3) } : { ...want(t, [1000, 2000][int(0, 1)], int(1, 3)), key: `k${i}` }));
  return { cat, list, cards: r() < 0.5 ? CARDS : [], tripCost: int(0, 15) * 100 };
}
/** Pays for `n` packs the slow way: try every number of deals. */
function pay(o: CatalogOffer, n: number, cards: string[]): number {
  const one = Math.min(o.price, o.cardPrice && cards.includes(o.card!) ? o.cardPrice : 1e9);
  let best = one * n;
  if (o.deal && (!o.deal.card || cards.includes(o.deal.card))) for (let k = 1; k * o.deal.n <= n; k++) best = Math.min(best, k * o.deal.total + (n - k * o.deal.n) * one);
  return best;
}
/** Every way to buy the list in `stores`: tries all store choices for all lines together. */
function brute(w: ReturnType<typeof world>, stores: string[], worst: number[]): number {
  const lines = w.list.map((li) => {
    const ways: { store: string; cost: number }[] = [];
    for (const c of w.cat) for (const o of c.offers) {
      if (!o.inStock || o.stale) continue;
      if (li.productId != null) { if (c.id === li.productId) ways.push({ store: o.store, cost: pay(o, li.count, w.cards) }); continue; }
      const need = li.want!.qty! * li.count;
      if (c.type !== li.want!.type) continue;
      for (let k = 1; k <= 4 * li.count; k++) { const got = k * c.qty!; if (got >= need * 0.95 && got <= need * 1.25) { ways.push({ store: o.store, cost: pay(o, k, w.cards) }); break; } }
    }
    return ways;
  });
  let best = Infinity;
  const go = (i: number, sum: number) => {
    if (i === lines.length) { best = Math.min(best, sum); return; }
    const here = lines[i]!.filter((x) => stores.includes(x.store));
    if (!here.length) { go(i + 1, sum + worst[i]!); return; }
    for (const x of here) go(i + 1, sum + x.cost);
  };
  go(0, 0);
  return best;
}
test("same answer as brute force on 3 000 random small lists", () => {
  let twos = 0, threes = 0;
  for (let n = 0; n < 3000; n++) {
    const w = world(), a = optimise(w.list, lookup(w.cat), { stores: S, cards: w.cards, tripCost: w.tripCost });
    const low = (s: string) => w.list.map((li) => { const v = brute({ ...w, list: [li] }, [s], [-1]); return v === -1 ? null : v; });
    const per = S.map(low), worst = w.list.map((_, i) => Math.max(0, ...per.map((p) => p[i] ?? 0)));
    const ones = S.map((s) => brute(w, [s], worst)).filter((_, i) => per[i]!.some((x) => x != null));
    expect(a.singles.length).toBe(ones.length);
    if (!ones.length) { expect(a.best).toBeNull(); continue; }
    expect(a.best!.ranked).toBe(Math.min(...ones));
    const sets = (k: number) => { const out: string[][] = []; const v = (s: string[], f: number) => { if (s.length === k) out.push(s); else for (let i = f; i < 4; i++) v([...s, S[i]!], i + 1); }; v([], 0); return out; };
    for (const [k, got] of [[2, a.two], [3, a.three]] as const) {
      const b = Math.min(...sets(k).map((s) => brute(w, s, worst)));
      if (got) { expect(got.ranked).toBe(b); expect(new Set(got.picks.map((p) => p.store)).size).toBe(k); expect(got.worthIt).toBe(Math.min(...ones) - b > w.tripCost * (k - 1)); if (k === 2) twos++; else threes++; }
      else expect(b).toBe(Math.min(...ones, ...(k === 3 ? sets(2).map((s) => brute(w, s, worst)) : []))); // no gain from the extra stop
    }
    for (const p of [a.best, a.two, a.three]) if (p) { expect(p.total).toBe(p.picks.reduce((x, y) => x + y.cost, 0)); expect(p.picks.length + p.missing.length + a.nowhere.length).toBe(w.list.length); }
  }
  expect(twos).toBeGreaterThan(300); expect(threes).toBeGreaterThan(50);
});
test("60 lines, 8 stores, 24 000 products: quick", () => {
  const stores = ["a", "b", "c", "d", "e", "f", "g", "h"];
  const cat = Array.from({ length: 24000 }, (_, i) => item(i + 1, `t${i % 300}`, [500, 1000, 2000][i % 3]!, stores.filter(() => r() < 0.5).map((s) => offer(s, int(10, 90) * 100))));
  const l = lookup(cat), list = Array.from({ length: 60 }, (_, i) => ({ ...want(`t${i}`, 2000, 1 + (i % 3)), key: `k${i}` }));
  const t0 = performance.now(), a = optimise(list, l, trip(stores, 2000)), ms = performance.now() - t0;
  expect(a.best!.picks.length).toBe(60); expect(ms).toBeLessThan(150);
});

test("basket ranking compares only what every ranked store has, and leaves out stores with big gaps", () => {
  const staples = ["a", "b", "c", "d", "e"].map((k) => ({ key: k, name: k.toUpperCase(), type: k, attrs: {}, qty: 1, unit: "g" as const }));
  const s = (items: (number | null)[]) => ({ items, total: items.reduce<number>((x, y) => x + (y ?? 0), 0), missing: items.filter((x) => x == null).length });
  const k = rankBasket({ v: 1, staples, days: [{ day: "2026-12-23", stores: { x: s([1, 2, 3, 4, 5]), y: s([2, 2, 2, 2, null]), z: s([1, 1, null, null, 1]) } }] })!;
  expect(k.compared).toEqual(["A", "B", "C", "D"]);
  expect(k.stores).toEqual([{ store: "y", ranked: true, total: 8, missing: ["E"] }, { store: "x", ranked: true, total: 10, missing: [] }, { store: "z", ranked: false, total: null, missing: ["C", "D"] }]);
});

test("no size asked: so many packs of about the usual size, and three avocados are three", () => {
  const l = lookup([item(1, "bread", 700, [offer("a", 1600), offer("b", 1700)], { unit: "g" }), item(2, "bread", 600, [offer("a", 1000)], { unit: "g" }), item(3, "bread", 200, [offer("a", 300)], { unit: "g" }), item(4, "bread", 700, [offer("c", 1500)], { unit: "g" })]);
  expect(optimise([want("bread", undefined, 4)], l, trip(["a"])).best!.picks[0]).toMatchObject({ productId: 2, packs: 4, cost: 4000 });
  const v = lookup([item(1, "avocado", 1, [offer("a", 1000)], { unit: "each" }), item(2, "avocado", 2, [offer("a", 2500), offer("b", 2500)], { unit: "each" }), item(3, "avocado", 6, [offer("a", 9900)], { unit: "each" })], [{ slug: "avocado", aisle: "Fruit & vegetables", keyAttrs: [] } as any]);
  expect(optimise([want("avocado", undefined, 3)], v, trip(["a"])).best!.picks[0]).toMatchObject({ productId: 1, packs: 3, cost: 3000 });
});
test("words the title must have; a kind without sizes still gets a price", () => {
  const l = lookup([item(1, "cereal", 900, [offer("a", 5000)], { name: "Corn Flakes" }), item(2, "cereal", 900, [offer("a", 6500)], { name: "Bokomo Weet-Bix 900g" }), item(3, "foil", null, [offer("a", 2799)]), item(4, "foil", null, [offer("a", 4499)])]);
  expect(optimise([want("cereal", 900, 1, { words: ["weetbix"] })], l, trip(["a"])).best!.picks[0]!.productId).toBe(2);
  const f = optimise([want("foil", undefined)], l, trip(["a"])); expect(f.best!.picks[0]!.productId).toBe(3); expect(Object.values(f.assumed)).toEqual(["any size"]);
});
