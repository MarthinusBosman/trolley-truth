/**
 * Finds an EAN-13, UPC-A or EAN-8 barcode in a grey picture, for browsers that have no barcode reader of their own.
 * No dependencies, no WebAssembly (our security rules don't allow it), a few KB.
 *
 * How the bars of a digit are compared with the known patterns, and how far off they may be, comes from ZXing
 * (https://github.com/zxing/zxing, core/oned/UPCEANReader.java, Copyright 2008 ZXing authors, Apache License 2.0;
 * licence text in LICENSE-ZXING.txt next to this file). Rewritten in TypeScript and changed: it works on exact edges instead
 * of whole pixels, and it lays lines over the picture at many angles, so the phone need not be held straight.
 */
import { checkDigit } from "./barcode.ts";

export interface Grey { data: Uint8Array | Uint8ClampedArray; width: number; height: number }
export interface Found { code: string; /** How many lines read the same thing. */ lines: number }

/** Widths of space, bar, space, bar for the digits 0-9 ("L"). Mirrored they are the "G" patterns. */
const L = [[3, 2, 1, 1], [2, 2, 2, 1], [2, 1, 2, 2], [1, 4, 1, 1], [1, 1, 3, 2], [1, 2, 3, 1], [1, 1, 1, 4], [1, 3, 1, 2], [1, 2, 1, 3], [3, 1, 1, 2]] as const;
const LG = [...L, ...L.map((p) => [...p].reverse())];
/** Which of the first six digits use "G" says what the very first digit is. */
const FIRST = [0x00, 0x0b, 0x0d, 0x0e, 0x13, 0x19, 0x1c, 0x15, 0x16, 0x1a];
const MAX_AVERAGE = 0.48, MAX_ONE = 0.7;
const GUARD = [1, 1, 1], MIDDLE = [1, 1, 1, 1, 1];

/** How far the runs from `at` are from the pattern, in parts of a bar; Infinity when any single one is too far off. */
function off(runs: Float64Array, at: number, pattern: readonly number[]): number {
  let total = 0, parts = 0;
  for (let i = 0; i < pattern.length; i++) { total += runs[at + i]!; parts += pattern[i]!; }
  const unit = total / parts;
  let sum = 0;
  for (let i = 0; i < pattern.length; i++) {
    const d = Math.abs(runs[at + i]! - pattern[i]! * unit);
    if (d > MAX_ONE * unit) return Infinity;
    sum += d;
  }
  return sum / total;
}
function digit(runs: Float64Array, at: number, patterns: readonly (readonly number[])[]): number {
  let best = MAX_AVERAGE, which = -1;
  for (let i = 0; i < patterns.length; i++) { const d = off(runs, at, patterns[i]!); if (d < best) { best = d; which = i; } }
  return which;
}
const width = (runs: Float64Array, at: number, n: number) => { let s = 0; for (let i = 0; i < n; i++) s += runs[at + i]!; return s; };

/** `runs`: widths of light, dark, light, ... starting with light. `n` of them are used. */
export function readRuns(runs: Float64Array, n: number): string | null {
  // An EAN-13 is 59 runs from guard to guard, an EAN-8 is 43; both need light on either side.
  for (let s = 1; s + 43 < n; s += 2) {
    if (off(runs, s, GUARD) > MAX_AVERAGE) continue;
    const unit = width(runs, s, 3) / 3;
    if (runs[s - 1]! < unit * 3) continue;
    const long = s + 59 < n ? body(runs, s + 3, 6, unit) : null;
    if (long) return long;
    const short = body(runs, s + 3, 4, unit);
    if (short) return short;
  }
  return null;
}
function body(runs: Float64Array, from: number, half: 4 | 6, unit: number): string | null {
  let at = from, text = "", g = 0;
  for (let i = 0; i < half; i++, at += 4) {
    // The bars of one code are all about the same size: a cheap test that throws out most of what is not a barcode.
    const w = width(runs, at, 4) / 7;
    if (w > unit * 1.7 || w < unit * 0.55) return null;
    const d = digit(runs, at, half === 6 ? LG : L);
    if (d < 0) return null;
    if (d > 9) g |= 1 << (half - 1 - i);
    text += d % 10;
  }
  if (off(runs, at, MIDDLE) > MAX_AVERAGE) return null;
  at += 5;
  for (let i = 0; i < half; i++, at += 4) {
    const w = width(runs, at, 4) / 7;
    if (w > unit * 1.7 || w < unit * 0.55) return null;
    const d = digit(runs, at, L);
    if (d < 0) return null;
    text += d;
  }
  if (off(runs, at, GUARD) > MAX_AVERAGE) return null;
  if (runs[at + 3]! < unit * 3) return null;
  if (half === 6) { const first = FIRST.indexOf(g); if (first < 0) return null; text = first + text; }
  return checkDigit(text.slice(0, -1)) === Number(text.at(-1)) ? text : null;
}

/** Less difference than this between light and dark (of 255) is a plain surface, not bars. */
const MIN_CONTRAST = 14;

/** Working memory for one line, so a frame makes no garbage. */
class Line {
  v = new Float32Array(0); s = new Float32Array(0); lo = new Float32Array(0); hi = new Float32Array(0);
  runs = new Float64Array(0); back = new Float64Array(0);
  fit(n: number) {
    if (this.v.length >= n) return;
    this.v = new Float32Array(n); this.s = new Float32Array(n); this.lo = new Float32Array(n); this.hi = new Float32Array(n);
    this.runs = new Float64Array(n + 3); this.back = new Float64Array(n + 3);
  }
}

/** Reads the picture along a line, one step per pixel, taking the average of three neighbours across it against noise. */
function sample(img: Grey, x0: number, y0: number, dx: number, dy: number, n: number, out: Float32Array) {
  const { data, width: w, height: h } = img;
  for (let i = 0; i < n; i++) {
    let sum = 0;
    for (let k = -1; k <= 1; k++) {
      let x = x0 + dx * i - dy * k, y = y0 + dy * i + dx * k;
      x = x < 0 ? 0 : x > w - 1.001 ? w - 1.001 : x; y = y < 0 ? 0 : y > h - 1.001 ? h - 1.001 : y;
      const xi = x | 0, yi = y | 0, fx = x - xi, fy = y - yi, p = yi * w + xi, q = yi + 1 < h ? p + w : p, r = xi + 1 < w ? 1 : 0;
      sum += (data[p]! * (1 - fx) + data[p + r]! * fx) * (1 - fy) + (data[q]! * (1 - fx) + data[q + r]! * fx) * fy;
    }
    out[i] = sum / 3;
  }
}
/** Lowest and highest value within `r` steps, for every step. */
function envelope(v: Float32Array, n: number, r: number, lo: Float32Array, hi: Float32Array) {
  // Blocks of r, then the three blocks around each step: near enough, and quick.
  const blocks = Math.ceil(n / r), bl: number[] = [], bh: number[] = [];
  for (let b = 0; b < blocks; b++) {
    let a = Infinity, z = -Infinity;
    for (let i = b * r, e = Math.min(n, i + r); i < e; i++) { const x = v[i]!; if (x < a) a = x; if (x > z) z = x; }
    bl.push(a); bh.push(z);
  }
  for (let i = 0; i < n; i++) {
    const p = i / r - 0.5, b = Math.max(0, Math.min(blocks - 1, Math.floor(p))), c = Math.min(blocks - 1, b + 1), f = Math.max(0, Math.min(1, p - b));
    // Between two blocks the values slide over, so a shadow across the pack gives no false edge.
    lo[i] = bl[b]! * (1 - f) + bl[c]! * f; hi[i] = bh[b]! * (1 - f) + bh[c]! * f;
  }
}
/** Turns a line into widths of light and dark, with edges measured between pixels. Returns how many. */
function toRuns(l: Line, n: number, r: number, sharp: boolean): number {
  let v = l.v;
  if (sharp) {
    // Out of focus: lift what differs from its surroundings.
    const s = l.s;
    for (let i = 0; i < n; i++) { const a = v[i - 2 < 0 ? 0 : i - 2]!, b = v[i + 2 >= n ? n - 1 : i + 2]!; s[i] = v[i]! * 3 - a - b; }
    v = s;
  }
  envelope(v, n, r, l.lo, l.hi);
  let count = 0, dark = false, from = 0, before = 0;
  for (let i = 0; i < n; i++) {
    const range = l.hi[i]! - l.lo[i]!, d = v[i]! - (l.hi[i]! + l.lo[i]!) / 2;
    const now = range < MIN_CONTRAST ? false : d < 0;
    if (now !== dark) {
      const edge = i === 0 ? 0 : before === d ? i : i - 1 + Math.max(0, Math.min(1, before / (before - d)));
      l.runs[count++] = edge - from; from = edge; dark = now;
    }
    before = d;
  }
  l.runs[count++] = n - from;
  if (dark) l.runs[count++] = 0;
  return count;
}

/** Degrees. Most people hold the phone straight or a quarter turned, so those come first. */
const ANGLES = [0, 90, 15, -15, 75, 105, 30, -30, 60, 120, 45, 135];
/** An EAN-8 has only seven digits and a check, so more lines must agree. */
const ENOUGH = (code: string) => (code.length > 8 ? 2 : 4);
const line = new Line();

export interface FindOptions { /** Stop after this many milliseconds. */ budget?: number; now?: () => number }
/** The barcode in the picture, or null. Both ways up. */
export function findBarcode(img: Grey, o: FindOptions = {}): Found | null {
  const now = o.now ?? (() => performance.now()), end = o.budget ? now() + o.budget : Infinity;
  const { width: w, height: h } = img, votes = new Map<string, number>();
  if (w < 40 || h < 10) return null;
  for (const deg of ANGLES) {
    const a = (deg * Math.PI) / 180, dx = Math.cos(a), dy = Math.sin(a);
    // Lines side by side, over the whole picture, from the middle outwards.
    const reach = (Math.abs(dy) * w + Math.abs(dx) * h) / 2, steps = 12;
    for (let k = 0; k < steps; k++) {
      const away = (((k + 1) >> 1) * (k % 2 ? 1 : -1) * reach * 1.7) / steps, cx = w / 2 - dy * away, cy = h / 2 + dx * away;
      const [t0, t1] = clip(cx, cy, dx, dy, w - 1, h - 1), n = Math.floor(t1 - t0);
      if (n < 60) continue;
      line.fit(n + 1);
      sample(img, cx + dx * t0, cy + dy * t0, dx, dy, n, line.v);
      for (const [part, sharp] of [[14, false], [26, true], [40, false]] as const) {
        const count = toRuns(line, n, Math.max(6, Math.round(n / part)), sharp);
        if (count < 45) continue;
        const code = readRuns(line.runs, count) ?? readRuns(reversed(line, count), count);
        if (!code) continue;
        const c = (votes.get(code) ?? 0) + 1;
        votes.set(code, c);
        if (c >= ENOUGH(code)) return { code, lines: c };
        break;
      }
      if (now() > end) return best(votes);
    }
  }
  return best(votes);
}
function reversed(l: Line, n: number): Float64Array {
  for (let i = 0; i < n; i++) l.back[i] = l.runs[n - 1 - i]!;
  return l.back;
}
/** One line alone is only a hint: the caller must see it again in another picture. For a short code it is not even that. */
function best(votes: Map<string, number>): Found | null {
  let win: Found | null = null, tie = false;
  for (const [code, lines] of votes) { if (code.length < 9 && lines < 2) continue; if (!win || lines > win.lines) { win = { code, lines }; tie = false; } else if (lines === win.lines) tie = true; }
  return tie ? null : win;
}
/** Where a line through (x, y) enters and leaves the picture, in steps from that point. */
function clip(x: number, y: number, dx: number, dy: number, w: number, h: number): [number, number] {
  let a = -Infinity, b = Infinity;
  for (const [p, d, m] of [[x, dx, w], [y, dy, h]] as const) {
    if (Math.abs(d) < 1e-9) { if (p < 0 || p > m) return [0, 0]; continue; }
    const s = (0 - p) / d, e = (m - p) / d;
    a = Math.max(a, Math.min(s, e)); b = Math.min(b, Math.max(s, e));
  }
  return b > a ? [a, b] : [0, 0];
}

/** Colour picture to grey, the way eyes see it. */
export function toGrey(rgba: Uint8ClampedArray, width: number, height: number, into?: Uint8Array): Grey {
  const n = width * height, data = into && into.length >= n ? into : new Uint8Array(n);
  for (let i = 0, p = 0; i < n; i++, p += 4) data[i] = (rgba[p]! * 77 + rgba[p + 1]! * 150 + rgba[p + 2]! * 29) >> 8;
  return { data, width, height };
}
