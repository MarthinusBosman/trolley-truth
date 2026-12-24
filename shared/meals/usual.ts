/**
 * What a meal usually costs, next to what it costs today. Null until most of what goes in has a usual price (data/usual.json, which needs
 * 21 days of prices), so the page says nothing before that and nobody has to switch it on. Pure; runs in the browser.
 *
 * The usual price of a kind is the middle of many products, and we buy the cheapest. So the two are never compared directly: each thing's part of
 * today's price is corrected by how far its kind is above or below its own usual price.
 */
import { usualKind } from "../trend.ts";
import type { UsualFile } from "../types.ts";
import type { Bill, Bought } from "./price.ts";
import type { MealIngredient } from "./types.ts";

/** This part of the money must be in things whose usual price we know. The rest counts at today's price. */
export const KNOWN = 0.8;

export interface UsualBill { /** Cents for everything that goes in, like `Bill.used`. */ usual: number; /** First day of the prices. */ from: string }

function change(b: Bought, i: Pick<MealIngredient, "want" | "unit"> | undefined, file: UsualFile): number | null {
  const pack = b.lines[0]?.pack;
  if (!i || !pack) return null;
  const ask = { type: i.want.type, attrs: i.want.attrs, qty: pack.loose ? 1000 : pack.size };
  // Mayonnaise and yoghurt are sold in ml and in g; the change is the same.
  const k = usualKind(file, { ...ask, unit: i.unit }) ?? (i.unit === "each" ? null : usualKind(file, { ...ask, unit: i.unit === "g" ? "ml" : "g" }));
  return k && k.now > 0 && k.usual > 0 ? k.usual / k.now : null;
}
export function usualBill(bill: Bill, by: ReadonlyMap<string, Pick<MealIngredient, "want" | "unit">>, file: UsualFile | null | undefined): UsualBill | null {
  if (!file || bill.missing.length || !(bill.used > 0)) return null;
  let usual = 0, known = 0;
  for (const b of [...bill.buys, ...bill.home]) {
    const c = change(b, by.get(b.key), file);
    usual += b.used * (c ?? 1);
    if (c != null) known += b.used;
  }
  return known >= bill.used * KNOWN ? { usual, from: file.from } : null;
}
