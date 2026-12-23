/**
 * Woolworths Food: the site's lists come from Constructor.io, and we make the same public call, browsing the whole Food
 * group. Price zone p10 is what the site shows when no suburb is chosen. See docs/STORES.md.
 */
import { barcode, cents, promoText, SKIP_CATEGORY, squash, type Adapter, type StoreItem } from "./adapter.ts";
import { StoreRefused, type Http } from "./http.ts";

const BASE = "https://www.woolworths.co.za";
const FOOD = "cat606520";
const PAGE = 200;
const SKIP = /gift|leash|hamper|coolers?\b|travel mugs/i;
const ALCOHOL = /^(?:red|white|ros[eé]|boxed|sparkling|dessert) wines?$|wine & bubbles|wine bubbles|^spirits$|beer & cider|^(?:gin|vodka|whisky.*|brandy & cognac)$/i;
const BOTTLE = /\b(?:brut|prosecco|spumante|chenin blanc|sauvignon|chardonnay|pinotage|merlot|shiraz|cap classique|ros[eé] wine|wine)\b.*\b(?:750 ?ml|1\.5 l|3 l)\b/i;
let key = "key_tw9hKe0fkfgEf36D";
export const findWooliesKey = (html: string): string | null => /\bkey_[A-Za-z0-9]{10,40}\b/.exec(html)?.[0] ?? null;

const browseUrl = (page: number) => `https://ac.cnstrc.com/browse/group_id/${FOOD}?${new URLSearchParams([
  ["key", key], ["num_results_per_page", String(PAGE)], ["page", String(page + 1)], ["c", "trolleytruth-0.1"], ["fmt_options[groups_max_depth]", "5"],
])}`;

/** Every permanent department ("ncat…") under Food: group id to its path of names. Themed shops ("Christmas") only when asked. */
export function groupPaths(groups: any[], themed = false): Map<string, string[]> {
  const out = new Map<string, string[]>();
  const walk = (g: any, path: string[]) => {
    const here = [...path, squash(g.display_name)];
    out.set(String(g.group_id), here);
    for (const c of g.children ?? []) walk(c, here);
  };
  for (const root of groups ?? []) for (const c of root.children ?? []) if (themed || String(c.group_id).startsWith("ncat")) walk(c, []);
  return out;
}
/** "prod/Food/Pantry/Long-Life-Milk/Name-1-L/_/A-1" to ["Pantry", "Long Life Milk"]. */
const urlPath = (url: string) => (url.split("/_/")[0] ?? "").split("/").slice(2, -1).map((s) => squash(s.replace(/-+/g, " ")));

export function parseWoolies(d: any): StoreItem[] {
  const paths = groupPaths(d?.response?.groups), everywhere = groupPaths(d?.response?.groups, true);
  const out: StoreItem[] = [];
  for (const r of Array.isArray(d?.response?.results) ? d.response.results : []) {
    const x = r?.data;
    const name = squash(x?.description ?? r?.value), sku = String(x?.id ?? ""), url = String(x?.url ?? "").replace(/^\/+/, "");
    const price = cents(x?.p10);
    if (!name || !sku || price == null || !url || x.liquor || (x.prodtype && x.prodtype !== "Food")) continue;
    const known = (x.group_ids ?? []).map((g: string) => paths.get(g)).filter(Boolean) as string[][];
    // A product sits in several departments; the one in its own address comes first, then the most precise.
    const plain = (s: string | undefined) => (s ?? "").toLowerCase().replace(/[^a-z]/g, "");
    const home = plain(urlPath(url)[0]);
    const category = known.sort((a, b) => Number(plain(b[0]) === home) - Number(plain(a[0]) === home) || b.length - a.length)[0] ?? urlPath(url);
    if (category.some((c) => SKIP_CATEGORY.test(c) || SKIP.test(c))) continue;
    // `liquor` is always 0, so wine and spirits are known only by the shelves they are on, or by their name.
    const shelves = [...urlPath(url), ...(x.group_ids ?? []).flatMap((g: string) => everywhere.get(g)?.at(-1) ?? [])];
    const dry = /non[- ]?alcohol|de-?alcohol|alcohol[- ]free|vinegar/i.test(name);
    if (!dry && ((url.startsWith("prod/WCellar/") && !/beverages/i.test(category[0] ?? "")) || shelves.some((c) => ALCOHOL.test(c)) || BOTTLE.test(name))) continue;
    const was = cents(x.p10_wp);
    const info: any[] = Array.isArray(x.product_promo_info) ? x.product_promo_info : [];
    const loyal = new Set(info.filter((i) => String(i.loyalty) === "true").map((i) => squash(i.prd_promomsg)));
    const texts: string[] = [...(Array.isArray(x.promo) ? x.promo : []), ...info.map((i) => i.prd_promomsg)].map(squash).filter(Boolean);
    const label = (t: string) => (loyal.has(t) && !/w\s?rewards/i.test(t) ? `WRewards: ${t}` : t);
    const perKg = /\bper\s*kg\b/i.test(name);
    out.push({
      store: "woolworths", sku, name,
      brand: /^woolies brands$/i.test(x.brand) ? "Woolworths" : !x.brand || /^other brands$/i.test(x.brand) ? null : squash(x.brand),
      sizeText: perKg ? "per kg" : null, category, price, was: was != null && was > price ? was : null, cardPrice: null,
      card: loyal.size ? "wrewards" : null, promo: promoText(texts.map(label)), promoEnds: null, perKg, inStock: null,
      url: `${BASE}/${url}`, barcode: barcode(sku),
    });
  }
  return out;
}

async function browse(http: Http, page: number) {
  const o = { delayMs: 6_000 };
  try { return await http.json("constructor", browseUrl(page), o); } catch (e) {
    if (!(e instanceof StoreRefused) || e.status === 429 || e.status === 503) throw e;
    // The public key may have changed: read it once from a food page, which robots.txt allows.
    const found = findWooliesKey(await http.text("woolworths", `${BASE}/browse/food-south-africa/milk-dairy-eggs/milk`, { ...o, headers: { accept: "text/html" } }));
    if (!found || found === key) throw e;
    key = found;
    return http.json("constructor", browseUrl(page), o);
  }
}

export const woolworths: Adapter = {
  id: "woolworths", name: "Woolworths",
  units: async () => [{ key: FOOD, name: "Food" }],
  async page(http, _unit, page) {
    const d = await browse(http, page);
    if (!Array.isArray(d?.response?.results)) throw new Error("Woolworths' answer has changed shape");
    const total = d.response.total_num_results;
    return { items: parseWoolies(d), rows: d.response.results.length, total, pages: Math.ceil(total / PAGE) };
  },
};
