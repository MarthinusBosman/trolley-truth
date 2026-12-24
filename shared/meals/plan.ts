/**
 * Plans suppers for some days: picks meals that fit the money, use up each other's packs and are not all the same. Pure; runs in the browser.
 * One shop at one store. For every store it fills the days one by one, then keeps swapping single meals while that helps. That is not proof
 * of the very best plan, but the test compares it with trying everything on a small case.
 */
import type { CardId, StoreId } from "../types.ts";
import { needsOf, qtyFor, Till, type Bill } from "./price.ts";
import { passes, type Filter } from "./sort.ts";
import type { MealIngredient, Recipe } from "./types.ts";

export interface Ask {
  people: number; days: number;
  /** Cents for the whole shop; null = as cheap as makes sense. */
  budget: number | null;
  filters: ReadonlySet<Filter>;
  stores: readonly StoreId[]; cards: readonly CardId[]; have: ReadonlySet<string>;
  /** Meals that must stay in the plan. */
  keep?: readonly string[];
  /** Meals the shopper doesn't want now. */
  skip?: ReadonlySet<string>;
  /** Another number gives another good plan. */
  seed?: number;
}
export interface Left {
  key: string; amount: number;
  /** Cents of what you paid that is left over. */
  worth: number;
  /** Won't keep: eat it within `days`. */
  soon: boolean; days: number;
}
export interface Plan {
  store: StoreId;
  /** In the order to cook them: what spoils first comes first. */
  meals: string[];
  bill: Bill;
  /** The same meals at every store, best first. */
  others: Bill[];
  left: Left[];
  /** Ingredients that more than one meal uses, with those meals. */
  shared: { key: string; meals: string[] }[];
  /** Cents over the money given; 0 when it fits. */
  over: number;
  /** Cents of fresh food left over. */
  waste: number;
}

/** What is left of a pack matters when it spoils: this part of its price counts against the plan. */
const spoil = (keeps: number) => (keeps <= 10 ? 1 : keeps <= 30 ? 0.4 : 0.05);
const SOON = 14, STARCH: Record<string, string> = { "maize-meal": "pap", rice: "rice", spaghetti: "pasta", macaroni: "pasta", "noodles-2min": "pasta", samp: "samp", bread: "bread", "bread-unsliced": "bread", rolls: "bread", wraps: "bread", roti: "bread", potato: "potato" };
const starch = (r: Recipe) => { for (const u of r.uses) if (u.key !== "potato" && STARCH[u.key]) return STARCH[u.key]!; return r.uses.some((u) => u.key === "potato") ? "potato" : ""; };
/** 0 to 1, always the same for the same words. */
function dice(s: string): number { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h = Math.imul(h ^ (h >>> 15), 2246822507); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; }

/** Cents a dull week counts as: the same meat or the same starch again and again. */
function dull(rs: readonly Recipe[]): number {
  const n: Record<string, number> = {};
  for (const r of rs) for (const k of [`m:${r.main}`, `s:${starch(r)}`, `k:${r.kind}`]) if (k !== "k:supper") n[k] = (n[k] ?? 0) + 1;
  return Object.values(n).reduce((a, k) => a + 700 * (k * (k - 1)) / 2, 0);
}

class Search {
  readonly need = new Map<string, number>();
  till = 0; waste = 0;
  constructor(readonly t: Till, readonly store: StoreId, readonly ask: Ask) {}
  cost(key: string, need: number): { till: number; waste: number } {
    if (need < 1e-6 || this.t.shop.have.has(key)) return { till: 0, waste: 0 };
    const b = this.t.buy(key, this.store, need);
    if (!b) return { till: 1e7, waste: 0 };
    return { till: b.cost, waste: (b.cost - b.used) * spoil(this.t.by.get(key)!.keeps) };
  }
  /** Changes in money and waste when `out` leaves and `into` comes in. */
  change(out: Recipe | null, into: Recipe | null, commit = false): { till: number; waste: number } {
    const d = new Map<string, number>(), p = this.ask.people;
    if (out) for (const u of out.uses) d.set(u.key, (d.get(u.key) ?? 0) - qtyFor(u, p, out.serves));
    if (into) for (const u of into.uses) d.set(u.key, (d.get(u.key) ?? 0) + qtyFor(u, p, into.serves));
    let till = 0, waste = 0;
    for (const [k, x] of d) {
      const was = this.need.get(k) ?? 0, a = this.cost(k, was), b = this.cost(k, was + x);
      till += b.till - a.till; waste += b.waste - a.waste;
      if (commit) this.need.set(k, was + x);
    }
    if (commit) { this.till += till; this.waste += waste; }
    return { till, waste };
  }
}

export function planWeek(ingredients: readonly MealIngredient[], recipes: readonly Recipe[], ask: Ask): Plan | null {
  const t = new Till(ingredients, { stores: ask.stores, cards: ask.cards, have: ask.have });
  const keep = (ask.keep ?? []).map((id) => recipes.find((r) => r.id === id)).filter((r): r is Recipe => !!r).slice(0, ask.days);
  // "Under R20 a serving" is about the meal by itself, at the shopper's own cheapest store.
  const serving = (r: Recipe) => { const b = t.bills(needsOf(r, ask.people))[0]; return b && !b.missing.length ? b.used / ask.people : null; };
  const pool = recipes.filter((r) => (r.kind === "supper" || r.kind === "soup") && !ask.skip?.has(r.id) && passes(r, ask.filters, t.by, ask.have, ask.filters.has("cheap") ? serving(r) : 0));
  let best: { plan: Plan; score: number } | null = null;
  for (const store of ask.stores) {
    const sells = (r: Recipe) => r.uses.every((u) => (ask.have.has(u.key) ? t.home(u.key, 1) : t.by.get(u.key)?.packs[store]?.length));
    if (!keep.every(sells)) continue;
    const here = pool.filter((r) => sells(r) && !keep.includes(r));
    if (here.length + keep.length < ask.days) continue;
    const tries = [run(t, store, ask, keep, here, false)];
    // The nice plan costs too much: look for the cheapest one there is.
    if (ask.budget != null && tries[0]!.till > ask.budget) tries.push(run(t, store, ask, keep, here, true));
    for (const x of tries) if (!best || x.score < best.score) best = { plan: finish(t, store, ask, x.meals), score: x.score };
  }
  return best?.plan ?? null;
}

function run(t: Till, store: StoreId, ask: Ask, keep: readonly Recipe[], here: readonly Recipe[], cheapest: boolean) {
  const s = new Search(t, store, ask), size = ask.people / 4;
  const taste = (r: Recipe) => 1500 * size * dice(`${r.id}|${ask.seed ?? 0}`);
  /** Money within the budget weighs little: then variety and no waste decide. */
  const value = (till: number, waste: number, rs: readonly Recipe[], plain = cheapest) => (ask.budget == null ? till : till * 0.1 + Math.max(0, till - ask.budget) * 20)
    + (plain ? 0 : waste + dull(rs) * size + rs.reduce((a, r) => a + taste(r), 0)) + (plain && ask.budget != null ? till * 5 : 0);
  const meals: Recipe[] = [];
  for (const r of keep) { s.change(null, r, true); meals.push(r); }
  const pick = (out: number | null) => {
    const old = out == null ? null : meals[out]!, rest = out == null ? meals : meals.filter((_, i) => i !== out);
    let win = old, score = old ? value(s.till, s.waste, meals) : Infinity;
    for (const r of here) {
      if (meals.includes(r)) continue;
      const d = s.change(old, r), v = value(s.till + d.till, s.waste + d.waste, [...rest, r]);
      if (v < score - 0.5) { win = r; score = v; }
    }
    if (win && win !== old) { s.change(old, win, true); if (out == null) meals.push(win); else meals[out] = win; return true; }
    return false;
  };
  while (meals.length < ask.days && pick(null)) { /* fill the days */ }
  for (let round = 0; round < 6; round++) { let moved = false; for (let i = keep.length; i < meals.length; i++) moved = pick(i) || moved; if (!moved) break; }
  // Both kinds of search are compared with the same yardstick.
  return { meals, till: s.till, score: value(s.till, s.waste, meals, false) };
}

function finish(t: Till, at: StoreId, ask: Ask, rs: readonly Recipe[]): Plan {
  const first = (r: Recipe) => Math.min(99, ...r.uses.filter((u) => !ask.have.has(u.key)).map((u) => t.by.get(u.key)!.keeps));
  const meals = [...rs].sort((a, b) => first(a) - first(b) || a.id.localeCompare(b.id));
  const needs = new Map<string, number>();
  for (const r of meals) needsOf(r, ask.people, needs);
  // The meals were picked with one store's packs in mind; another may still sell the same for less.
  const others = t.bills(needs), cheapest = others[0], bill = cheapest && !cheapest.missing.length ? cheapest : t.bill(needs, at), left: Left[] = [];
  for (const b of bill.buys) {
    const amount = b.got - b.need, keeps = t.by.get(b.key)!.keeps;
    if (amount / b.got > 0.1) left.push({ key: b.key, amount, worth: b.cost - b.used, soon: keeps <= SOON, days: keeps });
  }
  left.sort((a, b) => Number(b.soon) - Number(a.soon) || b.worth - a.worth);
  const shared = bill.buys.map((b) => ({ key: b.key, meals: meals.filter((r) => r.uses.some((u) => u.key === b.key)).map((r) => r.id) })).filter((x) => x.meals.length > 1).sort((a, b) => b.meals.length - a.meals.length);
  return { store: bill.store, meals: meals.map((r) => r.id), bill, others, left, shared, over: ask.budget == null ? 0 : Math.max(0, bill.till - ask.budget), waste: left.filter((l) => l.soon).reduce((a, l) => a + l.worth, 0) };
}
