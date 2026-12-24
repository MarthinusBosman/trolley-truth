/** Amounts as a cook reads them. Pure. */
import { sizeText } from "../format.ts";
import type { MealIngredient, Use } from "./types.ts";

const PARTS: [number, string][] = [[0.25, "¼"], [0.33, "⅓"], [0.5, "½"], [0.67, "⅔"], [0.75, "¾"]];
/** 1.5 -> "1½". Never "0": the smallest is a quarter. */
export function count(n: number): string {
  const whole = Math.floor(n + 0.12), rest = n - whole;
  if (n >= 10 || rest < 0.13) return String(Math.max(n >= 10 ? Math.round(n) : whole, whole || 0) || "¼");
  const part = PARTS.reduce((a, b) => (Math.abs(b[0] - rest) < Math.abs(a[0] - rest) ? b : a))[1];
  return `${whole || ""}${part}`;
}
/** Nobody uses a third of an egg: these are shown to the nearest whole one. The price still counts the exact part. */
const WHOLE = new Set(["egg", "slice", "roll", "wrap", "roti", "mealie", "cube", "bay leaf", "vienna", "packet", "sachet"]);
/** Kitchen scales don't do 187 g: to the nearest 5, 10 or 50. */
const tidy = (q: number) => (q < 20 ? Math.max(1, Math.round(q)) : q < 100 ? Math.round(q / 5) * 5 : q < 1000 ? Math.round(q / 10) * 10 : Math.round(q / 50) * 50);

/** An ingredient in another language: its name, the word for a piece ("tin"/"tins"), and the name of a single one when a piece has no word. */
export interface OwnName { name: string; one?: string; many?: string; single?: string }
export interface CookWords { /** "," in "1,5 l" */ decimal: string; names: Readonly<Record<string, OwnName>>; /** "cup", "cups" */ spoon: (kind: "cup" | "tbsp" | "tsp", many: boolean) => string }
export interface Amount { /** "2", "400 g", "1½ tablespoons" */ much: string; what: string }
export function amount(u: Use, i: Pick<MealIngredient, "name" | "unit" | "piece">, factor = 1, words?: CookWords): Amount {
  const own = words?.names[u.key];
  const exact = u.as.n * factor, n = u.as.in === "piece" && i.piece && WHOLE.has(i.piece.one) ? Math.max(1, Math.round(exact)) : exact;
  if (u.as.in === "g" || u.as.in === "ml") return { much: words ? sizeText(tidy(n), i.unit).replace(".", words.decimal) : sizeText(tidy(n), i.unit), what: own?.name ?? i.name };
  if (u.as.in === "piece") {
    const p = i.piece!, word = n > 1.12 ? p.many : p.one, plain = i.name === p.many || i.name === p.one || i.unit === "each";
    if (own) {
      const mine = n > 1.12 ? own.many : own.one;
      if (plain) return { much: count(n), what: mine ?? (n > 1.12 ? own.name : (own.single ?? own.name)) };
      return { much: `${count(n)} ${mine}`, what: own.name.replace(/ \([^()]*\)$/, "") };
    }
    if (plain) return { much: count(n), what: i.unit === "each" && i.name !== p.many && i.name !== p.one ? nameFor(i.name, n) : word };
    return { much: `${count(n)} ${word}`, what: i.name.replace(/^tinned /, "") };
  }
  // A lot of spoons is easier in cups.
  if (u.as.in === "tsp" && n >= 3) return amount({ ...u, as: { n: u.as.n / 3, in: "tbsp" } }, i, factor, words);
  if (words) return { much: `${count(n)} ${words.spoon(u.as.in, n > 1.12)}`, what: own?.name ?? i.name };
  const word = u.as.in === "cup" ? "cup" : u.as.in === "tbsp" ? "tablespoon" : "teaspoon";
  return { much: `${count(n)} ${word}${n > 1.12 ? "s" : ""}`, what: i.name };
}
/** "1 chicken stock cube", "2 chicken stock cubes". */
const nameFor = (name: string, n: number) => (n > 1.12 ? name : name.replace(/s$/, ""));

/** "35 min", "1 h 30" */
export const minutes = (m: number): string => (m < 60 ? `${m} min` : m % 60 ? `${Math.floor(m / 60)} h ${m % 60}` : `${m / 60} h`);
