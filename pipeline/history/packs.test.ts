import { describe, expect, test } from "bun:test";
import { addDays } from "@tt/shared/format";
import { DEMO_DAY, demoSource } from "../demo.ts";
import { build } from "../export/build.ts";
import type { Source, SrcItem, SrcProduct, SrcRow } from "../export/source.ts";
import { findShrink } from "../shrink.ts";
import { onlyThisPack } from "./packs.ts";

const src = demoSource(), ago = (n: number) => addDays(DEMO_DAY, -n);
const row = (back: number, price: number, was: number | null = null): SrcRow => ({ day: ago(back), price, was, cardPrice: null, promo: null, inStock: true });
const product: SrcProduct = { id: 1, slug: "p1", name: "Umfula Rice 800g", brand: "Umfula", type: "rice", variant: null, attrs: {}, qty: 800, unit: "g", packs: 1 };
const item = (rows: SrcRow[]): SrcItem => ({ id: 1, store: "pnp", name: "Umfula Rice 800g", url: "https://example.com/x", perKg: false, firstSeen: ago(60), lastSeen: DEMO_DAY, productId: 1, card: null, promoEnds: null, rows });
const source = (rows: SrcRow[], fromQty: number, back: number): Source => ({ ...src, items: [item(rows)], products: [product], gaps: {}, historyFrom: ago(60), sizeChanges: [{ itemId: 1, day: ago(back), fromQty, toQty: 800 }] });
const offer = (s: Source) => Object.values([...build(s).shards.values()][0]!)[0]!.offers[0]!;

describe("a pack that got another size", () => {
  test("a special on the smaller pack is not measured against the price of the bigger one", () => {
    const o = offer(source([row(60, 5000), row(3, 4500, 5000)], 1000, 3));
    expect(o.truth!.verdict).toBe("watching"); expect(o.truth!.why).toContain("size of the pack changed around 20 Dec");
    expect(o.history).toEqual([[ago(3), 4500, 4500]]);
  });
  test("the price that was still up when the size changed goes along", () => expect(offer(source([row(60, 5000), row(2, 4500, 5000)], 1000, 30)).history).toEqual([[ago(30), 5000, 5000], [ago(2), 4500, 4500]]));
  test("a bigger pack for more money is not a price put up", () => expect(offer(source([row(60, 3000), row(20, 5000), row(2, 3100, 5000)], 500, 20)).truth!.verdict).toBe("watching"));
  test("the bigger pack did cost the 'was' price: then not \"we never saw it at\"", () => {
    const why = (old: number) => offer(source([row(100, old), row(65, 4500, 5000)], 1000, 65)).truth!.why;
    expect(why(5000)).toEndWith("a standing offer, not a short special.");
    expect(why(4800)).toEndWith("We never saw it at R50.00 in the 66 days we watched.");
  });
  test("the page about shrinking packs still sees the old price, and only smaller packs", () => {
    expect(build(source([row(60, 5000), row(3, 4900)], 1000, 3)).shrink).toMatchObject([{ fromPrice: 5000, toPrice: 4900 }]);
    expect(findShrink(source([row(60, 5000)], 500, 3))).toEqual([]);
  });
  test("without a change the source stays the same object", () => expect(onlyThisPack(src)).toBe(src));
});
