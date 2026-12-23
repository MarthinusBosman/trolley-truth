import { expect, test } from "bun:test";
import { Barcodes, readBarcode } from "@tt/shared/shelf/barcode";
import { checkBuilt } from "../check-data.ts";
import { demoBarcode, demoSource } from "../demo.ts";
import { goodBarcode } from "../match/compare.ts";
import { build } from "./build.ts";
import { toFiles } from "./write.ts";

const src = demoSource(), built = build(src), codes = new Barcodes(built.barcodes!);

test("every product at a store that tells its barcodes can be scanned, the others can't", () => {
  const shown = new Set(built.index.products.map((r) => r[0])), told = new Set(src.items.filter((i) => i.barcode && shown.has(i.productId!)).map((i) => i.productId!));
  for (const id of shown) expect(codes.find(demoBarcode(id))).toEqual(told.has(id) ? [id] : []);
  expect(told.size).toBeGreaterThan(300); expect(told.size).toBeLessThan(shown.size);
});
test("the browser and the matcher agree on what a good barcode is", () => {
  for (const raw of ["4006381333931", "4006381333932", "036000291452", "0036000291452", "96385074", "16001234567893", "2001234012345", "2001234012342", "", "123", "00000000", "abc", "0012345678905", "9520000000011"]) {
    const r = readBarcode(raw); expect(r.ok ? r.code : null, raw).toBe(goodBarcode(raw));
  }
});
test("a wrong barcode, a weighed label and a product that is not shown stay out", () => {
  const s = demoSource(), [a, b, c] = s.items.filter((i) => i.barcode);
  const once = (i: typeof a) => s.items.filter((x) => x.productId === i!.productId).length;
  a!.barcode = "4006381333932"; b!.barcode = "2001234012342"; c!.lastSeen = "2026-01-01"; c!.barcode = "4006381333931";
  const f = new Barcodes(build(s).barcodes!);
  expect(f.find("4006381333931")).toEqual([]); expect(f.find("4006381333932")).toEqual([]); expect(f.find("2001234012342")).toEqual([]); expect(once(a)).toBeGreaterThan(0);
});
test("the check stops a barcode that leads nowhere, and an export without the file is still fine", () => {
  const bad = structuredClone(built); bad.barcodes = { v: 1, n: 1, codes: "zz", ids: "zzzz" }; expect(checkBuilt(bad).errors.join()).toContain("barcodes point to a product without a file");
  const half = structuredClone(built); half.barcodes!.n++; expect(checkBuilt(half).errors.join()).toContain("not complete");
  const old = structuredClone(built); delete old.barcodes; expect(checkBuilt(old).errors).toEqual([]); expect(toFiles(old).has("barcodes.json")).toBe(false); expect(toFiles(built).has("barcodes.json")).toBe(true);
});
test("products that became part of another one: only from a number that is gone to one that is there", () => {
  const s = demoSource(), ids = built.index.products.map((r) => r[0]), [a, b] = ids as [number, number];
  s.moved = [[900001, a], [900002, 900003], [b, a]];
  const x = build(s); expect(x.index.moved).toEqual([[900001, a]]); expect(JSON.parse(toFiles(x).get("index.json")!).moved).toEqual([[900001, a]]);
  expect(JSON.parse(toFiles(x, 40_000).get("index.json")!)).toMatchObject({ moved: [[900001, a]], more: expect.arrayContaining(["index-2.json"]) });
  expect("moved" in built.index).toBe(false);
});
