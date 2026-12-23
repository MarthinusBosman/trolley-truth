/**
 * The list of grocery types ("Fresh milk", "Toilet paper", ...), built from the lines in taxonomy/*.ts.
 * TAXONOMY follows the contract in types.ts and goes to the browser. DEFS adds what only the title reader needs.
 */
import { ATTRS } from "./taxonomy/attrs.ts";
import { CUPBOARD } from "./taxonomy/cupboard.ts";
import { FAMILIES } from "./taxonomy/families.ts";
import { FRESH } from "./taxonomy/fresh.ts";
import { HOME } from "./taxonomy/home.ts";
import { KINDS } from "./taxonomy/kinds.ts";
import { LESS_WORDS, MORE_WORDS } from "./taxonomy/more-words.ts";
import { LOOSE, NOTES } from "./taxonomy/notes.ts";
import { SNACKS_DRINKS } from "./taxonomy/snacks-drinks.ts";
import { AISLES } from "./taxonomy/aisles.ts";
import type { TaxonomyType, Unit } from "./types.ts";

/** Raise this when types, attributes or their meaning change: titles are then read again. */
export const TAXONOMY_VERSION = 1;

export interface TypeDef extends TaxonomyType {
  /** Names that point to this type alone; `synonyms` also holds the broad family words. */
  names: string[];
  broad: string[];
  /** Extra phrases that only help to read titles. */
  hints: string[];
  /** Words that say the title is something else. */
  not: string[];
  /** The name is often a flavour ("strawberry"), so it needs support from the store's category. */
  weak: boolean;
  /** What belongs here and what does not. */
  note?: string;
  /** The family is mixed: never call one of these the cheapest version of another. Also in TAXONOMY. */
  loose?: true;
}

const list = (s: string) => s.split(",").map((x) => x.trim()).filter(Boolean);
/** "cream" and "butter" are both attribute words and family words; in the family-word field they are family words. */
const isAttr = (tok: string) => { const k = tok.replace("*", ""); return !!(ATTRS[k] || KINDS[k]); };

function parse(line: string): TypeDef {
  const f = line.split("|").map((x) => x.trim());
  const [slug, name, unit, syn] = f as [string, string, Unit, string];
  const opts = f.at(-1)!, middle = f.slice(4, -1).filter(Boolean);
  if (f.length < 6 || !["ml", "g", "each"].includes(unit)) throw new Error(`taxonomy: bad line "${line.slice(0, 80)}"`);
  const attrs: TypeDef["attrs"] = {}, keyAttrs: string[] = [], broad: string[] = [];
  for (const field of middle) {
    const toks = field.split(/\s+/);
    if (field.includes(",") || !toks.every(isAttr) ) { broad.push(...list(field)); continue; }
    for (const tok of toks) {
      const preset = tok.replace("*", ""), kind = KINDS[preset], attr = kind?.attr ?? preset.split(":")[0]!;
      const values = kind?.values ?? ATTRS[preset]!;
      if (attrs[attr]) throw new Error(`taxonomy: ${slug} has "${attr}" twice`);
      attrs[attr] = { values: Object.keys(values), words: Object.fromEntries(Object.entries(values).filter(([, w]) => w.length)) };
      if (tok.endsWith("*")) keyAttrs.push(attr);
    }
  }
  const part = (k: string) => list(new RegExp(`(?:^|\\s)${k}:(.*?)(?=\\s(?:not|hint):|$)`).exec(opts)?.[1] ?? "");
  const head = opts.split(/(?:^|\s)(?:not|hint):/)[0]!.split(/\s+/);
  const names = list(syn), aisle = AISLES[slug];
  if (!aisle) throw new Error(`taxonomy: no aisle for ${slug}`);
  return {
    slug, name, aisle, unit, attrs, keyAttrs, names, broad, hints: part("hint"), not: part("not"), weak: head.includes("weak"),
    synonyms: [...new Set([...names, ...broad])], ...(head.includes("vat0") ? { vat0: true } : {}), ...(LOOSE.has(slug) ? { loose: true as const } : {}), ...(NOTES[slug] ? { note: NOTES[slug] } : {}),
  };
}

export const DEFS: TypeDef[] = [FRESH, CUPBOARD, SNACKS_DRINKS, HOME, FAMILIES].join("\n").split("\n")
  .filter((l) => l.trim() && !l.startsWith("#")).map(parse);
export const DEF = new Map(DEFS.map((d) => [d.slug, d]));
if (DEF.size !== DEFS.length) throw new Error("taxonomy: a type is listed twice");

/** What the browser and the exporter use: the names plus the search-only words of more-words.ts. */
export const TAXONOMY: TaxonomyType[] = DEFS.map(({ names: _n, broad: _b, hints: _h, not: _x, weak: _w, note: _t, ...t }) => {
  const less = new Set(LESS_WORDS.get(t.slug));
  return { ...t, synonyms: [...new Set([...t.synonyms, ...(MORE_WORDS.get(t.slug) ?? [])])].filter((w) => !less.has(w)) };
});
for (const s of [...LOOSE, ...Object.keys(NOTES), ...MORE_WORDS.keys(), ...LESS_WORDS.keys()]) if (!DEF.has(s)) throw new Error(`taxonomy: notes name an unknown type ${s}`);

/**
 * Zero VAT by the VAT Act, Schedule 2 Part B and C, for types where it depends on the attributes: brown and whole-wheat bread but
 * not white; cake, white bread and brown flour but not self-raising; oil but not olive; milk, unless it went through another
 * process than pasteurising or UHT (lactose-free). Part C names sanitary towels (pads) and pantyliners, not tampons.
 */
export function isVat0(type: string | null, attrs: Record<string, string>, name = ""): boolean {
  const aisle = type ? DEF.get(type)?.aisle : undefined;
  // The law frees plain food, not what a kitchen or factory made of it. "Ripe & ready" and "roasting carrots" are still plain.
  if (type !== "pilchards" && type !== "bread" && aisle !== undefined && COOKED.test(name)) return false;
  if (type === "bread" && /baked squares|toast\b|crumbs|garlic|raisin|banana/i.test(name)) return false;
  if (type === "oil" && /flavoured|infused|olive/i.test(name)) return false;
  if (type === "pads" && /\bpant(?:y|ies)\b(?! ?liner)|underwear/i.test(name)) return false;
  if (type === "bread") return attrs.breadColour === "brown" || attrs.breadColour === "whole-wheat";
  if (type === "flour") return ["cake", "white-bread", "brown"].includes(attrs.flour ?? "");
  if (type === "oil") return ["sunflower", "canola", "blend", "peanut"].includes(attrs.oil ?? "");
  if ((type === "milk-fresh" || type === "milk-uht") && attrs.lactose === "lactose-free") return false;
  return !!(type && DEF.get(type)?.vat0);
}
const COOKED = /flavoured|\bwith (?:a |lemon|garlic|herb|butter|cinnamon|quinoa|red quinoa|rosemary)|\bcooked\b|\bbrine\b|\bpoppers\b|\bkit\b|\bcreamy\b|\bcreamed\b|\bmash\b(?! ?(?:&|and) ?bake)|\bbaked\b|\bdried (?!red|sugar|beans?|peas?|lentils?|butter|speckled|split|small|white|black|kidney|chick)|soup mix|\bpot o'? ?gold\b|\bkoo\b/i;
/** The "same kind" key: type plus the attributes that matter. "?" marks one the title does not mention. */
export function kindKey(type: string, attrs: Record<string, string>): string {
  return [type, ...(DEF.get(type)?.keyAttrs ?? []).map((k) => `${k}=${attrs[k] ?? "?"}`)].join("|");
}
