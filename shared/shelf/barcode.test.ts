import { describe, expect, test } from "bun:test";
import { Barcodes, checkDigit, packBarcodes, readBarcode } from "./barcode.ts";

describe("reading a barcode", () => {
  test("a good one, with spaces, and the American form with and without its zero", () => {
    const body = "600123456789", code = body + checkDigit(body);
    expect(readBarcode(code)).toEqual({ ok: true, code });
    expect(readBarcode(`${code.slice(0, 1)} ${code.slice(1, 7)} ${code.slice(7)}`)).toEqual({ ok: true, code });
    expect(readBarcode("036000291452")).toEqual({ ok: true, code: "36000291452" });
    expect(readBarcode("0036000291452")).toEqual({ ok: true, code: "36000291452" });
    expect(readBarcode("96385074")).toEqual({ ok: true, code: "96385074" });
  });
  test("known check digits", () => { expect(checkDigit("400638133393")).toBe(1); expect(checkDigit("03600029145")).toBe(2); expect(checkDigit("9638507")).toBe(4); });
  test("says what is wrong", () => {
    expect(readBarcode("4006381333932")).toEqual({ ok: false, why: "wrong" }); expect(readBarcode("40063")).toEqual({ ok: false, why: "short" }); expect(readBarcode("abc")).toEqual({ ok: false, why: "wrong" });
    expect(readBarcode("")).toEqual({ ok: false, why: "wrong" }); expect(readBarcode("0000000000000")).toEqual({ ok: false, why: "short" });
  });
  test("a label printed in the shop for weighed goods", () => { const b = "200123401234"; expect(readBarcode(b + checkDigit(b))).toEqual({ ok: false, why: "shop" }); });
});

describe("the barcode file", () => {
  const full = (b: string) => b + checkDigit(b);
  const pairs: [string, number][] = [[full("600900000000"), 51000], [full("3600029145"), 7], [full("600100000001"), 3], [full("600100000001"), 9], [full("9638507"), 12], [full("600100000001"), 3], [full("1600100000001"), 44]];
  test("every code comes back with its products, in any order, once", () => {
    const f = packBarcodes(pairs), b = new Barcodes(JSON.parse(JSON.stringify(f)));
    expect(f.n).toBe(6); expect(b.size).toBe(6);
    expect(b.find(full("600100000001"))).toEqual([3, 9]); expect(b.find(full("3600029145"))).toEqual([7]); expect(b.find(full("9638507"))).toEqual([12]); expect(b.find(full("600900000000"))).toEqual([51000]); expect(b.find(full("1600100000001"))).toEqual([44]);
    expect(b.find(full("600100000002"))).toEqual([]); expect(b.find(full("999999999999"))).toEqual([]);
  });
  test("empty and damaged files", () => {
    expect(new Barcodes(packBarcodes([])).find("96385074")).toEqual([]);
    expect(() => new Barcodes({ ...packBarcodes(pairs), n: 9 })).toThrow("not complete"); expect(() => new Barcodes({ v: 2 } as never)).toThrow("version");
  });
});
