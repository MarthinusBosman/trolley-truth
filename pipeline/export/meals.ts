/** The meals of the day, and what each ingredient costs once a special has ended: the phone takes an ended one away by itself, also before new files are online. */
import { addDays } from "@tt/shared/format";
import type { MealsFile, Pack } from "@tt/shared/meals/types";
import { FLAG_STALE, type IndexPrice, type IndexRow } from "@tt/shared/types";
import { buildMeals } from "../meals/build.ts";
import type { Built } from "./build.ts";

/** Specials that end within this many days are looked at. After that many days without new files the page warns about all prices anyway. */
const AHEAD = 7;
/** With the price, because a store can list a product twice. */
const key = (id: number, store: string, price: number, card: number | null) => `${id} ${store} ${price} ${card || 0}`;
/** The price that counts on day `d`: once the special in it has ended, the store's other listing of the product, if there is one. */
const onDay = (p: IndexPrice, d: number): IndexPrice => { while (p[7] && p[6]! < d) p = p[7]; return p; };

/**
 * `ends` on a pack: the last day of its special. `later`: packs that are only needed from a certain day on, because what was better has ended by
 * then. With both (`mealsOn` in web/src/lib/data.svelte.ts) the phone has for each day the packs that the export itself would give.
 */
export function mealsAhead(b: Pick<Built, "meta" | "index" | "types" | "shards">): MealsFile {
  const last = new Map<string, number>();
  for (const r of b.index.products) for (const x of r[9]) for (let p: IndexPrice | undefined = x; p; p = p[7]) if (p[6] !== undefined && p[6] >= 0) last.set(key(r[0], b.meta.stores[p[0]]!.id, p[1], p[2]), p[6]);
  const first = buildMeals(b), later = first.ingredients.map((): Record<string, Pack[]> => ({}));
  const day = (d: number) => addDays(b.meta.day, d), endOf = (store: string, p: Pack) => last.get(key(p.id, store, p.price, p.cardPrice));
  const mark = (store: string, p: Pack): Pack => { const e = endOf(store, p); return e === undefined ? p : { ...p, ends: day(e) }; };
  let now = first;
  for (let d = 0; d < AHEAD; d++) {
    // Nothing that is used ends on this day: the day after costs the same.
    if (!now.ingredients.some((i) => Object.entries(i.packs).some(([s, l]) => l.some((p) => endOf(s, p) === d)))) continue;
    const ended = (p: IndexPrice): boolean => p[6] !== undefined && p[6] <= d;
    const without = (r: IndexRow): IndexRow => (r[9].some(ended) ? (r.with(9, r[9].map((x) => { const p = onDay(x, d + 1); return ended(p) ? p.with(5, p[5] | FLAG_STALE) : p; }) as IndexPrice[]) as unknown as IndexRow) : r);
    now = buildMeals({ ...b, index: { ...b.index, products: b.index.products.map(without) } });
    const by = new Map(now.ingredients.map((i) => [i.key, i.packs]));
    first.ingredients.forEach((i, n) => {
      for (const [store, packs] of Object.entries(by.get(i.key) ?? {})) for (const p of packs) {
        if ([...(i.packs[store] ?? []), ...(later[n]![store] ?? [])].some((x) => x.id === p.id && x.price === p.price && x.cardPrice === p.cardPrice)) continue;
        (later[n]![store] ??= []).push({ ...mark(store, p), from: day(d + 1) });
      }
    });
  }
  return { ...first, ingredients: first.ingredients.map((i, n) => ({
    ...i, packs: Object.fromEntries(Object.entries(i.packs).map(([s, l]) => [s, l.map((p) => mark(s, p))])), ...(Object.keys(later[n]!).length ? { later: later[n]! } : {}),
  })) };
}
