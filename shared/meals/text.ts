/** Amounts as a cook reads them. Pure. */
import { sizeText } from "../format.ts";
import type { MealIngredient, Use } from "./types.ts";

const PARTS = ["", "¼", "½", "¾"];
/** 1.5 -> "1½": to the nearest quarter, and never "0". What a cook can measure is decided before this, in `pieces` and `spoons`. */
export function count(n: number): string {
  const q = Math.max(1, Math.round(n * 4));
  return `${Math.floor(q / 4) || ""}${PARTS[q % 4]}`;
}
const step = (n: number, s: number) => Math.max(s, Math.round(n / s) * s);

/** Nobody uses a third of an egg or two thirds of a clove: these are shown to the nearest whole one. The price still counts the exact part. */
const WHOLE = new Set(["egg", "slice", "roll", "wrap", "roti", "mealie", "clove", "chilli", "spring onion", "bay leaf", "vienna", "packet"]);
/** Big enough to use a quarter of. Of everything else the least is a half. */
const QUARTER = new Set(["cucumber", "cabbage", "butternut", "head", "loaf", "tin", "sachet", /* half a cube in food for one is too salty */ "cube"]);
/** Bought one at a time: who has to buy two tins must not read "1 tin". */
const SINGLY = new Set(["tin", "loaf", "packet", "butternut", "head", "cucumber", "avocado", "green pepper"]);
/** A pack may be 5% short of what a recipe asks, the same as in price.ts. */
const SHORT = 0.95;
/** Whole or half pieces for things you count. */
export function pieces(n: number, one: string): number {
  if (QUARTER.has(one) && n < 0.375) return 0.25;
  // Two thirds of a tin: half is too little, and three quarters is easy to pour. From 0.8 the whole tin goes in.
  if (one === "tin" && n > 0.625 && n < 1) return n < 0.8 ? 0.75 : 1;
  const by = WHOLE.has(one) || n >= 5 ? 1 : 0.5, near = step(n, by);
  return SINGLY.has(one) && Math.ceil(n * SHORT - 1e-9) > Math.ceil(near) ? near + by : near;
}

export type Spoon = "cup" | "tbsp" | "tsp";
/** The spoon or cup that fits: "2 teaspoons", not "⅔ tablespoon"; half a cup, not 8 tablespoons. */
export function spoons(n: number, from: Spoon): { n: number; in: Spoon } {
  if (from === "cup") return n < 0.22 ? spoons((n * 50) / 3, "tbsp") : { n: step(n, 0.25), in: "cup" };
  const tsp = from === "tbsp" ? n * 3 : n, tbsp = tsp / 3, cup = tsp / 50, near = step(cup, 0.25);
  if (tsp < 2.75) return { n: step(tsp, tsp < 0.875 ? 0.25 : 0.5), in: "tsp" };
  // Only where a cup says nearly the same: 10 tablespoons is no half cup.
  if (tbsp >= 7.75 && Math.abs(near / cup - 1) < 0.07) return { n: near, in: "cup" };
  return { n: step(tbsp, tbsp >= 5 ? 1 : 0.5), in: "tbsp" };
}
/** Up to this many g or ml are given in spoons, when we know what a spoon weighs and it takes four at most. */
const LEAST = 30;
/** Kitchen scales don't do 187 g: to the nearest 5, 10 or 50. */
const tidy = (q: number) => (q < 20 ? Math.max(1, Math.round(q)) : q < 100 ? Math.round(q / 5) * 5 : q < 1000 ? Math.round(q / 10) * 10 : Math.round(q / 50) * 50);

/** An ingredient in another language: its name, the word for a piece ("tin"/"tins"), and the name of a single one when a piece has no word. */
export interface OwnName { name: string; one?: string; many?: string; single?: string }
export interface CookWords { /** "," in "1,5 l" */ decimal: string; names: Readonly<Record<string, OwnName>>; /** "cup", "cups" */ spoon: (kind: Spoon, many: boolean) => string }
export interface Amount { /** "2", "400 g", "1½ tablespoons" */ much: string; what: string }
const SPOON: Record<Spoon, string> = { cup: "cup", tbsp: "tablespoon", tsp: "teaspoon" };
export function amount(u: Use, i: Pick<MealIngredient, "name" | "unit" | "piece" | "spoon">, factor = 1, words?: CookWords): Amount {
  const own = words?.names[u.key], exact = u.as.n * (u.fixed ? 1 : factor), one = u.as.in === "ml" ? 15 : u.as.in === "g" ? i.spoon : undefined;
  // Kitchen scales don't weigh 6 g of margarine, but a teaspoon does.
  if (one && exact <= LEAST && exact / one <= 4) return amount({ key: u.key, qty: u.qty, as: { n: exact / one, in: "tbsp" } }, i, 1, words);
  if (u.as.in === "g" || u.as.in === "ml") return { much: words ? sizeText(tidy(exact), i.unit).replace(".", words.decimal) : sizeText(tidy(exact), i.unit), what: own?.name ?? i.name };
  if (u.as.in === "piece") {
    const p = i.piece!, n = pieces(exact, p.one), word = n > 1 ? p.many : p.one, plain = i.name === p.many || i.name === p.one || i.unit === "each";
    if (own) {
      const mine = n > 1 ? own.many : own.one;
      if (plain) return { much: count(n), what: mine ?? (n > 1 ? own.name : (own.single ?? own.name)) };
      return { much: `${count(n)} ${mine}`, what: own.name.replace(/ \([^()]*\)$/, "") };
    }
    if (plain) return { much: count(n), what: i.unit === "each" && i.name !== p.many && i.name !== p.one ? nameFor(i.name, n) : word };
    return { much: `${count(n)} ${word}`, what: i.name.replace(/^tinned /, "") };
  }
  const s = spoons(exact, u.as.in);
  if (words) return { much: `${count(s.n)} ${words.spoon(s.in, s.n > 1)}`, what: own?.name ?? i.name };
  return { much: `${count(s.n)} ${SPOON[s.in]}${s.n > 1 ? "s" : ""}`, what: i.name };
}
/** "1 chicken stock cube", "2 chicken stock cubes". */
const nameFor = (name: string, n: number) => (n > 1 ? name : name.replace(/s$/, ""));

/** "35 min", "1 h 30" */
export const minutes = (m: number): string => (m < 60 ? `${m} min` : m % 60 ? `${Math.floor(m / 60)} h ${m % 60}` : `${m / 60} h`);
