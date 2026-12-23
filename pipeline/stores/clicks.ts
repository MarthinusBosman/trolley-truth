/**
 * Clicks: the site's lists come from Algolia, and we make the same public call. One query returns at most 1 000 rows,
 * so we read one category at a time and split any that is larger. See docs/STORES.md.
 */
import { cents, lower, promoText, SKIP_CATEGORY, squash, type Adapter, type StoreItem, type Unit } from "./adapter.ts";
import { StoreRefused, type Http } from "./http.ts";

const BASE = "https://clicks.co.za";
const SCRIPT = `${BASE}/_ui/desktop/theme-blue/clicks/algoliaCombined.js`;
const MAX = 1000;
let app = "J5E3VS7IJ5", key = "339c48918d5a751520a0f65b756c8a02";
export function findClicksKey(js: string): { app: string; key: string } | null {
  const m = /algoliasearch[\w$.()]*\(\s*\\?['"]([A-Z0-9]{8,12})\\?['"]\s*,\s*\\?['"]([a-f0-9]{32})\\?['"]\s*\)/.exec(js);
  return m ? { app: m[1]!, key: m[2]! } : null;
}

/** Categories we read. Beauty is only read for shampoo and conditioner, which Clicks files there; electrical, entertainment and gifts are left out altogether. */
const KEEP: RegExp[] = [
  /^Toiletries > /, /^Men > /,
  /^Mom & Baby > (Feeding|Food|Bath|Nappies|Baby Health)/,
  /^Home > (Food Cupboard|Cleaning|Laundry|Paper|Batteries|Candles|Clothing & Shoe Care)/,
  /^Beauty > Hair$/, /^Beauty > Hair > (Shampoo|Conditioner|Medicated)( > |$)/,
  /^Health and Pharmacy >\s+(Vitamins and Supplements|Health Food|First Aid|OTC Medication|Digestive Health|Coughs|Pain Relief|Baby and Child Health|Allergy medication|Condoms|Mouthcare)/,
];
/** Always read shelf by shelf: we want two of its shelves, not brushes and hair dryers. */
const HAIR = "Beauty > Hair";
export const keepClicks = (path: string) => KEEP.some((k) => k.test(path));
const SKIP = /gift set|footwear|electric toothbrush|orthop|supports and dressings|styling tools|aftershave/i;

const params = (p: Record<string, string>) => JSON.stringify({ params: new URLSearchParams({ query: "", attributesToHighlight: "[]", ...p }).toString() });

async function query(http: Http, p: Record<string, string>): Promise<any> {
  const call = () => http.json("algolia", `https://${app.toLowerCase()}-dsn.algolia.net/1/indexes/Prod_ProductIndex/query`, {
    method: "POST", body: params(p), delayMs: 6_000, headers: { "x-algolia-application-id": app, "x-algolia-api-key": key },
  });
  try { return await call(); } catch (e) {
    if (!(e instanceof StoreRefused) || e.status === 429 || e.status === 503) throw e;
    // The public search key may have changed: read it once from the site's own script (inside visiting hours only).
    const found = findClicksKey(await http.text("clicks", SCRIPT, { delayMs: 10_000, headers: { accept: "*/*" } }));
    if (!found || (found.key === key && found.app === app)) throw e;
    ({ app, key } = found);
    return call();
  }
}

const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
/** "… Valid until 28 December 2026" to 2026-12-28. */
export function validUntil(text: string): string | null {
  const m = /valid until (\d{1,2}) ([a-z]+) (\d{4})/i.exec(text);
  const month = m ? MONTHS.indexOf(m[2]!.toLowerCase()) + 1 : 0;
  return month ? `${m![3]}-${String(month).padStart(2, "0")}-${m![1]!.padStart(2, "0")}` : null;
}

/** Deepest category the product has, without the "(Glossary: …)" notes. */
function deepest(c: any): string[] {
  for (const l of ["lvl3", "lvl2", "lvl1", "lvl0"]) {
    const v: string[] = Array.isArray(c?.[l]) ? c[l] : [];
    const pick = v.find(keepClicks) ?? v[0];
    if (pick) return pick.split(" > ").map((s) => squash(s.replace(/\(Glossary\s*:[^)]*\)?/gi, "")));
  }
  return [];
}

export function parseClicks(d: any): StoreItem[] {
  const out: StoreItem[] = [];
  for (const h of Array.isArray(d?.hits) ? d.hits : []) {
    const name = squash(h?.brandWithProductName ?? h?.productName), sku = String(h?.objectID ?? "");
    const shelf = cents(h?.price);
    if (!name || !sku || shelf == null || typeof h.productUrl !== "string") continue;
    const category = deepest(h.categories);
    if (category.some((c) => SKIP_CATEGORY.test(c) || SKIP.test(c))) continue;
    // The price after a deal on one: what the product page shows as "On promo R26.39".
    const applied = lower(cents(h.promoWithAppliedGrossPriceValue), shelf);
    const promos: string[] = (Array.isArray(h.promoDescriptions) ? h.promoDescriptions : []).filter((x: unknown) => typeof x === "string");
    const code = String(h.promoPrimaryCode ?? "");
    const main = promos.find((x) => code && x.includes(`~${code}`)) ?? promos[0] ?? "";
    // Some of those deals are for ClubCard members only; then the shelf price is what everyone else pays.
    const member = /club\s?card/i.test(main);
    const deal = member ? null : applied;
    out.push({
      store: "clicks", sku, name, brand: squash(h.brandName) || null, sizeText: null, category,
      price: deal ?? shelf, was: deal != null ? shelf : null, cardPrice: member ? applied : null, card: member ? "clubcard" : null,
      promo: promoText([main, ...promos].map((x) => x.split("~")[0]!.replace(/\.?\s*valid until \d.*$/i, ""))),
      promoEnds: validUntil(main), perKg: false, inStock: typeof h.inStockFlag === "boolean" ? h.inStockFlag : null,
      url: new URL(h.productUrl, BASE).href,
    });
  }
  return out;
}

/** Facet counts to lists of at most 1 000 products each. */
export function clicksUnits(facets: any): Unit[] {
  const l1: Record<string, number> = facets?.["categories.lvl1"] ?? {}, l2: Record<string, number> = facets?.["categories.lvl2"] ?? {};
  const units: Unit[] = [];
  for (const [path, n] of Object.entries(l1)) {
    if (!keepClicks(path)) continue;
    if (n <= MAX && path !== HAIR) units.push({ key: path, name: path, data: { level: 1 } });
    else for (const sub of Object.keys(l2)) if (sub.startsWith(`${path} > `) && keepClicks(sub)) units.push({ key: sub, name: sub, data: { level: 2 } });
  }
  return units;
}

export const clicks: Adapter = {
  id: "clicks", name: "Clicks",
  async units(http) {
    const d = await query(http, { hitsPerPage: "0", facets: JSON.stringify(["categories.lvl1", "categories.lvl2"]), maxValuesPerFacet: "1000" });
    const units = clicksUnits(d?.facets);
    if (!units.length) throw new Error("Clicks' category list has changed shape");
    return units;
  },
  async page(http, unit, page) {
    const d = await query(http, {
      hitsPerPage: String(MAX), page: String(page), filters: `categories.lvl${unit.data.level}:"${unit.key.replace(/(["\\])/g, "\\$1")}"`,
      attributesToRetrieve: JSON.stringify(["objectID", "brandWithProductName", "productName", "brandName", "price", "promoWithAppliedGrossPriceValue", "promoDescriptions", "promoPrimaryCode", "productUrl", "inStockFlag", "categories"]),
    });
    if (!Array.isArray(d?.hits)) throw new Error("Clicks' answer has changed shape");
    return { items: parseClicks(d), rows: d.hits.length, total: d.nbHits, pages: d.nbPages };
  },
};
