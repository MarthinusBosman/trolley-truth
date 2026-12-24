/**
 * Made-up data in the real format, so the website and the tests have every case to work with: `bun pipeline/demo.ts`.
 * Same output every time. Brands and prices are invented; every store note says DEMO.
 * `sampleSource` is the same with invented stores too: a public demo that holds nothing of any real store (`bun pipeline/export.ts --sample`).
 */
import { addDays, daysBetween } from "@tt/shared/format";
import { checkDigit } from "@tt/shared/shelf/barcode";
import { TAXONOMY } from "@tt/shared/taxonomy";
import type { TaxonomyType, Unit } from "@tt/shared/types";
import { build } from "./export/build.ts";
import type { Source, SrcItem, SrcProduct, SrcRow } from "./export/source.ts";
import { SAMPLE_STORES, STORES as ALL, type StoreInfo } from "./export/stores.ts";
import { DATA_DIR, writeData } from "./export/write.ts";

const DEMO_STORES = ["pnp", "checkers", "shoprite", "woolworths", "clicks", "dischem", "okfoods"].map((id) => ALL.find((s) => s.id === id)!);
export const DEMO_DAY = "2026-12-23", DEMO_DAYS = 120;
const START = addDays(DEMO_DAY, -(DEMO_DAYS - 1));

/** Small seeded random numbers (mulberry32). */
function rng(seed: number) {
  return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const attr = (values: string[], words?: Record<string, string[]>) => ({ values, ...(words ? { words } : {}) });
const FAT = attr(["full-cream", "low-fat", "fat-free"], { "full-cream": ["whole", "full cream", "volroom"], "low-fat": ["2%", "laevet"], "fat-free": ["skim", "vetvry"] });
/** [slug, name, aisle, synonyms, unit, price per 1000 ml/g or per item in cents, sizes, attribute, zero VAT] */
type Row = [string, string, string, string[], Unit, number, number[], [string, ReturnType<typeof attr>] | null, boolean?];
const ROWS: Row[] = [
  ["milk-fresh", "Fresh milk", "Dairy & eggs", ["milk", "whole milk", "melk"], "ml", 1950, [1000, 2000], ["fat", FAT], true],
  ["milk-uht", "Long life milk", "Dairy & eggs", ["uht milk", "long life milk"], "ml", 1850, [1000, 6000], ["fat", FAT], true],
  ["maas", "Maas (amasi)", "Dairy & eggs", ["maas", "amasi", "sour milk"], "ml", 1900, [1000, 2000], null, true],
  ["eggs", "Eggs", "Dairy & eggs", ["eggs", "eiers"], "each", 290, [6, 18, 30], ["eggSize", attr(["large", "extra-large"])], true],
  ["cheese-cheddar", "Cheddar cheese", "Dairy & eggs", ["cheese", "cheddar", "kaas"], "g", 15500, [400, 800], null],
  ["yoghurt", "Yoghurt", "Dairy & eggs", ["yoghurt", "yogurt", "jogurt"], "g", 5200, [175, 1000], null],
  ["margarine", "Margarine", "Dairy & eggs", ["margarine", "marg", "spread"], "g", 6500, [500, 1000], null],
  ["bread", "Bread", "Bakery", ["bread", "brood", "loaf"], "g", 2600, [600, 700], ["breadColour", attr(["white", "brown"], { white: ["wit"], brown: ["bruin"] })], true],
  ["maize-meal", "Maize meal", "Food cupboard", ["maize meal", "mealie meal", "pap", "mieliemeel"], "g", 1450, [2500, 5000, 10000], null, true],
  ["rice", "Rice", "Food cupboard", ["rice", "rys"], "g", 2300, [1000, 2000, 5000], null, true],
  ["flour", "Flour", "Food cupboard", ["flour", "cake flour", "meel"], "g", 1750, [1000, 2500], null],
  ["sugar", "Sugar", "Food cupboard", ["sugar", "suiker"], "g", 2650, [1000, 2500], ["sugarType", attr(["white", "brown"])]],
  ["oil", "Cooking oil", "Food cupboard", ["oil", "sunflower oil", "olie"], "ml", 3700, [750, 2000, 4000], null, true],
  ["pasta", "Pasta", "Food cupboard", ["pasta", "spaghetti", "macaroni"], "g", 4200, [500, 1000], null],
  ["beans-dried", "Dried beans", "Food cupboard", ["sugar beans", "dry beans"], "g", 5800, [500, 1000], null, true],
  ["baked-beans", "Baked beans", "Food cupboard", ["baked beans", "beans"], "g", 4100, [400], null],
  ["pilchards", "Tinned pilchards", "Food cupboard", ["pilchards", "tinned fish"], "g", 6900, [155, 400], null, true],
  ["peanut-butter", "Peanut butter", "Food cupboard", ["peanut butter", "grondboontjiebotter"], "g", 11000, [400, 800], ["peanut", attr(["smooth", "crunchy"])]],
  ["salt", "Salt", "Food cupboard", ["salt", "sout"], "g", 1900, [500, 1000], null],
  ["tea-black", "Black tea", "Drinks", ["tea", "tee"], "each", 60, [50, 100], null],
  ["coffee-instant", "Instant coffee", "Drinks", ["coffee", "koffie"], "g", 60000, [100, 200], null],
  ["soft-drink", "Cooldrink", "Drinks", ["cooldrink", "soft drink", "cola"], "ml", 1150, [330, 2000], ["sugar", attr(["regular", "zero"])]],
  ["chicken-portions", "Chicken portions", "Meat & fish", ["chicken", "chicken pieces", "hoender"], "g", 5200, [1500, 2000, 5000], null],
  ["beef-mince", "Beef mince", "Meat & fish", ["mince", "beef mince", "maalvleis"], "g", 12500, [500, 1000], ["mince", attr(["lean", "regular"])]],
  ["onions", "Onions", "Fruit & veg", ["onions", "uie"], "g", 1700, [1000, 2000], null, true],
  ["potatoes", "Potatoes", "Fruit & veg", ["potatoes", "aartappels"], "g", 1800, [2000, 7000], null, true],
  ["tomatoes", "Tomatoes", "Fruit & veg", ["tomatoes", "tamaties"], "g", 2600, [1000], null, true],
  ["bananas", "Bananas", "Fruit & veg", ["bananas", "piesangs"], "g", 2200, [1000], null, true],
  ["cabbage", "Cabbage", "Fruit & veg", ["cabbage", "kool"], "each", 2300, [1], null, true],
  ["apples", "Apples", "Fruit & veg", ["apples", "appels"], "g", 2400, [1500], null, true],
  ["toilet-paper", "Toilet paper", "Household", ["toilet paper", "loo paper", "toiletpapier"], "each", 650, [9, 18], ["ply", attr(["1-ply", "2-ply"])]],
  ["washing-powder", "Washing powder", "Household", ["washing powder", "waspoeier"], "g", 4300, [1000, 2000], ["wash", attr(["auto", "hand"])]],
  ["dishwashing-liquid", "Dishwashing liquid", "Household", ["dish soap", "dishwashing liquid"], "ml", 5000, [400, 750], null],
  ["nappies", "Nappies", "Baby", ["nappies", "diapers", "doeke"], "each", 330, [44, 90], ["nappySize", attr(["3", "4", "5"])]],
  ["shampoo", "Shampoo", "Health & beauty", ["shampoo"], "ml", 16000, [250, 400], null],
  ["toothpaste", "Toothpaste", "Health & beauty", ["toothpaste", "tandepasta"], "ml", 30000, [75, 100], null],
];
/** More kinds for the meals page. Added after everything else, so the ids and prices of the rest stay as they were. */
const MEAL_ROWS: Row[] = [
  ["garlic", "Garlic", "Fruit & veg", ["garlic", "knoffel"], "g", 12000, [100], null],
  ["carrots", "Carrots", "Fruit & veg", ["carrots", "wortels"], "g", 1500, [1000], null, true],
  ["butternut", "Butternut", "Fruit & veg", ["butternut", "botterskorsie"], "g", 1600, [1000, 3000], null, true],
  ["spinach", "Spinach", "Fruit & veg", ["spinach", "spinasie"], "g", 7000, [300], null, true],
  ["tomatoes-tinned", "Chopped tomatoes", "Food cupboard", ["tinned tomatoes"], "g", 5500, [400], null],
  ["tomato-paste", "Tomato paste", "Food cupboard", ["tomato paste"], "g", 13000, [50], null],
  ["samp", "Samp", "Food cupboard", ["samp", "stampmielies"], "g", 1900, [1000], null, true],
  ["lentils", "Brown lentils", "Food cupboard", ["lentils", "lensies"], "g", 5600, [500], null, true],
  ["curry-powder", "Curry powder", "Food cupboard", ["curry powder", "kerriepoeier"], "g", 30000, [50], null],
  ["stock", "Stock cubes", "Food cupboard", ["stock cubes", "aftrekselblokkies"], "each", 150, [12], ["flavour", attr(["beef", "chicken", "vegetable"])]],
  ["boerewors", "Boerewors", "Meat & fish", ["boerewors", "wors"], "g", 11000, [500], null],
];
export const DEMO_TYPES: TaxonomyType[] = [...ROWS, ...MEAL_ROWS].map(([slug, name, aisle, synonyms, unit, , , a, vat0]) => ({ slug, name, aisle, synonyms, unit, attrs: a ? { [a[0]]: a[1] } : {}, keyAttrs: a ? [a[0]] : [], ...(vat0 ? { vat0 } : {}) }));

const BRANDS = ["Karoo Gold", "Umfula", "Bergview", "Sunny Veld", "Mama Zodwa"];
const HOUSE: Record<string, string> = { "sample-market": "Market Own", "sample-super": "Super Value", "sample-corner": "Corner Basics", "sample-pharmacy": "Pharmacy Own", pnp: "PnP", checkers: "Checkers House", shoprite: "Shoprite Value", woolworths: "Woolworths", clicks: "Clicks Own", dischem: "Dis-Chem Own", okfoods: "OK Own" };
const FLAVOURS: Record<string, string[]> = { yoghurt: ["strawberry", "plain"], pasta: ["spaghetti", "macaroni"], "soft-drink": ["cola", "orange"] };
const PHARMACY = new Set(["toilet-paper", "nappies", "shampoo", "toothpaste", "washing-powder", "dishwashing-liquid", "tea-black", "coffee-instant"]);
const price99 = (c: number) => Math.max(299, Math.round(c / 100) * 100 - 1);
const title = (s: string) => s.replace(/(^|[ -])[a-z]/g, (m) => m.toUpperCase()).replace(/-/g, " ");
const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const sizeName = (q: number, u: Unit) => (u === "each" ? (q === 1 ? "Each" : `${q}s`) : q >= 1000 ? `${q / 1000}${u === "ml" ? "L" : "kg"}` : `${q}${u}`);

/** Every case the website must be able to show. */
export const CASES = ["genuine", "raised", "neverCharged", "weak", "beaten", "watching", "multiBuy", "cardPrice", "cardMultiBuy", "combo", "outOfStock", "cycle", "alwaysOn"] as const;
export type DemoCase = (typeof CASES)[number];

/** Invented barcodes start with 952, which the barcode body (GS1) keeps for examples, so they are on no real pack. */
export const demoBarcode = (productId: number): string => { const b = `952${String(productId).padStart(9, "0")}`; return b + checkDigit(b); };
/** Like the real ones: these don't tell us their barcodes. */
const NO_BARCODES = new Set(["pnp", "clicks"]);

const row = (back: number, price: number, x: Partial<SrcRow> = {}): SrcRow => ({ day: addDays(DEMO_DAY, -back), price, was: null, cardPrice: null, promo: null, inStock: true, ...x });
const LAST = DEMO_DAYS - 1;
const low = (p: number, share: number) => price99(p * share);

const CLUB: Record<string, string> = { pnp: "Smart Shopper", checkers: "Xtra Savings", shoprite: "Xtra Savings", clicks: "ClubCard", woolworths: "WRewards", dischem: "Dis-Chem Benefits" };
/** History for one case around the normal price `p`. */
export function demoRows(kind: DemoCase | "plain", p: number, r: () => number, store: string): SrcRow[] {
  const before = price99(p * 0.95), t = r() < 0.12 ? 2 + Math.floor(r() * 10) : 45 + Math.floor(r() * 50);
  const base = before < p && (t > 40 || kind === "plain") ? [row(LAST, before), row(t, p)] : [row(LAST, p)];
  const n = 3 + Math.floor(r() * 6);
  if (kind === "cardMultiBuy" && !CLUB[store]) kind = "multiBuy"; // the deal reader only knows real cards
  switch (kind) {
    case "genuine": return [...base, row(n, low(p, 0.75), { was: p })];
    case "raised": return [row(LAST, p), row(n + 12, price99(p * 1.2)), row(n, price99(p * 0.99), { was: price99(p * 1.2) })];
    case "neverCharged": return [row(LAST, p), row(n, price99(p * 0.985), { was: price99(p * 1.35) })];
    case "weak": return [row(LAST, p), row(n, Math.round(p * 0.965), { was: p })];
    case "beaten": return [row(LAST, price99(p * 1.4)), row(n, price99(p * 1.2), { was: price99(p * 1.4) })];
    case "watching": return [row(9, p), row(2, low(p, 0.8), { was: p })];
    case "multiBuy": return [...base, row(n, p, { promo: `Buy 2 For R${Math.floor((p * 2 * 0.84) / 100)}` })];
    case "cardMultiBuy": return [...base, row(n, p, { promo: `${CLUB[store]}: Any 3 for R${Math.floor((p * 3 * 0.8) / 100)}` })];
    case "cardPrice": return [...base, row(n, p, { cardPrice: low(p, 0.85), promo: CLUB[store] ? `${CLUB[store]}: R${(low(p, 0.85) / 100).toFixed(2)}` : null })];
    case "combo": return [...base, row(n, p, { promo: "Combo For R149.99" })];
    case "outOfStock": return [...base, row(4, p, { inStock: false })];
    case "alwaysOn": return [row(LAST, p, { was: price99(p * 1.3) })];
    case "cycle": {
      const out = [row(LAST, p)];
      for (let b = 112 - Math.floor(r() * 10); b > 0; b -= 28) { out.push(row(b, low(p, 0.8), { was: p })); if (b > 7) out.push(row(b - 7, p)); }
      return out;
    }
    default: return base;
  }
}

function invent(STORES: StoreInfo[]): Source {
  const r = rng(20261223);
  const products: SrcProduct[] = [], items: SrcItem[] = [];
  let pid = 0, iid = 0, caseNo = 0;
  const food = STORES.map((s) => s.id).filter((s) => !["clicks", "dischem", "sample-pharmacy", "okfoods"].includes(s));
  const add = (store: string, p: SrcProduct, rows: SrcRow[], x: Partial<SrcItem> = {}) => {
    iid++;
    const lastSeen = store === "okfoods" ? addDays(DEMO_DAY, -5) : DEMO_DAY; // the store we could not read lately
    const cut = rows.filter((q) => q.day <= lastSeen);
    if (!cut.length) return;
    const special = !!cut.at(-1)!.was || !!cut.at(-1)!.promo;
    items.push({ id: iid, store, name: p.name, url: `https://example.com/${store}/${p.slug}`, perKg: false, firstSeen: cut[0]!.day, lastSeen, productId: p.id,
      card: cut.some((q) => q.cardPrice) ? STORES.find((s) => s.id === store)!.cards[0]?.id ?? null : null, promoEnds: special ? addDays(DEMO_DAY, 4) : null, barcode: NO_BARCODES.has(store) ? null : demoBarcode(p.id), rows: cut, ...x });
  };
  const product = (x: Omit<SrcProduct, "id" | "slug">): SrcProduct => { const p = { ...x, id: ++pid, slug: slugify(x.name) }; products.push(p); return p; };

  for (const [slug, tname, , , unit, per, sizes, a] of ROWS) {
    const stores = STORES.map((s) => s.id).filter((s) => (["clicks", "dischem", "sample-pharmacy"].includes(s) ? PHARMACY.has(slug) : true));
    const combos = (a ? a[1].values : [""]).flatMap((v) => (FLAVOURS[slug] ?? [null]).map((f) => ({ v, f })));
    for (const { v, f } of combos) for (const [si, size] of sizes.entries()) {
      const makers = [...BRANDS.slice(0, combos.length > 2 ? 2 : 3 + (si % 2)), ...stores.filter((_, k) => (k + si + slug.length) % 3 === 0).map((s) => `house:${s}`)];
      for (const m of makers) {
        const house = m.startsWith("house:") ? m.slice(6) : null, brand = house ? HOUSE[house]! : m;
        const bits = [brand, v && title(v), f && title(f), tname === "Maas (amasi)" ? "Maas" : tname, sizeName(size, unit)].filter(Boolean).join(" ");
        const p = product({ name: bits, brand, type: slug, variant: f, attrs: a ? { [a[0]]: v } : {}, qty: size, unit, packs: 1 });
        const base = ((per * size) / (unit === "each" ? 1 : 1000)) * (house ? 0.82 : 0.95 + BRANDS.indexOf(brand) * 0.05) * (1.08 - si * 0.05);
        for (const s of house ? [house] : stores) {
          if (!house && r() < 0.3) continue;
          const at = price99(base * (0.94 + r() * 0.14) * (s === "woolworths" ? 1.08 : 1));
          const kind = r() < 0.3 ? CASES[caseNo++ % CASES.length]! : "plain";
          add(s, p, demoRows(kind, at, r, s));
        }
      }
    }
  }
  // Loose, priced per kg.
  for (const [slug, name] of [["onions", "Onions Loose"], ["potatoes", "Potatoes Loose"], ["tomatoes", "Tomatoes Loose"], ["bananas", "Bananas Loose"], ["apples", "Apples Loose"], ["beef-mince", "Lean Beef Mince"]] as const) {
    const t = ROWS.find((x) => x[0] === slug)!;
    const p = product({ name: `${name} Per kg`, brand: null, type: slug, variant: "loose", attrs: slug === "beef-mince" ? { mince: "lean" } : {}, qty: 1000, unit: "g", packs: 1 });
    for (const s of food) add(s, p, demoRows(r() < 0.3 ? "genuine" : "plain", price99(t[5] * (0.95 + r() * 0.2)), r, s), { perKg: true });
  }
  // Size or type unknown: shown, never compared.
  for (const [name, type] of [["Umfula Festive Biscuit Tin", null], ["Bergview Cheddar Cheese Wedge", "cheese-cheddar"], ["Karoo Gold Soup Bone Pack", null]] as const) {
    const p = product({ name, brand: name.split(" ").slice(0, name.startsWith("Karoo") ? 2 : 1).join(" "), type, variant: null, attrs: {}, qty: null, unit: null, packs: 1 });
    for (const s of food.slice(0, 2)) add(s, p, demoRows("plain", price99(5000 + r() * 4000), r, s));
  }
  // Multipacks.
  for (const f of ["cola", "orange"]) {
    const p = product({ name: `Umfula ${title(f)} Cooldrink 6 x 330ml`, brand: "Umfula", type: "soft-drink", variant: f, attrs: { sugar: "regular" }, qty: 1980, unit: "ml", packs: 6 });
    for (const s of food.slice(0, 3)) add(s, p, demoRows(s === food[0] ? "cardMultiBuy" : "plain", price99(6000 + r() * 800), r, s));
  }
  // Packs that shrank: the old one disappeared, a smaller twin came at about the same price.
  for (const [brand, name, type, from, to, unit, price, no] of [
    ["Bergview", "Shrunk Crunch Peanut Butter", "peanut-butter", 400, 360, "g", 4699, 0], ["Umfula", "Family Margarine Tub", "margarine", 1000, 900, "g", 6299, 1],
    ["Sunny Veld", "Lemon Dishwashing Liquid", "dishwashing-liquid", 750, 675, "ml", 3799, 2],
  ] as const) {
    const store = food[no]!, mk = (q: number) => product({ name: `${brand} ${name} ${q}${unit}`, brand, type, variant: "range", attrs: {}, qty: q, unit, packs: 1 });
    add(store, mk(from), [row(LAST, price)], { lastSeen: addDays(DEMO_DAY, -31) });
    add(store, mk(to), [row(29, price99(price * 1.03))]);
  }
  for (const [slug, tname, , , unit, per, sizes, a] of MEAL_ROWS) for (const v of a ? a[1].values : [""]) for (const size of sizes) for (const brand of BRANDS.slice(0, 2)) {
    const p = product({ name: [brand, v && title(v), tname, sizeName(size, unit)].filter(Boolean).join(" "), brand, type: slug, variant: null, attrs: a ? { [a[0]]: v } : {}, qty: size, unit, packs: 1 });
    for (const s of food) add(s, p, demoRows("plain", price99(((per * size) / (unit === "each" ? 1 : 1000)) * (0.92 + r() * 0.2)), r, s));
  }
  const real = STORES === DEMO_STORES, note = "DEMO data: invented products and prices, not this store's real ones.";
  return {
    day: DEMO_DAY, builtAt: `${DEMO_DAY}T06:05:00+02:00`, historyFrom: START,
    stores: STORES.map((s) => ({ ...s, lastDay: s.id === "okfoods" ? addDays(DEMO_DAY, -5) : DEMO_DAY, ok: s.id !== "okfoods", note: s.id === "okfoods" ? `${note} We could not read this store for 5 days.` : note, ...(s.id === "shoprite" ? { missed: { day: DEMO_DAY, got: "part" as const } } : {}) })),
    types: DEMO_TYPES, items, products, gaps: real ? { okfoods: [[addDays(DEMO_DAY, -4), DEMO_DAY]], shoprite: [[addDays(DEMO_DAY, -50), addDays(DEMO_DAY, -48)]] } : {},
  };
}
export const demoSource = (): Source => invent(DEMO_STORES);

/** Invented products, prices AND stores, up to `day`, with the full list of kinds so that every search works. */
export function sampleSource(day = DEMO_DAY): Source {
  const s = invent(SAMPLE_STORES), n = daysBetween(DEMO_DAY, day), at = (d: string) => addDays(d, n), kinds = new Map(TAXONOMY.map((t) => [t.slug, t]));
  return {
    ...s, day, builtAt: `${day}T06:05:00+02:00`, historyFrom: at(s.historyFrom), types: TAXONOMY,
    stores: s.stores.map((x) => ({ ...x, lastDay: x.lastDay && at(x.lastDay), note: "DEMO: an invented store with invented products and prices." })),
    items: s.items.map((i) => ({ ...i, firstSeen: at(i.firstSeen), lastSeen: at(i.lastSeen), promoEnds: i.promoEnds && at(i.promoEnds), rows: i.rows.map((r) => ({ ...r, day: at(r.day) })) })),
    products: s.products.map((p) => ({ ...p, attrs: Object.fromEntries(Object.entries(p.attrs).filter(([k, v]) => kinds.get(p.type ?? "")?.attrs[k]?.values.includes(v))) })),
  };
}

if (import.meta.main) {
  const b = build(demoSource()), rep = writeData(b, process.argv[2] ?? DATA_DIR);
  const v: Record<string, number> = {}; for (const s of b.specials) v[s.truth.verdict] = (v[s.truth.verdict] ?? 0) + 1;
  console.log(`DEMO data: ${b.meta.counts.products} products, ${b.meta.counts.items} prices, ${b.meta.counts.specials} specials`, v,
    `\n${rep.files} files, ${(rep.bytes / 1e6).toFixed(1)} MB, index ${(rep.indexGzip / 1e3).toFixed(0)} KB gzipped, ${b.shrink.length} shrunk packs, ${b.basket.days.length} basket days`);
}
