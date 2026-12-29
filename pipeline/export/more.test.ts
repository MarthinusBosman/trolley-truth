import { describe, expect, test } from "bun:test";
import { unpackRow } from "@tt/shared/price";
import { demoSource } from "../demo.ts";
import { build } from "./build.ts";
import { moreWords } from "./more.ts";

const more = (name: string, others: string[], brand: string | null = null) => moreWords({ name, brand, variant: null }, [name, ...others]);
describe("words that only another shop's title has", () => {
  test("in the order of the titles, once, folded", () => expect(more("Duck Deep Action Gel Citrus 500ml", ["Duck Toilet Cleaners Citrus 500ml", "Duck Toilet Cleaner Fresh"], "Duck")).toBe("toilet cleaner fresh"));
  test("nothing new: no words", () => { expect(more("Koo Baked Beans 410g", ["KOO Baked Beans Tin 410 g", "Koo Baked Bean 410g x 1"])).toBeNull(); expect(more("Koo Baked Beans 410g", [])).toBeNull(); });
  test("shops, sizes, packaging and offers are left out", () => expect(more("Omo Auto 2kg", ["Omo Auto Washing Powder 2kg Online Only Save Assorted Bag Clicks"])).toBe("washing powder"));
  test("a present is no part of it, \"gluten free\" is", () => {
    expect(more("Ricoffy 750g", ["Ricoffy 750g Free Cup"])).toBeNull(); expect(more("Ricoffy 750g", ["Ricoffy Coffee 750g + free mug inside"])).toBe("coffee inside");
    expect(more("Nando's Perinaise 25g", ["Nando's Gluten Free Perinaise 25g"])).toBe("gluten free");
  });
  test("what a title denies keeps its \"free\", also next to a title that has it, and white marks are nothing white", () => {
    expect(more("Lil-Lets Intimate Care Gel Wash 150ml", ["Lil-Lets Alcohol Free Gel Wash 150ml Fragrance Free"])).toBe("alcohol free fragrance free");
    expect(more("Lil-Lets Intimate Care Gel Wash 150ml", ["Lil-Lets Gel Wash 150ml Fragrance Free", "Lil-Lets Gel Wash Fragrance 150ml"])).toBe("fragrance free fragrance");
    expect(more("Dove Invisible Dry Body Spray 150ml", ["Dove Invisible Dry Anti White Marks Body Spray 150ml"])).toBe("anti mark");
  });
  test("written as two words or as one is the same", () => { expect(more("Reboost Blackcurrant 500ml", ["Reboost Black Currant 500ml"])).toBeNull(); expect(more("Ouma Buttermilk Rusks", ["Ouma Butter Milk Rusks"])).toBeNull(); expect(more("Weet Bix 900g", ["Weetbix 900g"])).toBeNull(); });
  test("but two words that people type apart stay", () => expect(more("Handy Andy Multipurpose Cream 750ml", ["Handy Andy Multi Purpose Cream 750 ml"])).toBe("multi purpose"));
  test("short words that are part of a name stay", () => expect(more("Pantene Smooth 800ml", ["Pantene Pro-V Smooth 800 ml"])).toBe("pro v"));
  test("the export puts them at the end of the row, next to the VAT flag, and only where there are any", () => {
    const src = demoSource(), before = build(src), row = before.index.products.find((r) => r[9].length > 1 && r[10] === 1)!, plain = before.index.products.find((r) => r[9].length > 1 && r[10] === undefined && r[11] === undefined)!;
    const items = [row, plain].map((r) => src.items.findLast((i) => i.productId === r[0])!); for (const i of items) i.name += " Zebra";
    const after = new Map(build(src).index.products.map((r) => [r[0], r])); expect(after.get(row[0])![10]).toBe(1); expect(after.get(plain[0])![10]).toBe(0);
    for (const r of [row, plain]) { const n = after.get(r[0])!; expect(n[11]!.split(" ")).toContain("zebra"); const c = unpackRow(n, before.meta.stores, before.types.types); expect(c.vat0).toBe(r[10] === 1); expect(c.more).toBe(n[11]!); }
  });
});
