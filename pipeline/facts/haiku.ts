/** Asks Haiku what a title means, and refuses every answer that the taxonomy or the title itself contradicts. */
import { AISLE_ORDER } from "../../shared/taxonomy/aisles.ts";
import { DEF, DEFS, type TypeDef } from "../../shared/taxonomy.ts";
import type { Unit } from "../../shared/types.ts";
import type { Prompt } from "./llm.ts";

export interface Ask { name: string; brand: string | null; category: string[]; /** aisles that fit the shop's category */ aisles: string[]; candidates: string[] }
export interface Told { type: string | null; grocery: boolean; attrs: Record<string, string>; variant: string | null; brand: string | null; qty: number | null; unit: Unit | null }

const values = (d: TypeDef) => Object.entries(d.attrs).map(([a, v]) => `${a}=${v.values.join("/")}`).join("; ");
const RULES = `You label product titles from South African shops (supermarkets and pharmacies) so that prices can be compared. A wrong label is worse than null.
For every numbered title give one row: [id, type, attrs, variant, brand, size, unit]
- type: one slug from the lists below, or null when none fits, or "x" when it is not something a supermarket sells as food, drink, baby care, toiletries, medicine, cleaning, paper goods, simple household consumables or pet care ("x" for wine, beer, spirits, toys, clothes, cookware, electronics, books, tools, plants). Choose what the product IS, not its flavour, scent or an ingredient: "Tuna in vegetable oil" is tuna-tinned, "Strawberry flavoured milk" is milk-flavoured, "Milk chocolate" is chocolate-slab. The shop's category (after |) is a hint and is sometimes wrong. Long life / UHT milk is milk-uht; milk without those words in a fresh dairy category is milk-fresh. Fresh, frozen and tinned versions are different types.
- attrs: only names and values listed for that type, and only when the title says so or it is certain from the title (Coca-Cola Zero is sugar-free). Never guess fat, size, colour or farming method. {} when nothing is said.
- variant: what makes it a different product from others of the same brand, type and attrs: flavour, scent, cut, colour or range name ("strawberry", "spring fresh", "chilli beef"). Lower case, short, without the brand, the size, the words of the type, or values already in attrs. null when there is nothing.
- brand: the brand as printed in the title, null when there is none. Shop brands count (PnP, No Name, Woolworths, Clicks).
- size, unit: total content of everything in the pack in "ml", "g" or "each": 6 x 1L = 6000,"ml"; 4 x 175g = 700,"g"; 18 rolls = 18,"each"; 500mg 30 tablets = 30,"each"; per kg = 1000,"g". "10 pack 500g": decide whether 500 g is one item or all of them. null,null when the title gives no size. Dog weights, baby weights and mg strengths are not sizes.
Answer with a bare JSON array of rows, one row per line, every id once, no other text.`;

/** One request for up to ~80 titles. Types in the likely aisles are given with their attributes, the others by name only. */
export function buildPrompt(items: Ask[]): Prompt {
  const near = new Set(items.flatMap((i) => i.aisles)), wanted = new Set(items.flatMap((i) => i.candidates));
  const full = DEFS.filter((d) => near.has(d.aisle) || wanted.has(d.slug)), rest = DEFS.filter((d) => !full.includes(d));
  const lines = full.map((d) => { const v = values(d); return `${d.slug} (${d.note ?? d.name})${v ? `: ${v}` : ""}`; });
  const others = AISLE_ORDER.map((a) => [a, rest.filter((d) => d.aisle === a).map((d) => d.slug)] as const).filter((x) => x[1].length).map(([a, s]) => `${a}: ${s.join(", ")}`);
  const titles = items.map((x, i) => `${i + 1}. ${x.name}${x.brand && !x.name.toLowerCase().startsWith(x.brand.toLowerCase()) ? ` [${x.brand}]` : ""} | ${x.category.slice(-2).join(" > ")}`);
  const user = `${RULES}\n\nTYPES, with the attributes allowed:\n${lines.join("\n")}\n\nOTHER TYPES (use attrs {}):\n${others.join("\n")}\n\nExample rows:\n[1,"milk-uht",{"fat":"full-cream"},null,"Clover",6000,"ml"]\n[2,"yoghurt",{"taste":"flavoured"},"strawberry","Parmalat",1000,"g"]\n[3,null,{},"wooden spoon",null,null,null]\n\nTITLES:\n${titles.join("\n")}`;
  return { system: "You label product titles and answer only with JSON.", user, max_tokens: Math.min(8000, 400 + items.length * 75) };
}

const text = (v: unknown, max: number) => (typeof v === "string" && v.trim() && !/^(null|none|n\/a|unknown)$/i.test(v.trim()) ? v.trim().slice(0, max) : null);
/** One row of an answer, or null when it breaks the rules (unknown type, odd shape): that title is then asked again. */
export function checkRow(row: unknown): { id: number; told: Told } | null {
  if (!Array.isArray(row) || row.length < 3 || !Number.isInteger(row[0])) return null;
  const [id, type, attrs, variant, brand, size, unit] = row as unknown[];
  const no = { attrs: {}, variant: text(variant, 60)?.toLowerCase() ?? null, brand: text(brand, 40), qty: null, unit: null };
  if (type === "x") return { id: id as number, told: { ...no, type: null, grocery: false } };
  if (type !== null && !(typeof type === "string" && DEF.has(type))) return null;
  const d = type === null ? null : DEF.get(type as string)!, ok: Record<string, string> = {};
  if (d && attrs && typeof attrs === "object") for (const [k, v] of Object.entries(attrs as Record<string, unknown>)) if (d.attrs[k]?.values.includes(String(v))) ok[k] = String(v);
  const n = typeof size === "number" && size > 0 && size < 1e6 ? size : null, u = unit === "ml" || unit === "g" || unit === "each" ? unit : null;
  return { id: id as number, told: { ...no, type: (type as string | null) ?? null, grocery: true, attrs: ok, qty: n && u ? n : null, unit: n && u ? u : null } };
}
