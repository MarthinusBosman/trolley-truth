import { describe, expect, test } from "bun:test";
import { Http, StoreRefused } from "../http.ts";
import { EXTRA_ADAPTERS, SWITCHED_OFF } from "./index.ts";
import { doubtfulSize, makro, parseMakro } from "./makro.ts";
import { parseWellness, wellnessWarehouse } from "./wellness-warehouse.ts";

const file = (name: string) => Bun.file(new URL(`../../fixtures/extra/${name}`, import.meta.url));
const html = await file("makro-food.html").text();
const shop = await file("wellness-warehouse.json").json();
const http = (answer: () => Response, seen: string[] = []) =>
  new Http({ sleep: async () => {}, fetchFn: async (url) => { seen.push(url); return answer(); } });

describe("Makro", () => {
  const { items, rows, total, pages } = parseMakro(html);
  test("a single and a six-pack stay apart, with the size in the name", () => {
    expect(items[0]).toMatchObject({
      store: "makro", sku: "MLKHFXJTNG33CWGR", name: "M Full Cream Milk - UHT Process Long Life 1 L", brand: "M", sizeText: "1 L", price: 1895, was: null, inStock: true,
      category: ["Perishables", "milk", "Dairy Milk"], url: "https://www.makro.co.za/m-full-cream-milk-uht-process-long-life/p/itmdcbae7c36344b?pid=MLKHFXJTNG33CWGR",
    });
    expect(items[1]).toMatchObject({ sizeText: "6 x 1 L", price: 9495, was: 10495 });
  });
  test("other sellers on the marketplace are left out but counted", () => {
    expect(rows).toBe(5);
    expect(items).toHaveLength(4);
    expect(items.some((i) => /Golden Hands/.test(i.name))).toBe(false);
  });
  test("never asks past page 50, where the site shows nothing", () => {
    expect(total).toBe(9524);
    expect(pages).toBe(50);
  });
  test("a size that can't be right is not used", () => {
    expect(doubtfulSize("MOIR'S 26 x 40ml Vanilla Essence", "800 ml")).toBe(true);
    expect(doubtfulSize("Bounty Milk Chocolate Bars", "288 x 1.3 kg")).toBe(true);
    expect(doubtfulSize("Royal Canin 7.5 kg Dog Food", "7.5 kg")).toBe(false);
    expect(doubtfulSize("Clover Milk 1 L", "6 x 1 L")).toBe(false);
    expect(doubtfulSize("Lancewood Yoghurt", "Pack of 2 x 6 x 100 g")).toBe(false);
    expect(doubtfulSize("Tastic Rice", "Pack of 5 x 10 kg")).toBe(false);
  });
  test("an empty list is fine, a changed page is not", () => {
    expect(parseMakro("<script>window.__INITIAL_STATE__ = {};</script>")).toEqual({ items: [], rows: 0, total: 0, pages: 0 });
    expect(() => parseMakro("<html></html>")).toThrow("no page data");
    expect(() => parseMakro(html.replace("Showing", "Now"))).toThrow("how many products");
    expect(() => parseMakro(html.slice(0, 2000))).toThrow("cut off");
  });
  test("only paths that robots.txt allows", async () => {
    const seen: string[] = [];
    const units = await makro.units(http(() => new Response(html)));
    expect(new Set(units.map((u) => u.key)).size).toBe(units.length);
    await makro.page(http(() => new Response(html), seen), units[0]!, 1);
    expect(seen).toEqual(["https://www.makro.co.za/food-products/papad/pr?sid=eat,8qh&page=2"]);
  });
});

describe("Wellness Warehouse", () => {
  const { items, rows } = parseWellness(shop);
  test("food is kept, supplements are not", () => {
    expect(rows).toBe(5);
    expect(items.some((i) => /Protein/.test(i.name))).toBe(false);
  });
  test("each size of one product gets its own name, size, price and link", () => {
    const [small, big] = items.filter((i) => /Herbamare/.test(i.name));
    expect(small).toMatchObject({ name: "A Vogel - Herbamare 125g", sizeText: "125g", price: 10995 });
    expect(big).toMatchObject({ name: "A Vogel - Herbamare 250g", sizeText: "250g", price: 17995, url: "https://wellnesswarehouse.com/products/a-vogel-herbamare-00203956127072?variant=60712848556402" });
  });
  test("a product with two different sizes is left out", () => expect(items.some((i) => /Chocolate Orange/.test(i.name))).toBe(false));
  test("4 x 40g is the same size as 160g", () => {
    const p = structuredClone(shop.products[0]);
    Object.assign(p, { title: "Oat Bars 4 x 40g" });
    p.variants[0].title = "N/A / 160g";
    expect(parseWellness({ products: [p] }).items).toHaveLength(1);
  });
  test("asks for another page only after a full one", async () => {
    const page = (n: number) => http(() => Response.json({ products: Array(n).fill(shop.products[0]) }));
    const unit = { key: "all", name: "" };
    expect(await wellnessWarehouse.page(page(250), unit, 0)).toMatchObject({ pages: 2, rows: 250 });
    expect(await wellnessWarehouse.page(page(12), unit, 1)).toMatchObject({ pages: 2, rows: 12, total: 262 });
  });
  test("a changed answer is an error", () => expect(() => parseWellness({})).toThrow("no product list"));
});

test("Makro is switched off", () => expect(EXTRA_ADAPTERS.map((a) => a.id)).not.toContain("makro"));

test("a store that refuses stops the run", async () => {
  for (const a of [...EXTRA_ADAPTERS, ...SWITCHED_OFF]) {
    const refusing = http(() => new Response("", { status: 403 }));
    const [unit] = await a.units(refusing);
    await expect(a.page(refusing, unit!, 0)).rejects.toBeInstanceOf(StoreRefused);
  }
});
