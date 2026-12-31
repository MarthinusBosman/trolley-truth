/** What every store adapter provides, and the small helpers they share. */
import type { RawItem, StoreId } from "../../shared/types.ts";
import type { Http } from "./http.ts";

/** RawItem plus what the store also gives us and the matcher can use. */
export interface StoreItem extends RawItem { barcode?: string | null; /** Every barcode of the listing when the store gives several; don't count on their order. */ barcodes?: string[] }

/** One list a store is read by: a department, category or facet value. */
export interface Unit { key: string; name: string; data?: any }

export interface PageResult {
  items: StoreItem[];
  /** Products in the store's answer, before we drop what we don't keep. */
  rows: number;
  /** Products the store says the whole list has. */
  total: number;
  pages: number;
}

export interface Adapter {
  id: StoreId;
  name: string;
  /** The lists to read, in order. May ask the store. */
  units(http: Http): Promise<Unit[]>;
  /** One page (from 0) of one list. */
  page(http: Http, unit: Unit, page: number): Promise<PageResult>;
}

/** Rands ("37.99", 37.99) to cents; null for anything that is not a positive price. */
export function cents(v: unknown): number | null {
  const n = typeof v === "number" ? v : typeof v === "string" && v.trim() ? Number(v.replace(/[R\s,]/g, "")) : NaN;
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) : null;
}
export const squash = (v: unknown): string => String(v ?? "").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
export const titleCase = (s: string) => s.replace(/(^|[\s\-/&(])([a-z])/g, (_, a: string, b: string) => a + b.toUpperCase());

/** The day in South Africa (UTC+2, no daylight saving). */
export const saDay = (ms: number): string => new Date(ms + 2 * 3600_000).toISOString().slice(0, 10);
/**
 * The last day of a special, from the moment the store says it ends. Midnight here is 21:59:59 or 22:00 UTC, but some offers of Pick n Pay run from 00:00:00 to 23:59:59 UTC:
 * days typed in without a time zone. Read as a moment that is two in the morning here, a day too late. The date in UTC is the right one for all of these.
 */
export const lastDayOf = (v: unknown): string | null => {
  const ms = typeof v === "number" ? v : typeof v === "string" ? Date.parse(v.replace(/([+-]\d\d)(\d\d)$/, "$1:$2")) : NaN;
  return Number.isFinite(ms) && ms > 0 ? new Date(ms).toISOString().slice(0, 10) : null;
};

/** Machines and gear that stores file between the groceries. Matched against product names. */
export const SKIP_NAME = /\b(breast ?pump|bpump|bottle washer|steri(?:li[sz]er|liser)s?\b.*\b(?:electric|dryer|uv|advanced?)|electric (?:steam )?steri\w*|high ?chair|electric (?:power )?(?:toothbrush(?!.*refill)|shaver)|rechargeable (?:electric )?toothbrush(?!.*refill)|hair ?dryer|airwrap|straightener(?! \d+ ?ml)|food processor|portacot|litter box)\b/i;

/** Never kept, whatever the store files it under. Matched against category names only, not product names. */
export const SKIP_CATEGORY =
  /(?<!non[- ])alcohol|liquor(?!ice)|\bwines?\b(?! gums|.*vinegar)|\bbeers?\b|spirits\b|bubbles|tobacco|nicotine|cigar|\bvap(e|ing)|\btoys?\b|playtime|applian|electronic|electrical|(?<!laundry & |\bfor )cloth(es|ing)\b(?! care| & shoe care)|footwear|(?<!\bfor )shoes\b(?!.*care)|garden|outdoor(?! brooms)|\bdiy\b|stationery|luggage|furniture(?! (?:&? ?shoe )?(?:clean|polish|protect|care))|(?<!edible )flowers|\bplants\b|gift card|car seat|stroller|pram|nursery|maternity wear|bedding|decor\b|makeup|make-up|fragrances?\b(?<!home fragrances?)(?<!room fragrances?)|perfume|airtime|high ?chair|breast pump|pump essentials|power toothbrush|immobili|medical equipment|water filtration|reed diffuser|fitness gear|massager|arousal|leash|harness|pet bowls|dog bowls|\bbooks\b|automotive|motor care|christmas decorations/i;

export const promoText = (parts: (string | null | undefined)[]): string | null => {
  const t = [...new Set(parts.map((p) => squash(p)).filter(Boolean))].join(" | ");
  return t ? t.slice(0, 200) : null;
};

/** Keep only a lower price that makes sense: not above the shelf price, not a tenth of it. */
export const lower = (deal: number | null, shelf: number): number | null =>
  deal != null && Math.round(deal) < shelf && deal >= shelf * 0.1 ? Math.round(deal) : null;

/** A real product barcode with a correct check digit; not a store's own number (20-29…), which other stores use for something else. */
export function barcode(v: unknown): string | null {
  const s = String(v ?? "").trim().replace(/^0+(?=\d{12,13}$)/, "");
  if (!/^(\d{8}|\d{12,14})$/.test(s) || (s.length === 13 && s[0] === "2") || (s.length === 8 && /^[02]/.test(s))) return null;
  const digits = [...s].map(Number), check = digits.pop()!;
  const sum = digits.reverse().reduce((a, d, i) => a + d * (i % 2 ? 1 : 3), 0);
  return (10 - (sum % 10)) % 10 === check ? s : null;
}
