import { describe, expect, test } from "bun:test";
import { checkDigit } from "./barcode.ts";
import { draw, random, type Look } from "./draw.ts";
import { findBarcode, toGrey } from "./ean.ts";

const r = random(11), full = (b: string) => b + checkDigit(b);
const next = (n = 13) => full((n === 8 ? "" : "952") + Array.from({ length: n === 8 ? 7 : n - 4 }, () => Math.floor(r() * 10)).join(""));
const small = { width: 360, height: 270 };
/** All must be read, and right. */
function all(name: string, look: () => Look, n = 8, len = 13) {
  test(name, () => { for (let i = 0; i < n; i++) { const code = next(len), l = { ...small, bar: 2, seed: i + 1, ...look() }; expect(findBarcode(draw(code, l))?.code, `${code} ${JSON.stringify(l)}`).toBe(code); } });
}
describe("reads a barcode", () => {
  all("held straight", () => ({}));
  all("at any angle", () => ({ angle: r() * 360 }), 16);
  all("small: 1.3 pixels a bar", () => ({ bar: 1.3, angle: r() * 10 - 5 }));
  all("in a dark shop, with grain", () => ({ dark: 8, light: 32, noise: 9, angle: r() * 30 - 15 }));
  all("half in the shadow", () => ({ shade: 0.3, noise: 8, angle: r() * 30 - 15 }));
  all("washed out by a lamp", () => ({ dark: 170, light: 220, noise: 6, glare: true }));
  all("a little out of focus", () => ({ blur: 1.1 }));
  all("short codes (8 digits)", () => ({ angle: r() * 360 }), 10, 8);
  test("each first digit of a 13-digit code", () => { for (let d = 0; d < 10; d++) { const c = full(`${d}12345678901`); expect(findBarcode(draw(c, small))?.code).toBe(c); } });
  test("American 12-digit codes come out with a zero in front", () => expect(findBarcode(draw("036000291452", small))?.code).toBe("0036000291452"));
});
describe("does not make things up", () => {
  test("noise, stripes and plain paper", () => {
    let found = 0;
    for (let i = 0; i < 60; i++) {
      const data = new Uint8Array(320 * 240), period = 2 + r() * 9, kind = i % 3;
      for (let y = 0; y < 240; y++) for (let x = 0; x < 320; x++) data[y * 320 + x] = kind === 0 ? r() * 255 : kind === 1 ? (Math.floor(x / period) % 2 ? 220 : 30) + r() * 20 : 200 + r() * 10;
      if (findBarcode({ data, width: 320, height: 240 })) found++;
    }
    expect(found).toBe(0);
  });
  test("random bars of whole widths, as in other kinds of barcode", () => {
    let sure = 0;
    for (let i = 0; i < 150; i++) {
      const rowData = new Uint8Array(400).fill(230); let x = 40, dark = true;
      while (x < 360) { const n = 3 * (1 + Math.floor(r() * 4)); if (dark) rowData.fill(25, x, Math.min(360, x + n)); x += n; dark = !dark; }
      const data = new Uint8Array(400 * 60); for (let y = 0; y < 60; y++) data.set(rowData, y * 400);
      if (findBarcode({ data, width: 400, height: 60 })) sure++;
    }
    expect(sure).toBe(0);
  });
  test("much too blurred: nothing, rather than something wrong", () => { for (let i = 0; i < 6; i++) { const c = next(), f = findBarcode(draw(c, { ...small, bar: 2, blur: 2.4, noise: 10, seed: i })); expect(f === null || f.code === c).toBe(true); } });
  test("a picture that is too small", () => expect(findBarcode({ data: new Uint8Array(100), width: 10, height: 10 })).toBeNull());
});
test("stops when its time is up", () => { let t = 0; expect(findBarcode({ data: new Uint8Array(320 * 240), width: 320, height: 240 }, { budget: 5, now: () => (t += 3) })).toBeNull(); expect(t).toBeLessThan(15); });
test("colour to grey", () => expect([...toGrey(new Uint8ClampedArray([255, 255, 255, 255, 0, 0, 0, 255, 0, 255, 0, 255]), 3, 1).data]).toEqual([255, 0, 149]));
