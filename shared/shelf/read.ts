/** Reads what people type off a shelf label: "R54.99 for 2 kg", "2 for R90", "6 x 330 ml". Pure. */
import { pickSize, readSize } from "../size.ts";
import type { Unit } from "../types.ts";

const MONEY = "(\\d{1,3}(?:[ \\u00a0]\\d{3})+(?:[.,]\\d{1,2})?|\\d{1,6}(?:[.,]\\d{1,2})?)";
const cents = (s: string) => Math.round(Number(s.replace(/[ \u00a0]/g, "").replace(",", ".")) * 100);
/** More than this for one thing on a grocery shelf is a typing mistake (R20 000). */
const TOO_MUCH = 2_000_000;

export interface ShelfPrice {
  /** Cents for all `count` packs together. */
  total: number;
  count: number;
  /** What was typed about the size, to go in its own box; "" when nothing was. */
  size: string;
}
/** "54.99", "R54,99 for 2 kg", "3 for R100", "2 for R90, 500 g", in Afrikaans "2 vir R90". Null when there is no price in it. */
export function readShelfPrice(text: string): ShelfPrice | null {
  const s = text.replace(/\s+/g, " ").trim().toLowerCase();
  const tidy = (rest: string) => rest.replace(/^[\s,;.-]*(?:for|vir|per|each|elk|ea|a|\/|@|of)?\b[\s,;-]*/, "").replace(/^(?:each|elk)\b\s*/, "").trim();
  const ok = (total: number, count: number, size: string) => (total > 0 && total <= TOO_MUCH ? { total, count, size } : null);
  // "2 for R90" - but "54 for 2 kg" is one pack of 2 kg for R54.
  const many = new RegExp(`^(?:buy |any |koop |enige )*(\\d{1,2}) ?(?:for|vir|@) ?(r ?)?${MONEY}(?!\\d| ?%)(.*)$`).exec(s);
  if (many && +many[1]! >= 1 && !(!many[2] && /^ ?(?:kg|g|gr|ml|l|lt|litres?|x|s|pack|rolls?|eggs?|bags?)\b/.test(many[4]!))) {
    const each = /^ ?(?:each|elk|ea)\b/.test(many[4]!), n = +many[1]!;
    return ok(cents(many[3]!) * (each ? n : 1), n, tidy(many[4]!));
  }
  const one = new RegExp(`^r? ?${MONEY}(?!\\d)(.*)$`).exec(s);
  if (!one) return null;
  // "2 kg" alone is a size, not R2.
  if (!s.startsWith("r") && /^ ?(?:kg|g|gr|ml|l|lt|litres?|x \d)/.test(one[2]!)) return null;
  return ok(cents(one[1]!), 1, tidy(one[2]!));
}

export type PackSize = { ok: true; qty: number; unit: Unit; packs: number } | { ok: false; why: "empty" | "unit" | "unclear" };
/** The size of one pack. `unit` is how this kind of product is compared, when we know it. */
export function readPackSize(text: string, unit: Unit | null = null): PackSize {
  // "1,5 l" is one and a half.
  const s = text.trim().replace(/(\d),(\d)/g, "$1.$2");
  if (!s) return { ok: false, why: "empty" };
  if (/^(?:per |\/ ?|1 ?)?kg$/i.test(s)) return { ok: true, qty: 1000, unit: "g", packs: 1 };
  if (/^\d+$/.test(s)) return unit === "each" && +s > 0 ? { ok: true, qty: +s, unit: "each", packs: 1 } : { ok: false, why: "unit" };
  if (/^\d+[.]\d+$/.test(s)) return { ok: false, why: "unit" };
  const got = pickSize(readSize(s), unit);
  return got && got.qty > 0 && !got.doubt ? { ok: true, qty: got.qty, unit: got.unit, packs: got.packs } : { ok: false, why: "unclear" };
}
