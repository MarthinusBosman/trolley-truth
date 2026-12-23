/**
 * Reads the kind of product from its title and the shop's own category, by rules only. Pure: no database, no Haiku.
 *
 * Every name of every type is looked for in the title. In "Koo Baked Beans in Tomato Sauce 400g" both baked beans and tomato
 * sauce are found; what comes after "in", "with" or before "flavoured" counts for little, later words count for more, and the
 * shop's category breaks ties. A type is only certain when it is well ahead of the next one.
 */
import { AISLES } from "../../shared/taxonomy/aisles.ts";
import { DEF, DEFS, type TypeDef } from "../../shared/taxonomy.ts";
import { fold, foldAll, Phrases, words } from "../../shared/words.ts";

type Hit = { slug: string; w: number };
const TITLE = new Phrases<Hit>(), NOT = new Phrases<string>(), CAT = new Phrases<Hit>();
for (const d of DEFS) {
  for (const n of d.names) { TITLE.add(n, { slug: d.slug, w: 1 }); CAT.add(n, { slug: d.slug, w: 1 }); }
  CAT.add(d.name, { slug: d.slug, w: 1.2 });
  for (const n of d.broad) { TITLE.add(n, { slug: d.slug, w: 0.35 }); CAT.add(n, { slug: d.slug, w: 0.6 }); }
  for (const n of d.hints) TITLE.add(n, { slug: d.slug, w: 0.7 });
  for (const n of d.not) NOT.add(n, d.slug);
}
/** What follows these words describes the product but is not it. */
const AFTER = new Set(["in", "with", "for", "from", "of", "on", "to", "without", "plus", "free"]);
const FLAVOUR = new Set(["flavour", "flavoured", "scented", "fragranced", "infused", "fragrance", "scent", "style", "taste", "aroma"]);

/** Words in a shop's top categories -> aisles that can be right. The first match wins; none means anything goes. */
const TOP: [RegExp, string[]][] = [
  [/fruit|vegetable|\bveg\b|salad/, ["Fruit & vegetables"]],
  [/braai essentials/, ["Household & paper"]],
  [/pet|dog|cat food/, ["Pets"]],
  [/\bbaby|\bmom/, ["Baby", "Health", "Toiletries"]],
  [/frozen/, ["Frozen", "Meat, chicken & fish"]],
  [/milk.*dairy|dairy.*egg/, ["Dairy & eggs", "Cold drinks", "Deli & ready meals"]],
  [/baker/, ["Bakery", "Snacks & sweets", "Breakfast & spreads"]],
  [/meat|poultry|fish|butcher|seafood/, ["Meat, chicken & fish", "Deli & ready meals", "Frozen"]],
  [/deli|ready meal|food to go|party/, ["Deli & ready meals", "Bakery", "Fruit & vegetables", "Snacks & sweets"]],
  [/coffee|\btea\b|hot drink/, ["Tea & coffee", "Dairy & eggs"]],
  [/beverage|drink|juice/, ["Cold drinks", "Dairy & eggs", "Tea & coffee"]],
  [/sweet|chocolate|snack|confection/, ["Snacks & sweets", "Breakfast & spreads"]],
  [/food cupboard|pantry|\bfood\b|healthy living/, ["Food cupboard", "Oils, sauces & spices", "Breakfast & spreads", "Snacks & sweets", "Cold drinks", "Tea & coffee", "Dairy & eggs", "Health", "Baby"]],
  [/health|medicine|first aid|pharmacy|otc/, ["Health", "Toiletries", "Baby"]],
  [/toiletr|personal care|beauty|hair|bath|body|men's|skincare|cosmetic/, ["Toiletries", "Health", "Baby"]],
  [/clean|household|home|laundry/, ["Cleaning & laundry", "Household & paper", "Food cupboard"]],
];
/** Whole categories we don't compare: wine and beer, toys, clothes, tools. */
const NOT_GROCERY = /liquor|\bwines?\b|\bbeers?\b|spirits|whisk|brandy|cider|toys?\b|games|clothing|\bfashion|stationery|electronic|appliance|outdoor|\bdiy\b|garden|flowers|plants|office|furniture|bedding|luggage|books|\bparty\b.*(?:decor|supplies)|cookware|crockery|bakeware|kitchenware|tableware|home & appliances|gift card|cigarette|tobacco|vape|automotive|\bcar care|camping|hardware/i;
const ALCOHOL = /\b(wine|merlot|shiraz|pinotage|chardonnay|sauvignon|chenin|cabernet|brandy|whisky|whiskey|vodka|\bgin\b|\brum\b|tequila|lager|beer|cider|brut|champagne|prosecco|liqueur|moscato|merlot|ros[eé] wine|cap classique|blanc|port\b.*750)\b/i;
const ALCOHOL_OK = /non.?alcoholic|alcohol.?free|de.?alcoholi|0\.0|0% alc|zero alcohol|vinegar|ginger beer|root beer|gummies|gums|marinade|sauce|bitters?|butter|chips|flavour|glass|deodorant|spray|eau|perfume|shampoo|conditioner|cake|pudding|truffles?|chocolate|malt drink|biltong|candle|soap|wash|scent|raisin/i;

export interface TypeRead {
  type: string | null; grocery: boolean;
  /** 0-1: how far ahead of the next type, and whether the shop's category agrees. */
  confidence: number;
  /** Best few, for Haiku and for tests. */
  candidates: string[];
  /** Aisles that fit the shop's category; empty when it does not say. */
  aisles: string[];
  /** Folded title words used up by the type's name. */
  used: Set<string>;
}

const catCache = new Map<string, { slugs: Map<string, number>; aisles: string[] | null; out: boolean }>();
function readCategory(category: string[]) {
  const key = category.join(">");
  let c = catCache.get(key);
  if (c) return c;
  const slugs = new Map<string, number>();
  category.forEach((seg, i) => {
    const depth = (i + 1) / category.length; // the narrowest name says the most
    for (const h of CAT.find(foldAll(seg))) slugs.set(h.value.slug, Math.max(slugs.get(h.value.slug) ?? 0, h.value.w * depth * (h.len > 1 ? 1.2 : 1)));
  });
  let aisles: string[] | null = null;
  const low = category.map((x) => x.toLowerCase());
  for (const [re, a] of TOP) if (re.test(low[0] ?? "")) { aisles = a; break; }
  c = { slugs, aisles, out: NOT_GROCERY.test(key.replace(/[,&]/g, " ")) };
  catCache.set(key, c);
  return c;
}

export function readType(name: string, category: string[] = [], learned?: (cat: string) => Map<string, number> | undefined): TypeRead {
  const ws = foldAll(name.replace(/\([^)]*\)/g, " ")), cat = readCategory(category);
  const text = ws.filter((w) => !/^\d/.test(w) || w === "2%" || w === "100%" || w === "0.0" || w === "2");
  const cut = text.findIndex((w, i) => i > 0 && AFTER.has(w));
  const score = new Map<string, { s: number; used: string[] }>();
  const hits = TITLE.find(text);
  for (const h of hits) {
    // A hit inside a longer one of another type is not a hit ("milk" in "coconut milk").
    if (hits.some((o) => o.len > h.len && o.at <= h.at && o.at + o.len >= h.at + h.len && o.value.slug !== h.value.slug && o.value.w >= 0.7 && h.value.w >= 0)) { if (!hits.some((o) => o.value.slug === h.value.slug && o.len > h.len)) continue; }
    let s = h.value.w * (1 + 0.55 * (h.len - 1));
    s += 0.35 * h.value.w * ((h.at + h.len) / text.length);
    if (cut > 0 && h.at > cut) s *= 0.45;
    const next = text[h.at + h.len];
    if (next && FLAVOUR.has(next)) s *= 0.25;
    const d = DEF.get(h.value.slug)!;
    if (d.weak && !(cat.slugs.has(d.slug) || cat.aisles?.includes(d.aisle))) s *= 0.3;
    const old = score.get(h.value.slug);
    if (!old || old.s < s) score.set(h.value.slug, { s, used: text.slice(h.at, h.at + h.len) });
  }
  for (const h of NOT.find(text)) { const x = score.get(h.value); if (x && !(h.len === 1 && x.used.includes(text[h.at]!))) x.s *= cut > 0 && h.at > cut ? 0.6 : 0.3; }
  const prior = learned?.(category.join(">"));
  // A category that names one kind is enough on its own ("Sanitary Pads"), just less certain.
  for (const [slug, w] of cat.slugs) { const x = score.get(slug); if (x) x.s += 0.6 * w; else score.set(slug, { s: 0.45 * w, used: [] }); }
  if (prior) for (const [slug, p] of prior) { const x = score.get(slug); if (x) x.s += 0.9 * p; else if (p > 0.3) score.set(slug, { s: 0.7 * p, used: [] }); }
  for (const [slug, x] of score) if (cat.aisles && !cat.aisles.includes(AISLES[slug]!) && !cat.slugs.has(slug)) x.s *= 0.7;

  const best = [...score].sort((a, b) => b[1].s - a[1].s || a[0].localeCompare(b[0]));
  const candidates = best.slice(0, 5).filter((x) => x[1].s > 0.15).map((x) => x[0]);
  const alcohol = ALCOHOL.test(name) && !ALCOHOL_OK.test(name) && !/tea|coffee|baby|toiletr|hair|personal/i.test(category.join(" "));
  const [top, second] = best;
  if (alcohol || (cat.out && !(top && top[1].s > 1.6 && top[1].used.length))) return { type: null, grocery: false, confidence: alcohol || !top ? 0.9 : 0.7, candidates, aisles: cat.aisles ?? [], used: new Set() };
  if (!top || top[1].s < 0.4) return { type: null, grocery: true, confidence: 0, candidates, aisles: cat.aisles ?? [], used: new Set() };
  const lead = top[1].s - (second?.[1].s ?? 0), backed = (cat.slugs.get(top[0]) ?? 0) > 0 || (prior?.get(top[0]) ?? 0) > 0.3;
  let c = Math.min(1, 0.35 + 0.35 * Math.min(1, lead / 0.8) + 0.2 * Math.min(1, top[1].s / 1.5) + (backed ? 0.15 : 0));
  if (!top[1].used.length) c = Math.min(c, 0.55);
  return { type: top[0], grocery: true, confidence: Math.round(c * 100) / 100, candidates, aisles: cat.aisles ?? [], used: new Set(top[1].used) };
}

// ------------------------------------------------------------------ attributes

type AttrHit = { attr: string; value: string };
const attrBook = new Map<string, Phrases<AttrHit>>();
function attrPhrases(d: TypeDef): Phrases<AttrHit> {
  let p = attrBook.get(d.slug);
  if (p) return p;
  p = new Phrases();
  for (const [attr, a] of Object.entries(d.attrs)) for (const value of a.values) for (const w of new Set([value.replace(/-/g, " "), ...(a.words?.[value] ?? [])])) p.add(w, { attr, value });
  attrBook.set(d.slug, p);
  return p;
}
/** Attributes the title states, and the folded words that stated them. Longer phrases win; two equal claims cancel out. */
export function readAttrs(d: TypeDef, name: string, category: string[] = []): { attrs: Record<string, string>; used: Set<string>; clash: string[] } {
  const attrs: Record<string, string> = {}, used = new Set<string>(), clash: string[] = [];
  const text = foldAll(name), book = attrPhrases(d);
  const pick = (hits: { at: number; len: number; value: AttrHit }[], src: string[]) => {
    const by = new Map<string, typeof hits>();
    for (const h of hits) {
      const next = src[h.at + h.len];
      if (next && FLAVOUR.has(next) && !["flavour", "kind", "taste"].includes(h.value.attr)) continue;
      by.set(h.value.attr, [...(by.get(h.value.attr) ?? []), h]);
    }
    for (const [attr, hs] of by) {
      if (attrs[attr]) continue;
      const len = Math.max(...hs.map((h) => h.len)), top = hs.filter((h) => h.len === len), values = [...new Set(top.map((h) => h.value.value))];
      if (values.length > 1) { clash.push(attr); if (src !== text) continue; }
      if (values.length > 1 && !["kind", "flavour", "fruit", "nut"].includes(attr)) continue;
      attrs[attr] = top[0]!.value.value;
      if (src === text) for (const h of hs) for (const w of src.slice(h.at, h.at + h.len)) used.add(w);
    }
  };
  pick(book.find(text), text);
  for (const seg of [...category].reverse().slice(0, 2)) { const t = foldAll(seg); if (t.length <= 5) pick(book.find(t), t); }
  return { attrs, used, clash: clash.filter((a) => !attrs[a] || values2(a)) };
}
const values2 = (a: string) => ["kind", "flavour", "fruit", "nut"].includes(a);
export { fold, words };
