/**
 * The words that only another shop's title has. A joined product shows one title, and without these a search for "duck toilet" misses the block that
 * Checkers calls "Duck Citrus" and Clicks "Duck Toilet Cleaner Citrus": every join would hide a product from somebody's words.
 */
import type { IndexRow } from "@tt/shared/types";
import { inSearch, nameWords } from "@tt/shared/query";
import { says } from "@tt/shared/search-words";
import { fold, foldAll } from "@tt/shared/words";

/** True of any product, a gift next to it, or where to buy it. Nobody looks for a thing by these. */
const EMPTY = new Set(foldAll("new now only online exclusive offer promo promotion save saving bonus gift value approx average avg minimum min max assorted various variety selected random supplied vary varies each unit units count piece pieces pcs pc our your you by from or at ml l g kg mg mm cm m s ea ct pk pnp pick checkers shoprite woolworths clicks dischem dis chem"));
/** What stands after "free" is a present ("free cup"), except where "free" ends the word before it ("gluten free"). */
const WITHOUT = new Set(foldAll("gluten sugar lactose fat alcohol fragrance fluoride cruelty dairy nut wheat soap paraben sulphate sulfate aluminium caffeine gmo oil salt preservative perfume colourant bpa acid tear yeast egg meat latex phosphate ammonia peroxide chlorine free"));
/** The first half of a name in one word, that is something else on its own: blackcurrant, whitewater, buttermilk. */
const PART = new Set(foldAll("black white blue red green gold butter"));

/** What these words weigh on their own, gzipped. PLAN.md has the budget. */
export const moreSize = (rows: readonly IndexRow[]): number => Bun.gzipSync(Buffer.from(rows.flatMap((r) => r[11] ?? []).join("\n"))).length;

/** Left out: sizes and numbers, what the search box skips anyway, empty words and presents. In the order of the titles; null when the shown title says it all. */
export function moreWords(p: { name: string; brand: string | null; variant: string | null }, titles: Iterable<string>): string | null {
  const have = nameWords({ name: p.name, brand: p.brand, variant: p.variant }), out = new Set<string>();
  for (const title of new Set(titles)) {
    if (title === p.name) continue;
    const w = foldAll(title.replace(/\bfree\s*\([^)]*\)/gi, " "));
    for (let i = 0; i < w.length; i++) {
      const x = w[i]!;
      // "Black Currant" next to "Blackcurrant" is no black drink. "Multi Purpose" next to "Multipurpose" is what people type, so that stays.
      if (PART.has(x) && w[i + 1] && have.has(fold(x + w[i + 1]!)) && !says(have, x)) { i++; continue; }
      if (x === "free" && !WITHOUT.has(w[i - 1] ?? "")) { if (/^(?:gift|cup|bag|mug|toy|sample|bottle|spoon|brush|toothbrush|pack|item|holder|case|travel|razor|soap)$/.test(w[i + 1] ?? "")) i++; continue; }
      // "Anti white marks" is nothing white.
      if (w[i - 1] === "anti" && PART.has(x)) continue;
      // "Fragrance free" stays one: the search has to see that this title says there is none in it.
      if (w[i + 1] === "free" && x !== "free" && WITHOUT.has(x) && !says(have, x)) { out.add(`${x} free`); i++; continue; }
      if (!/\d/.test(x) && inSearch(x) && !EMPTY.has(x) && !says(have, x)) out.add(x);
    }
  }
  return out.size ? [...out].join(" ") : null;
}
