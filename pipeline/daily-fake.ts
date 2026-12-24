/**
 * An invented country for testing the daily job: six stores, a few hundred made-up products each, prices that change in known ways, and
 * every kind of trouble a store can give. The tests know the true price on any day, so they can say whether the site is right.
 * Nothing here talks to a store. `daily-sandbox.ts` runs the real job on it.
 */
import { existsSync, readFileSync } from "node:fs";
import { addDays, daysBetween } from "../shared/format.ts";
import { barcode, SKIP_NAME, type Adapter, type StoreItem } from "./stores/adapter.ts";
import { StoreRefused } from "./stores/http.ts";

export const FIRST = "2027-01-05";
export const FAKE_STORES = [["pnp", "Pick n Pay", 1], ["checkers", "Checkers", 0.97], ["shoprite", "Shoprite", 0.95], ["woolworths", "Woolworths", 1.18], ["clicks", "Clicks", 1.06], ["dischem", "Dis-Chem", 1.04]] as const;

/** [words, cents per 1000 ml or g or per item, sizes] */
const KINDS: [string, number, string[]][] = [
  ["Full Cream Fresh Milk", 1950, ["1L", "2L"]], ["Low Fat Long Life Milk", 1850, ["1L", "6 x 1L"]], ["Super Maize Meal", 1450, ["2.5kg", "5kg"]], ["White Rice", 2300, ["1kg", "2kg"]], ["Cake Flour", 1750, ["1kg", "2.5kg"]],
  ["White Sugar", 2650, ["1kg", "2.5kg"]], ["Sunflower Oil", 3700, ["750ml", "2L"]], ["White Bread", 2600, ["600g", "700g"]], ["Large Eggs", 290, ["6s", "18s"]], ["Frozen Chicken Portions", 5200, ["1.5kg", "2kg"]],
  ["Beef Mince", 12500, ["500g", "1kg"]], ["Sugar Beans", 5800, ["500g", "1kg"]], ["Baked Beans In Tomato Sauce", 4100, ["400g"]], ["Pilchards In Tomato Sauce", 6900, ["155g", "400g"]], ["Onions", 1700, ["1kg", "2kg"]],
  ["Potatoes", 1800, ["2kg"]], ["Tomatoes", 2600, ["1kg"]], ["Black Tea Bags", 60, ["100s"]], ["Instant Coffee", 60000, ["100g", "200g"]], ["Margarine", 6500, ["500g", "1kg"]], ["Smooth Peanut Butter", 11000, ["400g", "800g"]],
  ["Maas", 1900, ["1L", "2L"]], ["Table Salt", 1900, ["500g", "1kg"]], ["Hand Washing Powder", 4300, ["1kg", "2kg"]], ["Dishwashing Liquid", 5000, ["400ml", "750ml"]], ["Spaghetti", 4200, ["500g"]], ["Toothpaste", 30000, ["75ml", "100ml"]],
];
const BRANDS = ["Karoo Gold", "Umfula", "Bergview", "Mama Zodwa"];
/** What a product's price does. The names say what a fair judge must (not) call its special. */
export type Story = "plain" | "genuine" | "raised" | "always" | "weak" | "card" | "multi" | "gone";
const STORIES: Story[] = ["plain", "genuine", "plain", "raised", "plain", "always", "plain", "weak", "card", "plain", "multi", "plain", "gone", "plain", "genuine", "plain"];

const amount = (size: string) => { const m = /^(?:(\d+) x )?([\d.]+)(ml|L|g|kg|s)$/.exec(size)!, n = Number(m[1] ?? 1) * Number(m[2]); return m[3] === "s" ? n * 1000 : m[3] === "L" || m[3] === "kg" ? n * 1000 : n; };
const nice = (c: number) => Math.max(299, Math.round(c / 100) * 100 - 1);
const ean = (n: number) => { for (let d = 0; d < 10; d++) { const b = barcode(`600${String(n).padStart(9, "0")}${d}`); if (b) return b; } return null; };
export interface FakeProduct { n: number; name: string; brand: string; kind: string; size: string; base: number; story: Story; barcode: string | null }
export const PRODUCTS: FakeProduct[] = KINDS.flatMap(([kind, per, sizes], k) => BRANDS.flatMap((brand, b) => sizes.map((size, s) => {
  const n = k * 8 + b * 2 + s;
  return { n, kind, brand, size, name: `${brand} ${kind} ${size}`, base: (per * amount(size)) / 1000 * (0.9 + b * 0.08), story: STORIES[(k * 5 + b * 3 + s) % STORIES.length]!, barcode: ean(n + 1) };
})));

export interface Price { price: number; was: number | null; cardPrice: number | null; promo: string | null }
const BY_NUMBER = new Map(PRODUCTS.map((p) => [p.n, p]));
/** By the number in its code or address ("clicks-12", ".../clicks/12"). */
export const productOf = (codeOrUrl: string): FakeProduct => BY_NUMBER.get(Number(/(\d+)(?:-new)?$/.exec(codeOrUrl)![1]))!;
/** The true price in a store on a day, or null when it is not sold there (any more). */
export function truePrice(store: string, p: FakeProduct, day: string): Price | null {
  const s = FAKE_STORES.findIndex((x) => x[0] === store), n = daysBetween(FIRST, day);
  if ((p.n + s) % 7 === 6 || (p.story === "gone" && n >= 35)) return null;
  // Every 25 days or so the normal price goes up a little; not for the products whose story needs a steady price.
  const steady = !["plain", "gone"].includes(p.story), level = nice(p.base * FAKE_STORES[s]![2] * (steady ? 1 : 1 + 0.04 * Math.floor((n + ((p.n * 7 + s * 3) % 25)) / 25)));
  const plain: Price = { price: level, was: null, cardPrice: null, promo: null }, round = (n + p.n) % 30;
  if (p.story === "genuine" && n >= 24 && round < 9) return { ...plain, price: nice(level * 0.8), was: level };
  if (p.story === "raised" && n >= 32 && n < 44) return { ...plain, price: nice(level * 1.25) };
  if (p.story === "raised" && n >= 44) return { ...plain, was: nice(level * 1.25) };
  if (p.story === "always") return { ...plain, was: nice(level * 1.3) };
  if (p.story === "weak" && n >= 36) return { ...plain, price: level - Math.max(10, Math.round(level * 0.03)), was: level };
  if (p.story === "card" && round < 9) return { ...plain, cardPrice: nice(level * 0.85) };
  if (p.story === "multi" && round < 9) return { ...plain, promo: `Buy 2 For R${((nice(level * 1.6) + 1) / 100).toFixed(0)}` };
  return plain;
}

export type Fault =
  | "shape" /* the answer has other fields */ | "noprice" /* the price field is gone, the counts are right */ | "half" /* half of the lists are empty, and say so */ | "most" /* three quarters of the products */
  | "tenth" | "hundredth" /* all prices */ | "somehundredth" /* one product in ten */ | "fewhundredth" /* three products */ | "repeat" /* page 1 again and again */ | "slow" | "blocked" | "robot" /* a page asking whether we are human */
  | "down" /* no connection */ | "newcodes" /* new product codes and cents for rands */ | "endless" /* promises a million pages */ | "short" /* gives less than it promises */ | "badwas" /* the was-price a hundred times too high */;
/** What is going on, in world.json next to package.json: which store gives which trouble. */
export interface World { faults: Record<string, Fault | undefined>; /** Hold on at this page (store/list/page) until the file `go` is there: to pull the plug at a known moment. */ stopAt?: string }

const LISTS = 6, PAGE = 20;
export function fakeStores(world: () => World, today: () => string): (Adapter & { asked: number })[] {
  return FAKE_STORES.map(([id, name]) => {
    const all = (day: string): StoreItem[] => PRODUCTS.flatMap((p) => {
      const t = truePrice(id, p, day); if (!t) return [];
      return [{ store: id, sku: `${id}-${p.n}`, name: p.name, brand: p.brand, sizeText: null, category: ["Food"], ...t, card: t.cardPrice ? CARD[id] ?? null : null, promoEnds: null, perKg: false, inStock: true, url: `https://www.example.co.za/${id}/${p.n}`, barcode: p.barcode }];
    });
    const me: Adapter & { asked: number } = {
      asked: 0, id, name,
      units: async () => { me.asked++; const f = world().faults[id]; if (f === "blocked") throw new StoreRefused(`${id} refused (HTTP 403)`, 403); if (f === "down") throw new Error("Unable to connect"); return Array.from({ length: LISTS }, (_, i) => ({ key: `list-${i}`, name: `List ${i}` })); },
      async page(_http, unit, page) {
        me.asked++;
        const w = world(), f = w.faults[id], u = Number(unit.key.slice(5)), items = all(today()).filter((_, i) => i % LISTS === u);
        if (w.stopAt === `${id}/${u}/${page}`) { process.stdout.write("AT THE STOP\n"); await Bun.sleep(600_000); }
        if (f === "blocked") throw new StoreRefused(`${id} refused (HTTP 429)`, 429);
        if (f === "robot") throw new Error(`${id} sent an unreadable answer`);
        if (f === "shape") return { items: [], rows: 0, total: undefined, pages: NaN } as never;
        const list = f === "half" && u % 2 ? [] : f === "most" ? items.filter((_, i) => i % 4) : items, at = f === "repeat" ? 0 : page;
        let got = list.slice(at * PAGE, (at + 1) * PAGE); const rows = got.length;
        if (f === "slow") for (let i = 0; i < 10; i++) await _http.sleep(3 * 60_000);
        const by = f === "tenth" ? 10 : f === "hundredth" || f === "newcodes" ? 100 : 1, cut = (x: StoreItem, k: number): StoreItem => ({ ...x, price: Math.round(x.price / k), was: x.was && Math.round(x.was / k), cardPrice: x.cardPrice && Math.round(x.cardPrice / k) });
        if (by > 1) got = got.map((x) => cut(x, by));
        if (f === "somehundredth") got = got.map((x, i) => (i % 10 ? x : cut(x, 100)));
        if (f === "fewhundredth" && u === 0 && page === 0) got = got.map((x, i) => (i < 3 ? cut(x, 100) : x));
        if (f === "newcodes") got = got.map((x) => ({ ...x, sku: `new-${x.sku}`, url: `${x.url}-new` }));
        if (f === "badwas") got = got.map((x) => ({ ...x, was: x.price * 100 }));
        if (f === "noprice") got = [];
        return { items: got.filter((x) => !SKIP_NAME.test(x.name)), rows, total: f === "short" ? list.length * 3 : list.length, pages: f === "endless" ? 1_000_000 : Math.ceil(list.length / PAGE) };
      },
    };
    return me;
  });
}
const CARD: Record<string, string> = { pnp: "smart-shopper", checkers: "xtra-savings", shoprite: "xtra-savings", woolworths: "wrewards", clicks: "clubcard", dischem: "dischem-benefits" };

/** For the sandbox: trouble from world.json, the day from the clock (which the sandbox sets). */
const FILE = new URL("../world.json", import.meta.url).pathname;
const readWorld = (): World => (existsSync(FILE) ? (JSON.parse(readFileSync(FILE, "utf8")) as World) : { faults: {} });
export const SANDBOX_STORES: Adapter[] = fakeStores(readWorld, () => new Date(Date.now() + 2 * 3600_000).toISOString().slice(0, 10));
export const dayAfter = (n: number): string => addDays(FIRST, n);
