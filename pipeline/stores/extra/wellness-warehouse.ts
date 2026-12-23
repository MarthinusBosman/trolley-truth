/**
 * Wellness Warehouse: the shop's public product list as JSON (/collections/all/products.json), 250 products a page,
 * about 20 pages. robots.txt allows /collections/. Only the food aisles are kept, not supplements or beauty.
 */
import { type Adapter, cents, squash, type StoreItem } from "../adapter.ts";
import { BadAnswer } from "../http.ts";

const HOME = "https://wellnesswarehouse.com";
const PAGE_SIZE = 250;
const FOOD = new Set(["food_&_pantry", "real_foods", "chilled_&_frozen", "fresh_foods"]);
/** Shopify's own words for "there is no choice to make here". */
const NO_CHOICE = /^(default title|n\/a|na)$/i;

interface Variant { id: number; title: string; sku?: string; price: string; compare_at_price: string | null; available?: boolean }
interface Product { title: string; handle: string; vendor?: string; product_type?: string; tags: string[]; variants: Variant[] }

/** A size on its own or at the end of a name: "500g", "1lt", "20s", "Organic 1kg". */
const SIZE = /(?:\d+\s?x\s?)?\d+(?:[.,]\d+)?\s?(?:kg|g|ml|lt|l|'?s)\b/i;
const SIZE_AT_END = new RegExp(`\\s+${SIZE.source}\\s*$`, "i");
const weight = (text: string | null | undefined): string | null => {
  const m = text?.match(/(?:(\d+)\s?x\s?)?(\d+(?:[.,]\d+)?)\s?(kg|g|ml|lt|l)\b/i);
  if (!m) return null;
  const unit = m[3]!.toLowerCase();
  const big = unit !== "g" && unit !== "ml";
  return `${Number(m[1] ?? 1) * Number(m[2]!.replace(",", ".")) * (big ? 1000 : 1)}${unit.endsWith("g") ? "g" : "ml"}`;
};

const tagged = (tags: string[], level: string): string[] =>
  tags.filter((t) => t.startsWith(`${level}:`)).map((t) => t.slice(level.length + 1));
const words = (tag: string): string => squash(tag.replaceAll("_", " "));

export function parseWellness(answer: { products?: Product[] }): { items: StoreItem[]; rows: number } {
  const products = answer?.products;
  if (!Array.isArray(products)) throw new BadAnswer("Wellness Warehouse: no product list");
  const items: StoreItem[] = [];
  for (const p of products) {
    const level1 = tagged(p.tags, "level1");
    if (!level1.some((t) => FOOD.has(t))) continue;
    for (const v of p.variants) {
      const price = cents(v.price);
      if (!price) continue;
      const parts = v.title.split(" / ").map(squash).filter((part) => part && !NO_CHOICE.test(part));
      let size = parts.map((part) => part.match(SIZE)?.[0]).find(Boolean) ?? null;
      let title = squash(p.title);
      const atEnd = title.match(SIZE_AT_END)?.[0];
      if (p.variants.length > 1 && size) {
        // One title for several sizes: the size in it belongs to only one of them, so use this variant's own.
        if (atEnd) title = title.slice(0, -atEnd.length);
        title = `${title} ${size}`;
      } else if (atEnd && weight(atEnd) && weight(size) && weight(atEnd) !== weight(size)) {
        continue; // the shop gives two different sizes: better missing than wrong
      }
      size ??= atEnd?.trim() ?? null;
      const extra = p.variants.length > 1 ? parts.filter((part) => !SIZE.test(part) && !title.toLowerCase().includes(part.toLowerCase())) : [];
      const was = cents(v.compare_at_price);
      items.push({
        store: "wellness-warehouse",
        sku: String(v.id),
        name: [title, ...extra].join(" "),
        brand: p.vendor || null,
        sizeText: size,
        category: [level1.map(words)[0]!, ...tagged(p.tags, "level2").slice(0, 1).map(words), p.product_type ?? ""].filter(Boolean),
        price,
        was: was && was > price ? was : null,
        inStock: v.available ?? null,
        url: `${HOME}/products/${p.handle}${p.variants.length > 1 ? `?variant=${v.id}` : ""}`,
      });
    }
  }
  return { items, rows: products.length };
}

export const wellnessWarehouse: Adapter = {
  id: "wellness-warehouse",
  name: "Wellness Warehouse",
  units: async () => [{ key: "all", name: "All products" }],
  async page(http, _unit, page) {
    const url = `${HOME}/collections/all/products.json?limit=${PAGE_SIZE}&page=${page + 1}`;
    const { items, rows } = parseWellness(await http.json("wellness-warehouse", url, { delayMs: 3000 }));
    // The list never says how long it is: a full page means there may be one more.
    const pages = rows === PAGE_SIZE && page < 99 ? page + 2 : page + 1;
    return { items, rows, total: page * PAGE_SIZE + rows, pages };
  },
};
