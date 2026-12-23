/**
 * Dis-Chem: the site's search box is Klevu, and we make the same public call, one product group at a time.
 * `price` is the regular price and `salePrice` what the product page charges now. See docs/STORES.md.
 */
import { barcode, cents, SKIP_CATEGORY, squash, titleCase, type Adapter, type StoreItem } from "./adapter.ts";
import { StoreRefused, type Http } from "./http.ts";

const BASE = "https://www.dischem.co.za";
const PAGE = 100; // Klevu never sends more
let key = "klevu-15264750100467933", host = "eucs7.ksearchnet.com";
export const findKlevuKey = (html: string): string | null => /klevu_apiKey\s*=\s*['"](klevu-\d{6,30})['"]/.exec(html)?.[1] ?? null;

/** Dis-Chem's own product groups that we keep. */
const GROUPS = [
  "nutritional foods", "confectionary", "baby foods", "baby feeding", "diapers", "wipes", "toiletries", "baby unscheduled products", "household", "paper",
  "laundry hygiene", "home fragrance", "bath care", "body care", "bath and body", "oral care", "deodorants", "shaving", "hair care", "intimate care",
  "incontinence", "footcare", "healthcare", "otc medicines", "first aid", "vitamins / herbal",
];
const SKIP_NAME = /\b(brace|stockings?|syringe|inhaler|nebuli[sz]er|kinesiology|splint|crutch|catheter|straightener|hair ?dryer|clipper|trimmer|wheelchair|suture|cannula|needles?)\b/i;

export const klevuBody = (group: string, offset: number) => JSON.stringify({
  context: { apiKeys: [key] },
  recordQueries: [{
    id: "productSearch", typeOfRequest: "SEARCH",
    settings: { query: { term: "*" }, typeOfRecords: ["KLEVU_PRODUCT"], limit: PAGE, offset, sort: "NAME_ASC" },
    filters: { applyFilters: { filters: [{ key: "product_bmc_cat_descr", values: [group] }] } },
  }],
});

/** The current shop path in Klevu's joined list of every shelf and campaign the product is in. */
export function klevuPath(joined: string, group: string): string[] {
  const paths = joined.replace(/@ku@.*$/, "").split(";;").map((p) => p.split(";").map(squash).filter(Boolean))
    .filter((p) => p[0] === "Shop" && p.length > 1 && !/( old|^brands a-z)$/i.test(p[1]!)).map((p) => p.slice(1));
  return paths.sort((a, b) => b.length - a.length)[0] ?? [titleCase(group === "confectionary" ? "confectionery" : group)];
}

export function parseDischem(d: any): StoreItem[] {
  const q = d?.queryResults?.[0];
  const out: StoreItem[] = [];
  for (const r of Array.isArray(q?.records) ? q.records : []) {
    const name = squash(String(r?.name ?? "").replace(/[\\"]+/g, " ")), sku = String(r?.id ?? ""), url = String(r?.url ?? "");
    const regular = cents(r?.price), price = cents(r?.salePrice) ?? regular;
    if (!name || !sku || price == null || !url.startsWith(`${BASE}/`) || (r.currency && r.currency !== "ZAR") || SKIP_NAME.test(name)) continue;
    const category = klevuPath(String(r.klevu_category ?? ""), String(r.product_bmc_cat_descr ?? ""));
    if (category.some((c) => SKIP_CATEGORY.test(c))) continue;
    const size = squash(r.product_size);
    out.push({
      store: "dischem", sku, name, brand: r.product_brand ? titleCase(squash(r.product_brand)) : null,
      sizeText: /\d\s*(ml|l|g|kg|'?s)$/i.test(size) ? size : null, category, price, was: regular != null && regular > price ? regular : null,
      cardPrice: null, card: null, promo: null, promoEnds: null, perKg: false, inStock: r.inStock ? r.inStock === "yes" : null, url,
      barcode: barcode(/[_/](\d{8,14})[_.]/.exec(String(r.imageUrl ?? ""))?.[1]),
    });
  }
  return out;
}

const good = (d: any) => Array.isArray(d?.queryResults?.[0]?.records);
async function search(http: Http, group: string, offset: number): Promise<any> {
  const call = () => http.json("klevu", `https://${host}/cs/v2/search`, { method: "POST", body: klevuBody(group, offset), delayMs: 6_000 });
  let refused: unknown;
  try { const d = await call(); if (good(d)) return d; } catch (e) {
    if (!(e instanceof StoreRefused) || e.status === 429 || e.status === 503) throw e;
    refused = e;
  }
  // The public key may have changed: read it once from the home page, which robots.txt allows.
  const found = findKlevuKey(await http.text("dischem", `${BASE}/`, { delayMs: 3_000, headers: { accept: "text/html" } }));
  if (!found || found === key) throw refused ?? new Error("Dis-Chem's answer has changed shape");
  key = found;
  const d = await call();
  if (!good(d)) throw new Error("Dis-Chem's answer has changed shape");
  return d;
}

export const dischem: Adapter = {
  id: "dischem", name: "Dis-Chem",
  units: async () => GROUPS.map((g) => ({ key: g, name: g })),
  async page(http, unit, page) {
    const d = await search(http, unit.key, page * PAGE);
    const q = d.queryResults[0], total = q.meta?.totalResultsFound ?? q.records.length;
    return { items: parseDischem(d), rows: q.records.length, total, pages: Math.ceil(total / PAGE) };
  },
};
