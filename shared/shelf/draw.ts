/** Draws barcodes for the tests: any angle, size, focus, light and noise. Not used by the website. */
import type { Grey } from "./ean.ts";

const L = ["0001101", "0011001", "0010011", "0111101", "0100011", "0110001", "0101111", "0111011", "0110111", "0001011"];
const flip = (s: string) => [...s].map((c) => (c === "1" ? "0" : "1")).join("");
const turn = (s: string) => [...s].reverse().join("");
const PARITY = ["LLLLLL", "LLGLGG", "LLGGLG", "LLGGGL", "LGLLGG", "LGGLLG", "LGGGLL", "LGLGLG", "LGLGGL", "LGGLGL"];

/** 13 or 8 digits (12 = an American code, drawn as 13 with a zero in front) -> bars, "1" is dark. */
export function bars(code: string): string {
  const c = code.length === 12 ? `0${code}` : code;
  const each = (part: string) => part.split(""), left = (d: string, p: string) => (p === "L" ? L[+d]! : turn(flip(L[+d]!)));
  if (c.length === 13) return `101${each(c.slice(1, 7)).map((d, i) => left(d, PARITY[+c[0]!]![i]!)).join("")}01010${each(c.slice(7)).map((d) => flip(L[+d]!)).join("")}101`;
  if (c.length === 8) return `101${each(c.slice(0, 4)).map((d) => L[+d]!).join("")}01010${each(c.slice(4)).map((d) => flip(L[+d]!)).join("")}101`;
  throw new Error(`cannot draw ${code}`);
}

export interface Look {
  width?: number; height?: number;
  /** Pixels per thinnest bar. */
  bar?: number;
  /** Degrees, clockwise. */
  angle?: number;
  /** Middle of the code, as a part of the picture. */
  at?: [number, number];
  dark?: number; light?: number;
  /** How far light spreads, in pixels: out of focus. */
  blur?: number;
  /** Random grain, +/- this much. */
  noise?: number;
  /** Light falls off to this share at the right edge: a shadow over the pack. */
  shade?: number;
  /** A bright spot from a lamp over part of the bars. */
  glare?: boolean;
  seed?: number;
}
export function random(seed: number) {
  return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export function draw(code: string, o: Look = {}): Grey {
  const { width = 640, height = 480, bar = 3, angle = 0, at = [0.5, 0.5], dark = 30, light = 225, blur = 0, noise = 0, shade = 1, glare = false, seed = 1 } = o;
  const b = bars(code), long = b.length * bar, tall = long * 0.65, quiet = bar * 9, r = random(seed);
  const a = (angle * Math.PI) / 180, cos = Math.cos(a), sin = Math.sin(a), S = 3;
  let img = new Float32Array(width * height);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    let sum = 0;
    for (let sy = 0; sy < S; sy++) for (let sx = 0; sx < S; sx++) {
      const px = x + (sx + 0.5) / S - 0.5 - at[0] * width, py = y + (sy + 0.5) / S - 0.5 - at[1] * height;
      const u = px * cos + py * sin + long / 2, v = -px * sin + py * cos + tall / 2;
      if (u < -quiet || u > long + quiet || v < -bar * 4 || v > tall + bar * 4) sum += light * 0.55 + dark * 0.45; // the pack around the white label
      else if (u < 0 || u >= long || v < 0 || v > tall) sum += light;
      else sum += b[Math.floor(u / bar)] === "1" ? dark : light;
    }
    img[y * width + x] = sum / (S * S);
  }
  if (blur > 0) {
    const n = Math.ceil(blur * 2.5), k = Array.from({ length: 2 * n + 1 }, (_, i) => Math.exp(-((i - n) ** 2) / (2 * blur * blur))), t = k.reduce((p, q) => p + q, 0);
    for (const [dx, dy] of [[1, 0], [0, 1]] as const) {
      const out = new Float32Array(img.length);
      for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
        let sum = 0;
        for (let i = -n; i <= n; i++) sum += img[Math.min(height - 1, Math.max(0, y + dy * i)) * width + Math.min(width - 1, Math.max(0, x + dx * i))]! * k[i + n]!;
        out[y * width + x] = sum / t;
      }
      img = out;
    }
  }
  const data = new Uint8Array(img.length);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    let v = img[y * width + x]! * (1 - (1 - shade) * (x / width));
    if (glare) v += 200 * Math.exp(-(((x - width * 0.6) / (width * 0.07)) ** 2) - ((y - height * 0.4) / (height * 0.12)) ** 2);
    data[y * width + x] = Math.max(0, Math.min(255, v + (r() + r() - 1) * noise));
  }
  return { data, width, height };
}
