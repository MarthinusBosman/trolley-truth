/**
 * Pick n Pay: the product search its own website uses, one category at a time. See docs/STORES.md.
 * robots.txt: 1 request per 10 s, visits between 04:00 and 08:45 UTC only (enforced in http.ts).
 */
import type { CardId } from "../../shared/types.ts";
import { cents, lower, promoText, lastDayOf, SKIP_CATEGORY, squash, type Adapter, type PageResult, type StoreItem, type Unit } from "./adapter.ts";

const BASE = "https://www.pnp.co.za";
const STORE_CODE = "WC44";
const PAGE = 100;
const FIELDS = "products(code,name,url,price(FULL),potentialPromotions(FULL),averageWeight,quantityType,defaultUnitOfMeasure,stock(FULL),categories(code,name)),pagination(DEFAULT)";
const HTTP = { method: "POST" as const, body: "{}", delayMs: 10_000 };
const SKIP_TOP = /liquor|outdoor|diy|toys|electronic|applian|clothing|stationery|gift|kitchenware|home ?ware|furniture|garden|sport|party supplies|automotive|tech|audio|cellular|flowers|office/i;

const searchUrl = (query: string, page: number, size: number, fields: string) =>
  `${BASE}/pnphybris/v2/pnp-spa/products/search?${new URLSearchParams({ query, pageSize: String(size), currentPage: String(page), storeCode: STORE_CODE, fields })}`;

export const pnpSlug = (name: string) => name.toLowerCase().replace(/[^a-z]+/g, "-");
/** categories.json rows ({n: name, c: count, q: query}) to the lists we read. */
export const pnpUnits = (cats: { n: string; c: number; q: string }[]): Unit[] =>
  cats.filter((c) => c.c > 0 && !SKIP_TOP.test(c.n)).map((c) => ({ key: pnpSlug(c.n), name: c.n, data: { q: c.q, count: c.c } }));

/** "/All-Products/Food-Cupboard/Jam%2C-Honey/jam-300g/p/123_EA" to ["Food Cupboard", "Jam, Honey"]. */
function pathOf(url: string): string[] {
  let parts = url.split("?")[0]!.split("/").filter(Boolean);
  const p = parts.lastIndexOf("p");
  if (p > 0) parts = parts.slice(0, p - 1);
  return parts.filter((x) => x !== "All-Products").map((x) => { try { x = decodeURIComponent(x); } catch { /* keep */ } return squash(x.replace(/-+/g, " ")); });
}

function offer(x: any, shelf: number): { text: string; card: CardId | null; one: number | null } | null {
  const text = squash(x?.promotionTextMessage ?? x?.description);
  if (!text) return null;
  const club = /^coffee club:/i.test(text);
  const card: CardId | null = club ? "coffee-club" : x.promotionDisplayType === "SMART_SHOPPER" ? "smart-shopper" : null;
  const plain = text.replace(/^coffee club:\s*/i, "").replace(/\s*\(smart price\)\s*$/i, "");
  // Only a price for ONE counts here: "R36.99", "1 For R139.99", "Save 10%". Multi-buys and combos stay text.
  const rand = /^(?:1 for )?r\s?(\d+(?:\.\d{1,2})?)$/i.exec(plain), pct = /^save (\d{1,2})%$/i.exec(plain);
  const one = rand ? cents(rand[1]) : pct ? shelf * (1 - Number(pct[1]) / 100) : null;
  return { text: card === "smart-shopper" ? `Smart Shopper: ${text}` : text, card, one: lower(one, shelf) };
}

export function parsePnp(d: any): StoreItem[] {
  const out: StoreItem[] = [];
  for (const p of Array.isArray(d?.products) ? d.products : []) {
    const name = squash(p?.name), sku = String(p?.code ?? ""), url = String(p?.url ?? "");
    let price = cents(p?.price?.value);
    if (!name || !sku || price == null || !url.startsWith("/")) continue;
    const category = pathOf(url);
    if (category.some((c) => SKIP_CATEGORY.test(c))) continue;
    const old = cents(p.price.oldPrice);
    let was = old != null && old > price ? old : null;
    const offers = (Array.isArray(p.potentialPromotions) ? p.potentialPromotions : []).map((x: any) => {
      const o = offer(x, price!);
      return o && { ...o, ends: lastDayOf(x.endDate) };
    }).filter(Boolean) as { text: string; card: CardId | null; one: number | null; ends: string | null }[];
    const best = (l: typeof offers) => l.filter((o) => o.one != null).sort((a, b) => a.one! - b.one!)[0];
    const open = best(offers.filter((o) => !o.card)), carded = best(offers.filter((o) => o.card));
    if (open) { was ??= price; price = open.one!; }
    const cardPrice = carded && carded.one! < price ? carded.one : null;
    const main = (cardPrice != null ? carded : open) ?? offers[0];
    const perKg = /_KGM?$/.test(sku) || /\/\s*kg\b/i.test(String(p.price.formattedValue ?? ""));
    out.push({
      store: "pnp", sku, name, brand: null, sizeText: perKg ? "per kg" : null, category, price, was, cardPrice,
      card: cardPrice != null ? carded!.card : offers.find((o) => o.card)?.card ?? null,
      promo: promoText(offers.map((o) => o.text)), promoEnds: main?.ends ?? null, perKg,
      inStock: p.stock?.stockLevelStatus ? p.stock.stockLevelStatus !== "outOfStock" : null, url: BASE + url,
    });
  }
  return out;
}

export const pnpPage = (d: any): PageResult => {
  if (!Array.isArray(d?.products) || !d.pagination) throw new Error("Pick n Pay's answer has changed shape");
  return { items: parsePnp(d), rows: d.products.length, total: d.pagination.totalResults, pages: d.pagination.totalPages };
};

export const pnp: Adapter = {
  id: "pnp", name: "Pick n Pay",
  async units(http) {
    const d = await http.json("pnp", searchUrl("", 0, 1, "pagination(DEFAULT),facets(FULL)"), HTTP);
    const values = d?.facets?.find((f: any) => f.name === "category")?.values;
    if (!Array.isArray(values) || !values.length) throw new Error("Pick n Pay's category list has changed shape");
    return pnpUnits(values.map((v: any) => ({ n: v.name, c: v.count, q: v.query.query.value.replace(":relevance:", ":relevance:allCategories:pnpbase:") })));
  },
  async page(http, unit, page) { return pnpPage(await http.json("pnp", searchUrl(unit.data.q, page, PAGE, FIELDS), HTTP)); },
};
