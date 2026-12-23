/**
 * For checking by eye which product stands for which ingredient: `bun pipeline/meals/report.ts [data folder]`.
 * One line per ingredient and store: what the smallest recipe buys, and what a big shop buys.
 */
import { rand, sizeText } from "@tt/shared/format";
import { Till, usualCupboard } from "@tt/shared/meals/price";
import { RECIPES } from "@tt/shared/meals/recipes/index";
import { readBuilt } from "../check-data.ts";
import { buildMeals } from "./build.ts";

const built = readBuilt(process.argv[2]), m = buildMeals(built), stores = built.meta.stores.map((s) => s.id);
const till = new Till(m.ingredients, { stores, cards: [], have: new Set() });
for (const i of m.ingredients) {
  const uses = RECIPES.flatMap((r) => r.uses.filter((u) => u.key === i.key).map((u) => u.qty)).sort((a, b) => a - b), mid = uses[uses.length >> 1]!;
  console.log(`\n${i.key}  (${uses.length} recipes, usually ${sizeText(mid, i.unit)})`);
  for (const s of stores) {
    const seen = new Set<number>();
    for (const need of [mid, mid * 4]) for (const l of till.buy(i.key, s, need)?.lines ?? []) {
      if (seen.has(l.pack.id)) continue;
      seen.add(l.pack.id);
      console.log(`  ${s.padEnd(10)} ${l.pack.name}  ${l.pack.loose ? "per kg" : sizeText(l.pack.size, i.unit)}${l.pack.guess ? " (guess)" : ""}  ${rand(l.pack.price)}`);
    }
  }
}
console.log(`\n${m.recipes.length} of ${RECIPES.length} recipes priced; cupboard: ${[...usualCupboard(m.ingredients)].join(", ")}`);
for (const r of [...m.recipes].sort((a, b) => a.base!.serving - b.base!.serving)) console.log(`${rand(r.base!.serving).padStart(8)} a serving  ${rand(r.base!.till).padStart(9)} at ${r.base!.store.padEnd(10)} ${r.name} (${r.serves})`);
for (const r of RECIPES) if (!m.recipes.some((x) => x.id === r.id)) console.log(`NOT PRICED ${r.id}: ${till.bills(new Map(r.uses.map((u) => [u.key, u.qty]))).map((b) => `${b.store} lacks ${b.missing.join("+")}`).join("; ")}`);
