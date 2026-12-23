/**
 * Barcodes on packs: reading the digits, and the small file that says which product a barcode belongs to (data/barcodes.json).
 * The file is loaded only when somebody scans. Pure; used in the browser and by the exporter.
 */

/** data/barcodes.json. Barcodes from low to high; both lists are in the same order. */
export interface BarcodeFile {
  v: 1;
  /** How many. */
  n: number;
  /** The steps between barcodes without their check digit, base 36, comma between. 0 = the same barcode again (a second product). */
  codes: string;
  /** Product ids, base 36, comma between. */
  ids: string;
}

/** The last digit of a barcode follows from the others. `body` is the barcode without it. */
export function checkDigit(body: string): number {
  let sum = 0;
  for (let i = 0; i < body.length; i++) sum += Number(body[body.length - 1 - i]) * (i % 2 ? 1 : 3);
  return (10 - (sum % 10)) % 10;
}

export type BarcodeRead =
  /** `code` has no zeros in front: a 12-digit American code and its 13-digit form are the same. */
  | { ok: true; code: string }
  /** `shop` = printed by the shop itself (weighed goods), so it means nothing anywhere else. */
  | { ok: false; why: "short" | "wrong" | "shop" };

/** Digits as scanned or typed. "wrong" = the check digit does not fit, so at least one digit was misread. */
export function readBarcode(raw: string): BarcodeRead {
  const all = raw.replace(/[\s-]/g, "");
  if (!/^\d+$/.test(all) || all.length > 14) return { ok: false, why: "wrong" };
  const code = all.replace(/^0+/, "");
  if (all.length < 8 || code.length < 7) return { ok: false, why: "short" };
  if (checkDigit(code.slice(0, -1)) !== Number(code.at(-1))) return { ok: false, why: "wrong" };
  if (code.length === 13 && code[0] === "2") return { ok: false, why: "shop" };
  return { ok: true, code };
}

/** Pairs of [barcode, product id], in any order. Leave out codes that `readBarcode` refuses. */
export function packBarcodes(pairs: Iterable<readonly [string, number]>): BarcodeFile {
  const seen = new Set<string>(), rows: [number, number][] = [];
  for (const [code, id] of pairs) {
    const k = `${code}|${id}`;
    if (seen.has(k)) continue;
    seen.add(k);
    rows.push([Number(code.slice(0, -1)), id]);
  }
  rows.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  let last = 0;
  const codes = rows.map(([c]) => { const step = c - last; last = c; return step.toString(36); });
  return { v: 1, n: rows.length, codes: codes.join(","), ids: rows.map((r) => r[1].toString(36)).join(",") };
}

export class Barcodes {
  readonly #codes: Float64Array;
  readonly #ids: Uint32Array;
  constructor(f: BarcodeFile) {
    if (f?.v !== 1 || typeof f.codes !== "string" || typeof f.ids !== "string") throw new Error("barcodes: unknown version");
    const steps = f.n ? f.codes.split(",") : [], ids = f.n ? f.ids.split(",") : [];
    if (steps.length !== f.n || ids.length !== f.n) throw new Error("barcodes: the file is not complete");
    this.#codes = new Float64Array(f.n);
    this.#ids = new Uint32Array(f.n);
    let at = 0;
    for (let i = 0; i < f.n; i++) { at += parseInt(steps[i]!, 36); this.#codes[i] = at; this.#ids[i] = parseInt(ids[i]!, 36); }
  }
  get size(): number { return this.#codes.length; }
  /** Every product that has a barcode. */
  ids(): number[] { return [...new Set(this.#ids)]; }
  /** Product ids for a code from `readBarcode`; mostly one, sometimes two when shops describe the same pack differently. */
  find(code: string): number[] {
    const want = Number(code.slice(0, -1)), c = this.#codes, out: number[] = [];
    let lo = 0, hi = c.length;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (c[mid]! < want) lo = mid + 1; else hi = mid; }
    for (; lo < c.length && c[lo] === want; lo++) out.push(this.#ids[lo]!);
    return out;
  }
}
