/** Haiku's second opinion on pairs the rules can't settle. "different" unless it is sure. */
import type { Prompt } from "../facts/llm.ts";

export interface PairAsk { a: string; b: string; priceA: number | null; priceB: number | null; brand: string | null }

export function buildPairs(pairs: PairAsk[]): Prompt {
  const rand = (c: number | null) => (c ? `R${(c / 100).toFixed(2)}` : "?");
  const user = `Two South African shops each list a product; brand and total size are already known to be equal. For every pair decide whether both titles describe THE SAME product (same item a shopper would pick from the shelf), so that their prices may be compared as one product.

"same": the titles only differ in wording, word order, spelling, abbreviation, or in words that describe the obvious ("Body Wash" and "Shower Gel" of the same range, "Clover Fresh Milk Full Cream" and "Clover Full Cream Milk"). A word may be missing when the brand has only one such product.
"different": another flavour, scent, colour, strength, variety, cut, stage, target group (men, women, kids), form (roll-on or spray, bar or liquid, tin or pouch) or range. Also "different" when one title names a flavour, scent or range and the other names none and the brand sells several.
"unsure": you can't tell. A wrong "same" misleads shoppers, so say "unsure" when in doubt. Prices more than 2.5 times apart are a warning sign.

PAIRS:
${pairs.map((p, i) => `${i + 1}. ${p.a} (${rand(p.priceA)})  <>  ${p.b} (${rand(p.priceB)})`).join("\n")}

Answer with a bare JSON array, one row per pair: [number,"same"|"different"|"unsure"]. No other text.`;
  return { system: "You compare product titles and answer only with JSON.", user, max_tokens: 200 + pairs.length * 16 };
}
export function checkPair(row: unknown, n: number): { id: number; same: boolean } | null {
  if (!Array.isArray(row) || !Number.isInteger(row[0]) || row[0] < 1 || row[0] > n || !["same", "different", "unsure"].includes(row[1])) return null;
  return { id: row[0] as number, same: row[1] === "same" };
}
