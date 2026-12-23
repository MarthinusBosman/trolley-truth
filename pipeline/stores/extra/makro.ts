/**
 * Makro: the public category pages (/<name>/pr?sid=<list>&page=N), 40 products each. The page carries its own data as
 * JSON (window.__INITIAL_STATE__), so nothing is read from the layout. robots.txt allows these paths; search,
 * seller and offer pages are off limits and never used. Only products sold by Makro itself are kept: the site is also
 * a marketplace, and other sellers' prices are not Makro's prices.
 */
import { type Adapter, cents, SKIP_CATEGORY, squash, type StoreItem } from "../adapter.ts";
import { BadAnswer } from "../http.ts";
import lists from "./makro-lists.json";

const HOME = "https://www.makro.co.za";
const MAKRO_SELLER = "155410923f68483e";
const PAGE_SIZE = 40;
/** The site shows no products past page 50, so no list may be longer than this. */
const LAST_PAGE = 50;

type Json = Record<string, any>;

/** Reads one JSON object starting at `start`, ignoring whatever script follows it. */
function objectAt(text: string, start: number): Json {
  let depth = 0;
  let quoted = false;
  for (let i = start; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === "\\") i++;
      else if (c === '"') quoted = false;
    } else if (c === '"') quoted = true;
    else if (c === "{") depth++;
    else if (c === "}" && --depth === 0) return JSON.parse(text.slice(start, i + 1));
  }
  throw new BadAnswer("Makro: the page data is cut off");
}

function cards(node: unknown, found: Json[] = []): Json[] {
  if (Array.isArray(node)) for (const child of node) cards(child, found);
  else if (node && typeof node === "object") {
    const card = node as Json;
    if (card.productInfo?.value?.pricing && card.productInfo.value.titles) found.push(card.productInfo);
    else for (const child of Object.values(card)) cards(child, found);
  }
  return found;
}

/** Every weight or volume in a text, in g or ml: the unit and the whole pack ("6 x 1 L" -> 1000 and 6000). */
function amounts(text: string): Set<number> {
  const found = new Set<number>();
  for (const [, packs, count, number, unit] of text.matchAll(/(?:(\d+)\s?x\s?)?(?:(\d+)\s?x\s?)?(\d+(?:[.,]\d+)?)\s?(kg|g|ml|l)\b/gi)) {
    const one = Number(number!.replace(",", ".")) * (/^(kg|l)$/i.test(unit!) ? 1000 : 1);
    found.add(one);
    found.add(one * Number(packs ?? 1) * Number(count ?? 1));
  }
  return found;
}
/** Shops sell up to 50 kg in one go; "288 x 100 g" for a box of sweets priced as 24 is a typing error. */
const MOST = 50_000;
/** True when the store's own size field can't be trusted: it disagrees with the title, or it is impossibly large. */
export function doubtfulSize(title: string, size: string): boolean {
  const inTitle = amounts(title);
  const inSize = amounts(size);
  if ([...inSize].some((n) => n > MOST)) return true;
  return inTitle.size > 0 && inSize.size > 0 && ![...inTitle].some((n) => inSize.has(n));
}

function toItem(info: Json): StoreItem | null {
  const value = info.value;
  if (info.action?.tracking?.sellerId !== MAKRO_SELLER) return null;
  const price = cents(value.pricing.finalPrice?.decimalValue);
  const title = squash(value.titles.title ?? "");
  if (!price || !title || !value.id || !value.baseUrl) return null;
  const a = value.analyticsData ?? {};
  const category = [a.superCategory, a.category, a.subCategory].map(squash).filter(Boolean);
  if (category.some((c) => SKIP_CATEGORY.test(c))) return null;
  const size = squash(value.titles.subtitle ?? "") || null;
  if (size && doubtfulSize(title, size)) return null; // better missing than a wrong price per kg
  const was = cents(value.pricing.mrp?.decimalValue);
  const shown = value.availability?.displayState;
  return {
    store: "makro",
    sku: value.id,
    name: size && !title.toLowerCase().includes(size.toLowerCase()) ? `${title} ${size}` : title,
    brand: value.productBrand || value.titles.superTitle || null,
    sizeText: size,
    category,
    price,
    was: was && was > price ? was : null,
    inStock: shown ? shown === "IN_STOCK" : null,
    url: HOME + value.baseUrl,
  };
}

/** `rows` counts every product on the page, also those of other sellers that are left out of `items`. */
export function parseMakro(html: string): { items: StoreItem[]; rows: number; total: number; pages: number } {
  const at = html.indexOf("window.__INITIAL_STATE__");
  if (at < 0) throw new BadAnswer("Makro: no page data");
  const found = cards(objectAt(html, html.indexOf("{", at)));
  const total = Number(html.match(/Showing [\d,]+ – [\d,]+ products of ([\d,]+)/)?.[1]?.replaceAll(",", "") ?? 0);
  if (found.length && !total) throw new BadAnswer("Makro: the page no longer says how many products a list has");
  const items = found.map(toItem).filter((item): item is StoreItem => item !== null);
  return { items, rows: found.length, total, pages: Math.min(LAST_PAGE, Math.ceil(total / PAGE_SIZE)) };
}

export const makro: Adapter = {
  id: "makro",
  name: "Makro",
  units: async () => (lists as [string, string][]).map(([sid, path]) => ({ key: sid, name: path, data: path })),
  page: async (http, unit, page) =>
    parseMakro(await http.text("makro", `${HOME}/${unit.data}/pr?sid=${unit.key}&page=${page + 1}`, { delayMs: 3000, headers: { accept: "text/html" } })),
};
