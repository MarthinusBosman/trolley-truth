/** Money, days and sizes as people read them, plus small day arithmetic. Pure; used in the browser and the pipeline. */
import type { Unit } from "./types.ts";

/** 2499 -> "R24.99", 129900 -> "R1 299.00" (thin groups with a normal space). */
export function rand(cents: number): string {
  const c = Math.round(Math.abs(cents));
  const whole = String(Math.floor(c / 100)).replace(/\B(?=(\d{3})+$)/g, " ");
  return `${cents < 0 && c > 0 ? "-" : ""}R${whole}.${String(c % 100).padStart(2, "0")}`;
}

/** 0.174 -> "17%". Never rounds a real difference to 0%. */
export function pct(fraction: number): string {
  const n = Math.round(Math.abs(fraction) * 100);
  return n === 0 && fraction !== 0 ? "less than 1%" : `${n}%`;
}

const DAY_MS = 86_400_000;
/** "2026-12-23" -> whole days since 1970. */
export const dayNum = (day: string): number => Math.round(Date.UTC(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10)) / DAY_MS);
export const numDay = (n: number): string => new Date(n * DAY_MS).toISOString().slice(0, 10);
export const addDays = (day: string, n: number): string => numDay(dayNum(day) + n);
/** Days from a to b (b later = positive). */
export const daysBetween = (a: string, b: string): number => dayNum(b) - dayNum(a);

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** "2026-12-03" -> "3 Dec"; the year is added when it differs from `today`. */
export function shortDay(day: string, today?: string): string {
  const s = `${+day.slice(8, 10)} ${MONTHS[+day.slice(5, 7) - 1]}`;
  return today && today.slice(0, 4) !== day.slice(0, 4) ? `${s} ${day.slice(0, 4)}` : s;
}

const trim = (n: number) => String(Math.round(n * 100) / 100);
function amount(qty: number, unit: Unit): string {
  if (unit === "each") return trim(qty);
  const big = qty >= 1000;
  return `${trim(big ? qty / 1000 : qty)} ${unit === "ml" ? (big ? "l" : "ml") : big ? "kg" : "g"}`;
}
/** 1980 ml in 6 packs -> "6 x 330 ml"; 2000 ml -> "2 l"; 30 each -> "30". Empty when the size is unknown. */
export function sizeText(qty: number | null | undefined, unit: Unit | null | undefined, packs = 1): string {
  if (!qty || !unit) return "";
  if (packs > 1 && unit !== "each") return `${packs} x ${amount(qty / packs, unit)}`;
  return amount(qty, unit);
}

/** Middle value of a list (lower-middle average). NaN for an empty list. */
export function median(xs: readonly number[]): number {
  if (!xs.length) return NaN;
  const s = [...xs].sort((a, b) => a - b), m = s.length >> 1;
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2;
}
