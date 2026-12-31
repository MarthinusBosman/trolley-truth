/**
 * Checkers and Shoprite: the catalogue call their own websites make, one department at a time, sorted by name (the
 * default order is random, so pages would overlap and products would go missing). See docs/STORES.md.
 */
import { barcode, cents, lower, promoText, lastDayOf, SKIP_CATEGORY, squash, type Adapter, type StoreItem, type Unit } from "./adapter.ts";

/** Smaller than the site allows: 700 at a time made answers of 10-14 MB. */
const PAGE = 200;
/** Department ids are the same on both sites (from the public display-category sitemap). */
const DEPARTMENTS: [string, string][] = [
  ["Fruit, Veg & Salads", "67075da3ff9878113640070b"], ["Milk, Dairy & Eggs", "67075e27ff987811364007a9"], ["Bakery", "670437dc7a8738098af92e27"],
  ["Meat & Poultry", "6707a56bc927aad4bab8dbd3"], ["Fish & Seafood", "67075df6ff98781136400780"], ["Deli & Chilled Meats", "6707a561c927aad4bab8dbc9"],
  ["Food Cupboard", "67075db7ff98781136400738"], ["Frozen Foods", "67075db0ff9878113640072b"], ["Ready Meals & Desserts", "6707a557c927aad4bab8dbbd"],
  ["Beverages, Juices & Cordials", "6704323e7a8738098af92e18"], ["Coffee, Tea & Hot Drinks", "67075deeff98781136400778"], ["Sweets & Snacks", "67075e1bff9878113640079f"],
  ["Household & Cleaning", "6707a548c927aad4bab8db9b"], ["Toiletries", "67075d99ff987811364006cf"], ["Baby", "66fd903fb9acc1af18a963de"],
  ["Pets", "6707a532c927aad4bab8db35"], ["Health Care", "6707a57fc927aad4bab8dbf0"],
];
const SKIP = /medical supplies|haberdashery|at home tests|deworming|safety equipment|baby clothing|mom & maternity|pet beds|small pets|slimming|sports nutrition|dustbins/i;

export const shopriteBody = (id: string, name: string, page: number, pageSize = PAGE) => JSON.stringify({
  storeContexts: [],
  filterData: {
    filter: {
      showAllDisplayVariants: false, showNotRangedProducts: false,
      productListSource: { displayCategory: { id, level: 1, name } },
      paginationOptions: { page, pageSize },
      filterOptions: { dealsOnly: false, brandOptions: [], departmentOptions: [], serviceOptions: [], facetOptions: [] },
      sortOptions: { field: "name", direction: 1 },
    },
    displayOptions: { includeDisplayCategoryTree: true },
  },
  forYouBonusBuyIds: [],
});

/** The site's own product address: /product/<name>-<articleNumber><unitOfMeasure>. */
export function shopriteUrl(base: string, p: any): string {
  const slug = squash(p.name).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  return `${base}/product/${slug}-${p.articleNumber && p.unitOfMeasure ? `${p.articleNumber}${p.unitOfMeasure}` : p.id}`;
}

/** What one costs with this offer, when it is an offer on one. Same sums as the site's own product page. */
function forOne(b: any, shelf: number): number | null {
  const v = Number(b?.discountValue);
  if (!(v > 0)) return null;
  switch (b.discountType?.code) {
    case "fixed_discount": return lower(v * 100, shelf);
    case "amount": return lower(shelf - v * 100, shelf);
    case "percentage": return lower(shelf * (1 - v / 100), shelf);
    default: return null; // multi-buys and bundles: text only
  }
}

export function parseShoprite(d: any, store: string, base: string): StoreItem[] {
  const out: StoreItem[] = [];
  for (const p of Array.isArray(d?.products) ? d.products : []) {
    const name = squash(p?.name), sku = String(p?.id ?? "");
    let price = cents(p?.price);
    if (!name || !sku || price == null) continue;
    if (p.hasAlcohol || p.hasTobacco || /^S?[3-8]$/i.test(String(p.scheduleCode ?? "").trim())) continue;
    const category = (Array.isArray(p.displayCategories) ? p.displayCategories : []).map(squash).filter(Boolean);
    if (category.some((c: string) => SKIP_CATEGORY.test(c) || SKIP.test(c))) continue;
    // `bonusBuy` is the offer the site shows and charges. `bonusBuys` can hold others (even lower ones, for a few
    // branches); the site does not show those, so neither do we.
    const main = p.bonusBuy ?? null;
    const member = main?.memberType?.code === "fox_members";
    const one = forOne(main, price);
    let was: number | null = null, cardPrice: number | null = null;
    if (one != null && member) cardPrice = one;
    else if (one != null) { was = price; price = one; }
    const label = (b: any) => { const t = squash(b?.name); return t && b.memberType?.code === "fox_members" ? `Xtra Savings: ${t}` : t; };
    const perKg = String(p.unitOfMeasure ?? "").toUpperCase() === "KG";
    const codes = [...new Set((Array.isArray(p.barcodes) ? p.barcodes : []).map(barcode).filter((c: string | null): c is string => !!c))] as string[];
    out.push({
      store, sku, name, brand: squash(p.brand) || null, sizeText: perKg ? "per kg" : null, category, price, was, cardPrice,
      card: member ? "xtra-savings" : null, promo: promoText([label(main)]),
      promoEnds: main ? lastDayOf(main.endDate) : null, perKg, inStock: typeof p.outOfStock === "boolean" ? !p.outOfStock : null,
      url: shopriteUrl(base, p), barcode: codes[0] ?? null, ...(codes.length > 1 ? { barcodes: codes } : {}),
    });
  }
  return out;
}

function brand(id: string, name: string, host: string): Adapter {
  const base = `https://${host}`;
  return {
    id, name,
    units: async () => DEPARTMENTS.map(([n, key]): Unit => ({ key, name: n })),
    async page(http, unit, page) {
      const d = await http.json("shoprite-group", `${base}/api/catalogue/get-products-filter`, {
        method: "POST", body: shopriteBody(unit.key, unit.name, page), delayMs: 8_000, maxBytes: 40 * 1024 * 1024, timeoutMs: 60_000,
      });
      if (!Array.isArray(d?.products) || typeof d.totalCount !== "number") throw new Error(`${name}'s answer has changed shape`);
      return { items: parseShoprite(d, id, base), rows: d.products.length, total: d.totalCount, pages: Math.ceil(d.totalCount / PAGE) };
    },
  };
}
export const checkers = brand("checkers", "Checkers", "www.checkers.co.za");
export const shoprite = brand("shoprite", "Shoprite", "www.shoprite.co.za");
