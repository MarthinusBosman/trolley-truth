/**
 * Where to shop: the cheapest single store, two-store and three-store split for a list.
 * Whole packs only. Nothing is left out silently: what a store lacks is named, with a stand-in where there is one.
 */
import type { BasketFile, CardId, ListItem, StoreId, TaxonomyType, Unit } from "./types.ts";
import { priceForCount, type CatalogItem, type CatalogOffer, type Needs } from "./price.ts";
import { nameWords, nearly, saysAll, stepBack } from "./query.ts";
import { sizeText } from "./format.ts";
import { oddOne } from "./odd.ts";
import { inGrams, sameUnit } from "./taxonomy/compare.ts";
import { kindNow } from "./taxonomy/moved.ts";
import { LONG_LIFE } from "./everyday.ts";

/** A pack may be up to 5% short of what was asked (a 1.9 kg bag for 2 kg)... */
const SHORT = 0.95;
/** ...and you may end up with at most 25% more than asked. */
const OVER = 1.25;
/** Without a size on the list, a pack this near to the usual one will do. */
const USUAL = [0.75, 1.4] as const;
/** Two stores less than a rand apart cost the same. */
const SAME = 100;
/** At most this many packs for each one asked: 4 x 500 ml for 2 l, not 8 x 250 ml. */
const MAX_PACKS_PER_ONE = 4;

export interface Buy {
  key: string; store: StoreId; productId: number; name: string;
  /** Packs to buy; 0 for loose goods sold by weight (see `grams`). */
  packs: number; grams: number | null;
  /** Total cents for this line, deals and cards included. */
  cost: number;
  needs: Needs;
  /** How much you get in all, in the product's unit (null when the size is unknown). */
  got: number | null;
  /** A special version (gluten free, maize bread) that nobody asked for: this store has no plain one. Say so. */
  apart?: true;
}
export interface Missing {
  key: string; text: string;
  /** The nearest thing this trip does have: another brand or size. Never counted in the total. */
  standIn: Buy | null;
  /** Stores that do have it, only we have not seen a price that counts: the special is over, or the last visit is too long ago. */
  unseen?: StoreId[];
}
export interface Plan {
  stores: StoreId[]; picks: Buy[]; missing: Missing[];
  /** What you pay at the tills for `picks`. */
  total: number;
  /** For ranking only: total, plus each missing item at its highest price in your other stores. */
  ranked: number;
}
export interface Split extends Plan {
  /** Cheaper than the best single store, on the things that store does have. */
  saving: number;
  /** saving minus the extra trips. */
  net: number;
  /** Things you can buy this way that the best single store does not have. */
  adds: string[];
  /** True when the extra stop pays for itself, counting missing items at their highest price elsewhere. */
  worthIt: boolean;
}
export interface Answer {
  /** Best plan first. */
  singles: Plan[];
  best: Plan | null; two: Split | null; three: Split | null;
  /** Items none of the chosen stores has. */
  nowhere: Missing[];
  /** Lines that name no kind of product: notes, and words too vague to price until the shopper chooses (shared/vague.ts). They count nowhere. */
  notes: string[];
  /** Sizes we had to assume because the list didn't say: key -> "2 l". */
  assumed: Record<string, string>;
}
export interface Trip { stores: readonly StoreId[]; cards: readonly CardId[]; /** Cents for each extra stop. */ tripCost: number }

/** Products by type and by id, so each search only looks at its own kind. Build once, reuse. */
export interface Lookup { byType: Map<string, CatalogItem[]>; byId: Map<number, CatalogItem>; types: Map<string, TaxonomyType> }
export function lookup(catalog: Iterable<CatalogItem>, types: readonly TaxonomyType[] = []): Lookup {
  const byType = new Map<string, CatalogItem[]>(), byId = new Map<number, CatalogItem>();
  for (const c of catalog) {
    byId.set(c.id, c);
    if (c.type) (byType.get(c.type) ?? byType.set(c.type, []).get(c.type)!).push(c);
  }
  return { byType, byId, types: new Map(types.map((t) => [t.slug, t])) };
}

type Want = NonNullable<ListItem["want"]>;
const norm = (s: string | null | undefined) => (s ?? "").trim().toLowerCase();
const current = (o: CatalogOffer) => o.inStock && !o.stale, there = (o: CatalogOffer) => o.inStock;

/** `loose` accepts products that don't say (a "Tastic Rice 2kg" for white rice) and other brands: good enough as a stand-in only. */
function fits(c: CatalogItem, w: Want, loose = false, asked = ""): boolean {
  if (!loose && oddOne(c.type, c.name, asked)) return false;
  return Object.entries(w.attrs).every(([k, v]) => c.attrs[k] === v || (loose && c.attrs[k] == null)) && (!w.words?.length || saysAll(nameWords(c), w.words)) && (!w.variant || norm(c.variant) === norm(w.variant)) && (loose || !w.brand || norm(c.brand) === norm(w.brand));
}

/** How many packs of `size` make up `need`; 0 when that is not a sensible way to buy it. */
export function packsFor(need: number, size: number, count: number, short = SHORT, over = OVER): number {
  if (!(need > 0) || !(size > 0)) return 0;
  const k = Math.max(1, Math.ceil((need * short) / size - 1e-9));
  return k * size <= need * over + 1e-9 && k <= MAX_PACKS_PER_ONE * Math.max(1, count) ? k : 0;
}

function line(key: string, c: CatalogItem, o: CatalogOffer, packs: number, grams: number | null, cards: readonly CardId[]): Buy {
  if (o.perKg) {
    const g = grams ?? (c.qty ?? 1000) * packs, one = priceForCount(o, cards, 1);
    return { key, store: o.store, productId: c.id, name: c.name, packs: 0, grams: g, cost: Math.round((one.each * g) / 1000), needs: one.needs, got: g };
  }
  const b = priceForCount(o, cards, packs);
  return { key, store: o.store, productId: c.id, name: c.name, packs, grams: null, cost: Math.round(b.total), needs: b.needs, got: c.qty ? c.qty * packs : null };
}
/** The plain kind first, then what costs least. */
const better = (a: Buy | undefined, b: Buy) => !a || (a.apart !== b.apart ? !b.apart : b.cost < a.cost || (b.cost === a.cost && ((b.got ?? 0) > (a.got ?? 0) || (b.got === a.got && b.productId < a.productId))));
/** The best of several stores for one line: a special version only when none of them has the plain kind. */
export const bestBuy = (l: Iterable<Buy>): Buy | null => { let b: Buy | null = null; for (const p of l) if (!b || (b.apart !== p.apart ? !p.apart : p.cost < b.cost)) b = p; return b; };

interface Options { key: string; text: string; at: Map<StoreId, Buy>; standIns: Map<StoreId, Buy>; assumed?: string; /** See `Missing.unseen`. */ unseen?: StoreId[] }

/** The cheapest sensible way to buy one list line at every store. */
export function optionsFor(item: ListItem, l: Lookup, trip: Trip): Options {
  const o = waysFor(item, l, trip, current);
  // The same question again, now also with the prices that no longer count: what a store has only then, it does sell.
  const lack = trip.stores.filter((s) => !o.at.has(s)); if (!lack.length) return o;
  const c = item.productId != null ? l.byId.get(item.productId) : undefined, shelf = c ? [c] : l.byType.get(item.want?.type ?? "") ?? [];
  if (!shelf.some((p) => p.offers.some((x) => x.stale && x.inStock && lack.includes(x.store)))) return o;
  const was = waysFor(item, l, { ...trip, stores: lack }, there), unseen = lack.filter((s) => was.at.has(s));
  return unseen.length ? { ...o, unseen } : o;
}
function waysFor(item: ListItem, l: Lookup, trip: Trip, usable: (o: CatalogOffer) => boolean): Options {
  const at = new Map<StoreId, Buy>(), standIns = new Map<StoreId, Buy>(), allowed = new Set(trip.stores), count = Math.max(1, Math.floor(item.count) || 1);
  const each = (c: CatalogItem, f: (o: CatalogOffer) => void) => { for (const o of c.offers) if (allowed.has(o.store) && usable(o)) f(o); };
  /** What steps back behind the everyday thing, as in the search (shared/everyday.ts). Seen over all stores: a shopper at one store hears it too when that one has only the special kind. */
  let back: ReadonlyMap<CatalogItem, unknown> = new Map();
  const everyday = (fit: readonly CatalogItem[], shelf: readonly CatalogItem[], text: string, attrs: Record<string, string>) => { back = stepBack(fit.filter((c) => c.offers.some(usable)), shelf, l.types, { text, attrs, sized: true }); };
  const put = (m: Map<StoreId, Buy>, c: CatalogItem, p: Buy) => { if (back.has(c)) p.apart = true; if (better(m.get(p.store), p)) m.set(p.store, p); };

  if (item.productId != null) {
    const c = l.byId.get(item.productId);
    if (!c) return { key: item.key, text: item.want?.text ?? "A product that is no longer listed", at, standIns };
    each(c, (o) => put(at, c, line(item.key, c, o, count, null, trip.cards)));
    const t = c.type ? l.types.get(c.type) : undefined;
    // Stand-ins: the same kind and flavour, about the same size.
    const near = !c.type || !c.qty || !c.unit ? [] : (l.byType.get(c.type) ?? []).filter((s) => s !== c && sameUnit(c.type, c.unit, s.unit) && norm(s.variant) === norm(c.variant) && (t?.keyAttrs ?? Object.keys(c.attrs)).every((k) => s.attrs[k] === c.attrs[k]));
    if (near.length) everyday(near, l.byType.get(c.type!) ?? [], `${c.name} ${c.variant ?? ""}`, c.attrs);
    for (const s of near) {
      each(s, (o) => {
        const k = o.perKg ? 1 : packsFor(c.qty! * count, s.qty ?? 0, count);
        if (k && !at.has(o.store)) put(standIns, s, line(item.key, s, o, k, o.perKg ? c.qty! * count : null, trip.cards));
      });
    }
    return { key: item.key, text: c.name, at, standIns };
  }

  const w = item.want && kindNow(item.want);
  if (!w) return { key: item.key, text: item.key, at, standIns };
  // The text of a line starts with the name of the kind ("Razors and blades"): nobody typed that, so it asks for nothing.
  const name = l.types.get(w.type)?.name, asked = `${name ? w.text.replace(new RegExp(name.replace(/[^\p{L}\p{N} ]/gu, "\\$&"), "i"), "") : w.text} ${w.words?.join(" ") ?? ""} ${w.variant ?? ""} ${Object.values(w.attrs).join(" ")}`;
  const keeps = l.byType.get(LONG_LIFE[w.type] ?? "") ?? [], shelf = [...(l.byType.get(w.type) ?? []), ...keeps];
  let all = shelf.filter((c) => fits(c, w, true)), fit = all.filter((c) => fits(c, w, false, asked));
  if (!fit.length) fit = all.filter((c) => fits(c, w, false, w.text)); // damp absorbers are all there is of "carpet freshener and absorbers"
  everyday(fit, shelf, `${w.text} ${w.variant ?? ""} ${w.brand ?? ""} ${w.words?.join(" ") ?? ""}`, w.attrs);
  // Long-life milk only stands in for fresh milk; it is never the plain kind.
  if (keeps.length) { const ok = (c: CatalogItem) => c.type === w.type || back.has(c); all = all.filter(ok); fit = fit.filter(ok); }
  let qty = w.qty, unit = inGrams(w.type, w.unit, shelf);
  // "Long life milk 6 pack": six in the pack, whatever they hold.
  if (unit === "each" && qty && l.types.get(w.type)?.unit !== "each" && !fit.some((c) => c.unit === "each" && c.qty === qty)) { const six = (c: CatalogItem) => c.packs === qty; if (fit.some(six)) { all = all.filter(six); fit = fit.filter(six); qty = unit = undefined; } }
  const exact = new Set(fit), alike = (u: Unit | null | undefined) => sameUnit(w.type, unit, u);
  let assumed: string | undefined; const open = !qty || !unit; let over = OVER;
  if (!qty || !unit) {
    // No size asked: use the size most shops sell, so a tiny pack can't win just by being tiny.
    const here = (c: CatalogItem) => c.offers.some((o) => allowed.has(o.store) && usable(o)), plain = fit.filter((c) => !back.has(c) && here(c)), counted = plain.length ? plain : fit;
    const sold = counted.flatMap((c) => (c.qty && c.unit ? c.offers.filter((o) => allowed.has(o.store) && usable(o)).map((o) => ({ q: o.perKg ? 1000 : c.qty!, u: c.unit! })) : []));
    const units = sold.map((s) => s.u), main = [...new Set(units)].sort((a, b) => units.filter((u) => u === b).length - units.filter((u) => u === a).length)[0];
    // Where most titles leave the size out (cling wrap), the few that have one don't speak for the rest.
    if (!main || sold.length * 3 < counted.reduce((n, c) => n + c.offers.filter((o) => allowed.has(o.store) && usable(o)).length, 0)) { // no title says how much is in it (foil): the cheapest one, and we say that we don't know
      for (const c of all) each(c, (o) => { if (!o.perKg && exact.has(c)) put(at, c, line(item.key, c, o, count, null, trip.cards)); });
      return { key: item.key, text: w.text, at, standIns, assumed: at.size ? "any size" : undefined };
    }
    const sizes = sold.filter((s) => s.u === main).map((s) => s.q).sort((a, b) => a - b);
    qty = sizes[(sizes.length - 1) >> 1]!; unit = main;
    // "3 avocados" are three, even though most shops sell them in twos.
    if (main === "each" && l.types.get(w.type)?.aisle === "Fruit & vegetables") { qty = 1; over = 2; }
    assumed = sizeText(qty, unit);
  }
  const need = qty * count;
  // The size asked says which pack was meant, as in the search: where no store has the plain kind in that size ("tomatoes 250g"), the special one is the answer.
  if (!open && back.size && !fit.some((c) => !back.has(c) && c.offers.some((o) => usable(o) && (o.perKg ? unit === "g" : alike(c.unit) && packsFor(need, c.qty ?? 0, count) > 0))))
    back = new Map([...back].filter(([c]) => !(alike(c.unit) && (unit === "each" ? c.qty === qty : nearly(c.qty, qty!)))));
  for (const c of all) {
    if (!c.qty || !alike(c.unit)) { if (!(c.offers.some((o) => o.perKg) && unit === "g")) continue; }
    const right = exact.has(c);
    each(c, (o) => {
      if (o.perKg) { if (unit === "g") put(right ? at : standIns, c, line(item.key, c, o, 1, need, trip.cards)); return; }
      if (!c.qty || !alike(c.unit)) return;
      if (open && qty! > 1) { // no size asked: "bread x4" is four loaves of about the usual size, not the grams of four
        const r = c.qty / qty!, usual = r >= USUAL[0] && r <= USUAL[1];
        if (usual || (right && r >= 0.5 && r <= 2)) put(right && usual ? at : standIns, c, line(item.key, c, o, count, null, trip.cards));
        return;
      }
      const k = packsFor(need, c.qty, count, SHORT, over);
      if (k) put(right ? at : standIns, c, line(item.key, c, o, k, null, trip.cards));
      else { const near = packsFor(need, c.qty, count, 0.6, 2); if (near && right) put(standIns, c, line(item.key, c, o, near, null, trip.cards)); }
    });
  }
  // A store with nothing in the right size still has something: the pack nearest to it, plain before special. And where the plain kind is there in
  // another size, "only a special one here" would not be true: then the plain pack is the nearest thing.
  const nearest = new Map<StoreId, { p: Buy; far: number }>();
  for (const c of fit) if (c.qty && alike(c.unit)) each(c, (o) => {
    if (o.perKg) return;
    const far = Math.abs(Math.log((open ? c.qty! * count : c.qty!) / need)), had = nearest.get(o.store), apart = back.has(c); if (had && (!!had.p.apart !== apart ? apart : had.far < far)) return;
    const p = line(item.key, c, o, open ? count : Math.max(1, Math.round(need / c.qty!)), null, trip.cards); if (apart) p.apart = true;
    if (!had || !!had.p.apart !== apart || far < had.far || better(had.p, p)) nearest.set(o.store, { p, far });
  });
  // Lemons that only come in a bag are not "nowhere": enough bags for the number asked.
  if (open && over > OVER && !at.size) for (const [s, { p }] of nearest) { const c = l.byId.get(p.productId)!, o = c.offers.find((x) => x.store === s && usable(x) && !x.perKg)!; at.set(s, { ...line(item.key, c, o, Math.ceil(need / c.qty!), null, trip.cards), ...(p.apart ? { apart: true as const } : {}) }); }
  // Lentil cakes in the right size are further from "cake" than a cake in another size.
  const stray = (p: Buy) => { const c = l.byId.get(p.productId)!; return !exact.has(c) && !!oddOne(c.type, c.name, asked); };
  for (const [s, { p }] of nearest) { if (at.get(s)?.apart && !p.apart) at.delete(s); const had = standIns.get(s); if (!at.has(s) && (!had || stray(had) || (had.apart && !p.apart))) standIns.set(s, p); }
  for (const s of at.keys()) standIns.delete(s);
  return { key: item.key, text: w.text, at, standIns, assumed };
}

const unseenAt = (o: Options, among: readonly StoreId[]): { unseen?: StoreId[] } => { const l = o.unseen?.filter((s) => among.includes(s)); return l?.length ? { unseen: l } : {}; };

/** Every line still to buy (done = in the trolley already). */
export function optimise(list: readonly ListItem[], l: Lookup, trip: Trip): Answer {
  const stores = [...new Set(trip.stores)], isNote = (i: ListItem) => i.productId == null && !i.want?.type, opts = list.filter((i) => !i.done && !isNote(i)).map((i) => optionsFor(i, l, trip));
  const nowhere: Missing[] = [], some: Options[] = [], assumed: Record<string, string> = {};
  const cheapest = (m: Map<StoreId, Buy>, among: readonly StoreId[]) => bestBuy(among.flatMap((s) => m.get(s) ?? []));
  for (const o of opts) {
    if (o.assumed) assumed[o.key] = o.assumed;
    if (o.at.size) some.push(o); else nowhere.push({ key: o.key, text: o.text, standIn: cheapest(o.standIns, stores), ...unseenAt(o, stores) });
  }
  // cost[line][store]; a missing item counts at its highest price, so lacking something never makes a store look cheap.
  // Nor does having only a special version: that counts for no less than the plain kind costs at the cheapest other store.
  const cost = some.map((o) => { const buys = [...o.at.values()], plain = buys.filter((p) => !p.apart).map((p) => p.cost), floor = plain.length ? Math.min(...plain) : 0; return stores.map((s) => { const p = o.at.get(s); return !p ? Infinity : p.apart ? Math.max(p.cost, floor) : p.cost; }); });
  const worst = cost.map((c) => Math.max(...c.filter(Number.isFinite)));
  const score = (set: readonly number[]) => {
    let sum = 0, gaps = 0;
    for (let i = 0; i < cost.length; i++) { let m = Infinity; for (const s of set) m = Math.min(m, cost[i]![s]!); if (m === Infinity) { gaps++; m = worst[i]!; } sum += m; }
    return { sum, gaps };
  };
  const plan = (set: readonly number[]): Plan => {
    const picks: Buy[] = [], missing: Missing[] = [], names = set.map((i) => stores[i]!);
    for (const o of some) { const p = cheapest(o.at, names); if (p) picks.push(p); else missing.push({ key: o.key, text: o.text, standIn: cheapest(o.standIns, names), ...unseenAt(o, names) }); }
    return { stores: names, picks, missing, total: picks.reduce((a, p) => a + p.cost, 0), ranked: score(set).sum };
  };
  const singles = stores.map((_, i) => plan([i])).filter((p) => p.picks.length).sort((a, b) => a.ranked - b.ranked || a.missing.length - b.missing.length || stores.indexOf(a.stores[0]!) - stores.indexOf(b.stores[0]!));
  // At the same price the store that has more of the list goes first.
  const same = singles.filter((p) => p.ranked < singles[0]!.ranked + SAME), best = same.reduce((a, b) => (b.missing.length < a.missing.length ? b : a), same[0]!) ?? null;
  if (best && best !== singles[0]) singles.unshift(...singles.splice(singles.indexOf(best), 1));

  const split = (k: 2 | 3): Split | null => {
    if (!best || stores.length < k) return null;
    let win: number[] | null = null, ws = { sum: Infinity, gaps: Infinity };
    const visit = (set: number[], from: number) => {
      if (set.length === k) { const s = score(set); if (s.sum < ws.sum || (s.sum === ws.sum && s.gaps < ws.gaps)) { win = [...set]; ws = s; } return; }
      for (let i = from; i < stores.length; i++) visit([...set, i], i + 1);
    };
    visit([], 0);
    if (!win) return null;
    const p = plan(win), used = new Set(p.picks.map((x) => x.store));
    if (used.size < k) return null; // a stop with nothing to buy is no split
    const mine = new Map(p.picks.map((x) => [x.key, x])), lacks = new Set(best.missing.map((m) => m.key));
    const saving = best.picks.reduce((a, x) => a + x.cost - (mine.get(x.key)?.cost ?? x.cost), 0), trips = trip.tripCost * (k - 1);
    return { ...p, saving, net: saving - trips, adds: p.picks.filter((x) => lacks.has(x.key)).map((x) => some.find((o) => o.key === x.key)!.text), worthIt: best.ranked - p.ranked > trips };
  };
  return { singles, best, two: split(2), three: split(3), nowhere, notes: list.filter(isNote).map((i) => i.key), assumed };
}

// ---------------------------------------------------------------- the staple basket

export interface BasketRank {
  store: StoreId;
  /** Cents for the staples that EVERY ranked store has: the only fair total to compare. Null when not ranked. */
  total: number | null;
  missing: string[];
  ranked: boolean;
}
/** A store that lacks more than a fifth of the staples is not ranked. */
export const MAX_GAPS = 0.2;
export function rankBasket(b: BasketFile, day?: string): { day: string; compared: string[]; stores: BasketRank[] } | null {
  const d = day ? b.days.find((x) => x.day === day) : b.days.at(-1);
  if (!d) return null;
  const rows = Object.entries(d.stores), good = rows.filter(([, s]) => s.missing <= b.staples.length * MAX_GAPS);
  const common = b.staples.map((_, i) => i).filter((i) => good.length > 0 && good.every(([, s]) => s.items[i] != null));
  const stores = rows.map(([store, s]): BasketRank => {
    const ranked = good.some(([id]) => id === store);
    return { store, ranked, total: ranked ? common.reduce((a, i) => a + s.items[i]!, 0) : null, missing: b.staples.filter((_, i) => s.items[i] == null).map((x) => x.name) };
  });
  return { day: d.day, compared: common.map((i) => b.staples[i]!.name), stores: stores.sort((a, x) => (a.total ?? Infinity) - (x.total ?? Infinity) || a.missing.length - x.missing.length) };
}
