/** The second look: rules and Haiku named different types, so Haiku chooses again from a short list with explanations. */
import { DEF } from "../../shared/taxonomy.ts";
import type { Prompt } from "./llm.ts";

export interface TieItem { name: string; brand: string | null; category: string; choices: string[] }

export function buildTie(items: TieItem[]): Prompt {
  const types = [...new Set(items.flatMap((i) => i.choices))].sort();
  const user = `For each product from a South African shop, choose the type that says what the product IS (not its flavour, scent or an ingredient). Read the explanation of each type; they decide borderline cases. The shop's category after | is a hint, sometimes wrong. Answer "none" when no choice is right or it is not a grocery, toiletry, medicine, cleaning, paper, household or pet product.

TYPES:
${types.map((t) => `${t}: ${DEF.get(t)!.note ?? DEF.get(t)!.name}`).join("\n")}

PRODUCTS:
${items.map((x, i) => `${i + 1}. ${x.name}${x.brand && !x.name.toLowerCase().startsWith(x.brand.toLowerCase()) ? ` [${x.brand}]` : ""} | ${x.category} => ${x.choices.join(" / ")}`).join("\n")}

Answer with a bare JSON array, one row per product: [number,"type"]. No other text.`;
  return { system: "You sort products into types and answer only with JSON.", user, max_tokens: 300 + items.length * 20 };
}
export function checkTie(row: unknown, items: TieItem[]): { id: number; type: string } | null {
  if (!Array.isArray(row) || !Number.isInteger(row[0]) || typeof row[1] !== "string") return null;
  const it = items[(row[0] as number) - 1];
  return it && (row[1] === "none" || it.choices.includes(row[1])) ? { id: row[0] as number, type: row[1] } : null;
}
