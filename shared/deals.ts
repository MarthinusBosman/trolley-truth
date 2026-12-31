/**
 * Reads the promotion text a store shows. Only returns a number when the text gives one for THIS product alone;
 * combos with other products, prize draws and vague texts come back as not computable.
 */
import type { CardId, Deal } from "./types.ts";

export type PromoKind = "multi" | "single" | "combo" | "saving" | "other";
export interface Promo {
  kind: PromoKind;
  /** Multi-buy (n >= 2), or n = 1 for a lower price that needs no card. */
  deal: Deal | null;
  /** Lower price for one that needs `card`. */
  cardPrice: number | null;
  card: CardId | null;
  /** True when `deal` or `cardPrice` holds a price that is lower than the shelf price. */
  computable: boolean;
}

const CARDS: [RegExp, CardId][] = [
  [/coffee club/i, "coffee-club"], [/wine club/i, "wine-club"], [/baby club/i, "baby-club"], [/pet club/i, "pet-club"],
  [/smart\s*shopper|smart price/i, "smart-shopper"], [/xtra\s*savings/i, "xtra-savings"], [/club\s*card/i, "clubcard"],
  [/w\s*rewards/i, "wrewards"], [/dis-?chem.*benefit|benefit.*(card|programme)|for youth/i, "dischem-benefits"],
];
const WORD_NUM: Record<string, string> = { one: "1", two: "2", three: "3", four: "4", five: "5", six: "6" };

/** "1 299,99" / "56" / "97.99" -> cents. */
function cents(s: string): number {
  return Math.round(Number(s.replace(/[\s\u00a0]/g, "").replace(/,(\d{2})$/, ".$1").replace(/,/g, "")) * 100);
}
// "1 299.00" and "R1 299" are one number, "R125 100% juice" and "R50 200g" are not.
const MONEY = "(\\d{1,3}(?:[ ,]\\d{3})+(?:[.,]\\d{2}(?!\\d)|(?=\\s*(?:$|[).]|each|per )))|\\d+(?:[.,]\\d{1,2})?)";
const RAND = new RegExp(`\\br\\s?${MONEY}(?!\\s*%)`, "i");
const N_FOR = new RegExp(`(?:^|\\b)(\\d{1,2})(?=\\s|for)(?:\\s+or more)?((?:(?!(?<![a-z])for(?![a-z]))[^\\d])*?)(?<![a-z])for\\s*(?:only\\s+)?(r\\s?)?${MONEY}(\\s*(?:each|ea\\b|per (?:pack|item|unit|bottle|tin|can|box|bag|tub|tube|one)|a (?:pack|piece)))?`, "i");

const SHARE = "(?:each|ea\\b|per (?:pack|item|unit|bottle|tin|can|box|bag|tub|tube|one))";
/** "1 for 96.99", "or 1 for 286 each", and "Sachets 6x14g for 96.99 per pack", where the one is not said. */
const ONE_FOR = new RegExp(`(?:(?<![\\d.,x])1 for\\s*(?:r\\s?)?${MONEY}|[a-z)]\\s+for\\s*(?:r\\s?)?${MONEY}\\s*${SHARE})`, "gi");
/**
 * What one really costs. Some shops (Clicks) give the price with the special in it, and for "1 for 96.99, 2 for 182" that is R91.00: what each costs
 * when you buy two. Then the price of one is the one the text names, or else the shop's price without the special (`was`). Every other row stays as it is.
 */
export function priceOfOne<R extends { price: number; was?: number | null; promo?: string | null }>(r: R): R {
  const { price, was, promo } = r;
  if (!promo || !was || was <= price) return r;
  for (const part of promo.split(/\s*(?:\||;|\n)\s*/)) {
    const shares = [...part.matchAll(new RegExp(N_FOR, "gi"))].filter((m) => +m[1]! > 1).map((m) => (m[5] ? cents(m[4]!) : cents(m[4]!) / +m[1]!)), d = parsePromo(part, was).deal;
    if (d && d.n > 1) shares.push(d.total / d.n);
    if (!shares.some((s) => Math.abs(s - price) <= 1)) continue;
    const one = [...part.matchAll(ONE_FOR)].map((m) => cents((m[1] ?? m[2])!)).find((x) => x > price && x <= was) ?? was;
    return { ...r, price: one, was: one < was ? was : null };
  }
  return r;
}

/**
 * @param text   the promotion as shown, e.g. "Smart Shopper: 2 For R32.00"
 * @param price  shelf price of one, in cents
 * @param opts   card: the card this promotion needs when the store says so outside the text; was: claimed previous price
 */
export function parsePromo(text: string | null | undefined, price: number, opts: { card?: CardId | null; was?: number | null } = {}): Promo {
  const none = (kind: PromoKind, card: CardId | null = null): Promo => ({ kind, deal: null, cardPrice: null, card, computable: false });
  if (!text || !(price > 0)) return none("other");
  // The collector cuts texts at 200 characters: a cut last word could turn "2 for 125" into "2 for 1".
  if (text.length >= 199) text = text.slice(0, text.lastIndexOf(" "));
  // Several promotions in one text: keep the best card price and the best multi-buy.
  const parts = text.split(/\s*(?:\||;|\n)\s*/).filter(Boolean);
  if (parts.length > 1) {
    const all = parts.map((p) => parsePromo(p, price, opts)), found = all.filter((p) => p.computable);
    if (!found.length) return all[0]!;
    const one = found.filter((p) => p.cardPrice).sort((x, y) => x.cardPrice! - y.cardPrice!)[0], many = found.filter((p) => p.deal).sort((x, y) => x.deal!.total / x.deal!.n - y.deal!.total / y.deal!.n)[0];
    // A multi-buy that is no better than the card price each only confuses.
    const deal = many && (!one || many.deal!.total / many.deal!.n < one.cardPrice! || many.deal!.card !== one.card) ? many.deal : null;
    return { kind: (deal ? many! : one!).kind, deal, cardPrice: one?.cardPrice ?? null, card: one?.card ?? many!.card, computable: true };
  }
  let s = ` ${text} `.replace(/\u00a0/g, " ").split("\u00b7")[0]!.toLowerCase();
  const card = CARDS.find(([re]) => re.test(s))?.[1] ?? opts.card ?? null;
  s = s.replace(/^\s*(?:[a-z][a-z' -]{2,30}:\s*)+/, " ").replace(/\((?:smart price|smart shopper|xtra savings)[^)]*\)/g, " ")
    .replace(/\b(one|two|three|four|five|six)\b/g, (m) => WORD_NUM[m]!).replace(/\s+/g, " ").trim();

  const multi = (n: number, total: number): Promo => {
    // A multi-buy must be cheaper than buying singly, and not absurdly so (that would be a misread).
    if (!(n >= 2 && n <= 48) || !(total > 0) || total >= price * n || total < price * n * 0.2) return none("multi", card);
    return { kind: "multi", deal: { n, total: Math.round(total), card }, cardPrice: null, card, computable: true };
  };
  // Buy any 3, cheapest one free: three of this one cost the price of two.
  const free = /\b(?:buy (?:any )?(\d{1,2})\b|(\d{1,2}) ?(?:for|f) ?\d{1,2}\b).*\bcheapest\s*(?:1|item|product)?\s*(?:is |for |item )?free\b/.exec(s);
  if (free) { const n = +(free[1] ?? free[2])!; return n >= 2 && n <= 12 ? multi(n, (n - 1) * price) : none("combo", card); }

  if (/\bcombo\b|\bbundle\b|\bmeal deal\b|\bcompetition\b|\bwin\b|\bstand a chance\b|\bvoucher\b|\bpoints\b|\bcash ?back\b|\bup to\b|\bfrom r/.test(s)) return none("combo", card);
  if (/\b(when|if) you (buy|spend)\b|\bspend r|\bwith (any|every|a|an|the|purchase)\b|\bcheapest\b|\bfree (gift|delivery)\b|\+/.test(s)) return none("combo", card);

  const single = (p: number): Promo => {
    if (!(p > 0) || p >= price || p < price * 0.2) return none("single", card);
    return card ? { kind: "single", deal: null, cardPrice: Math.round(p), card, computable: true }
      : { kind: "single", deal: { n: 1, total: Math.round(p), card: null }, cardPrice: null, card: null, computable: true };
  };
  let m: RegExpExecArray | null;

  // Buy 3, pay for 2
  if ((m = /\b(\d{1,2})\W+(?:and )?pay (?:only )?for (\d{1,2})\b/.exec(s)) && +m[2]! < +m[1]!) return multi(+m[1]!, +m[2]! * price);
  // Buy 1 get 1 free, buy 2 get 1 half price, buy 1 get the 2nd at 50% off
  if ((m = /\bbuy (?:any )?(\d{1,2})\b.*?\bget (?:the |your )?(\d{1,2})(st|nd|rd|th)?\b(.*)$/.exec(s))) {
    const buy = +m[1]!, extra = m[3] ? 1 : +m[2]!, rest = m[4]!;
    if (/^\s*(?:one |item |more |at |for )*free\s*[!.]?$/.test(rest)) return multi(buy + extra, buy * price);
    const off = /half.?price/.test(rest) ? 50 : +(/(\d{1,2}) ?% off/.exec(rest)?.[1] ?? 0);
    if (off && /^\s*(?:one |item |at |for )*(?:half.?price|\d{1,2} ?% off)\s*$/.test(rest)) return multi(buy + extra, buy * price + extra * price * (1 - off / 100));
    return none("combo", card); // free item is something else
  }
  // Buy any 2 save 20%, buy 2 save R10
  if ((m = /\b(?:buy|any|get) (?:any )?(\d{1,2})\b[^%]*?\bsave (r ?)?(\d+(?:[.,]\d{1,2})?) ?(%)?/.exec(s))) {
    const n = +m[1]!, v = Number(m[3]!.replace(",", "."));
    if (m[4]) return multi(n, n * price * (1 - v / 100));
    if (m[2]) return multi(n, n * price - v * 100);
    return none("saving", card);
  }
  // 2 for R56, any 3 for R100, 3 for 2, buy 2 for 250, 3 for R20 each
  if ((m = N_FOR.exec(s))) {
    const n = +m[1]!, words = m[2]!, isRand = !!m[3], v = m[4]!;
    if (/\b(and|with|plus|or)\b|&/.test(words.replace(/mix (?:and|&|or) match/, ""))) return none("combo", card);
    if (!isRand && /^\d{1,2}$/.test(v) && +v < n) return multi(n, +v * price); // 3 for 2
    if (n === 1) {
      // "1 for 96.99 per pack 2 for 182 per offer": the price of one is known already, what follows is the special.
      const one = single(cents(v)), more = s.slice(m.index + m[0].length);
      return one.computable || !/^\D*\d{1,2} for\b/.test(more) ? one : parsePromo(more, price, { ...opts, card });
    }
    // "2 for 182.00 per offer 3 for 254 per offer": the lowest price each, as with offers that stand apart. With other words in between it may be about another product or size.
    const first = multi(n, m[5] ? n * cents(v) : cents(v)), rest = s.slice(m.index + m[0].length), more = first.deal && /^[\s,.;:/-]*(?:(?:per [a-z]+|each|or|and|buy|any)[\s,.;:/-]+)*\d{1,2} for r?\s?\d/.test(rest) ? parsePromo(rest, price, { ...opts, card }).deal : null;
    return more && more.n > 1 && more.total / more.n < first.deal!.total / first.deal!.n ? { ...first, deal: more } : first;
  }
  // Save 10%, save R10, 20% off: only a price when a card must still be swiped and the store shows no was-price (then it is not in the price yet)
  if ((m = /\bsave (r ?)?(\d+(?:[.,]\d{1,2})?) ?(%)?|\b(\d{1,2}) ?% off|\br ?(\d+(?:[.,]\d{1,2})?) off/.exec(s))) {
    if (!card || (opts.was && opts.was > price)) return none("saving", card);
    const pctOff = m[3] ? Number(m[2]) : m[4] ? Number(m[4]) : 0;
    const randOff = m[1] ? Number(m[2]!.replace(",", ".")) * 100 : m[5] ? Number(m[5].replace(",", ".")) * 100 : 0;
    if (!pctOff && !randOff) return none("saving", card);
    return { ...single(pctOff ? price * (1 - pctOff / 100) : price - randOff), kind: "saving" };
  }
  // R97.99, Now R29.99, Only R20
  if ((m = RAND.exec(s)) && /^(?:now|only|just|special|price|member price|card price|for|at|\s|:)*r ?[\d., ]+$/.test(s)) return single(cents(m[1]!));
  return none("other", card);
}
