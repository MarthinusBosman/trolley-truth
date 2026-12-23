/** From what a meal needs to what goes on the shopping list. Pure. */
import { sizeText } from "../format.ts";
import type { ListItem } from "../types.ts";
import type { Bought } from "./price.ts";
import type { MealIngredient } from "./types.ts";

export type NewItem = Omit<ListItem, "key" | "done"> & { label: string };
const capital = (s: string) => s[0]!.toUpperCase() + s.slice(1);

/**
 * Packs go on as that exact product. Goods sold by weight go on as "Beef mince, 500 g": the list then pays for 500 g, where the exact
 * product would count as a whole kilogram.
 */
export function toItems(buys: readonly Bought[], by: ReadonlyMap<string, Pick<MealIngredient, "name" | "want">>): NewItem[] {
  return buys.flatMap((b) => b.lines.map((l): NewItem => {
    if (l.grams == null) return { productId: l.pack.id, count: l.n, label: l.pack.name };
    const i = by.get(b.key)!, qty = Math.ceil(l.grams / 50) * 50, text = `${capital(i.name.replace(/ \(.*\)|, with bone/g, ""))}, ${sizeText(qty, "g")}`;
    return { want: { text, type: i.want.type, attrs: i.want.attrs, ...(i.want.words ? { words: i.want.words } : {}), qty, unit: "g" }, count: 1, label: text };
  }));
}
