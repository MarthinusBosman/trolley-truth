/** What must hold for every recipe text: both languages say the same, nothing on the list is forgotten in the steps, and the food is safe. */
import { describe, expect, test } from "bun:test";
import { af } from "../../web/src/lib/i18n/af.ts";
import { careOf, RAW } from "./care.ts";
import { INGREDIENT, INGREDIENTS } from "./ingredients.ts";
import { RECIPES } from "./recipes/index.ts";
import { matches } from "./sort.ts";
import type { Recipe } from "./types.ts";

const uses = (x: Recipe, k: string) => x.uses.some((u) => u.key === k);
const all = (x: Recipe) => x.steps.join(" ");
const texts = (t: { name: string; ahead?: string; steps: string[]; tip?: string }) => [t.name, t.ahead ?? "", ...t.steps, t.tip ?? ""];

describe("two languages", () => {
  test("the same numbers in every text: amounts, minutes and degrees", () => {
    const numbers = (s: string) => (s.match(/\d+(?:[.,]\d+)?/g) ?? []).map((n) => n.replace(",", ".")).sort().join(" ");
    for (const x of RECIPES) texts(x).forEach((t, i) => expect(numbers(texts(x.af)[i]!), `${x.id}: ${t}`).toBe(numbers(t)));
  });
  test("the same measures and heat in words: half a cup, a teaspoon, an hour, boiling water, low heat, lid on", () => {
    const same: [string, RegExp, RegExp][] = [
      ["cup", /\bcups?\b/gi, /\bkoppies?\b/gi], ["teaspoon", /\bteaspoons?\b/gi, /\bteelepels?\b/gi], ["tablespoon", /\btablespoons?\b/gi, /\beetlepels?\b/gi],
      ["litre", /\blitres?\b/gi, /\bliter\b/gi], ["ml", /\d ml\b/g, /\d ml\b/g], ["mm or cm", /\d [cm]m\b/g, /\d [cm]m\b/g], ["degrees", /°C/g, /°C/g],
      ["minute", /\bminutes?\b/gi, /\bminu(?:te|ut)\b/gi], ["hour", /\bhours?\b/gi, /uur\b/gi], ["half", /\bhalf(?:way)?\b/gi, /\b(?:halwe|helfte|half|halfuur|halfpad|halfgaar|middeldeur)\b/gi],
      ["pinch", /\bpinch\b/gi, /\bknippie\b/gi], ["boiling water", /\bboiling (?:salted )?water\b/gi, /\bkookwater\b|\bkokende soutwater\b/gi], ["cold water", /\bcold water\b/gi, /\bkoue water\b/gi], ["warm water", /\bwarm water\b/gi, /\blouwarm water\b/gi],
      ["low heat or coals", /\blow(?:est)? (?:heat|coals)\b|\bon low\b/gi, /\bla(?:e|agste) (?:hitte|kole)\b|\bhou die hitte laag\b/gi], ["medium", /\bmedium (?:heat|coals)\b/gi, /\bmatige (?:hitte|kole)\b/gi], ["high heat", /\bhigh heat\b/gi, /\bhoë hitte\b/gi],
      ["lid", /\blid\b/gi, /\bdeksel\b/gi], ["fridge", /\bfridge\b/gi, /\byskas\b/gi], ["pink", /\bpink\b/gi, /\bpienk\b/gi],
    ];
    const off: string[] = [];
    for (const x of RECIPES) texts(x).forEach((t, i) => { const a = texts(x.af)[i]!; for (const [what, en, af] of same) { const n = t.match(en)?.length ?? 0, m = a.match(af)?.length ?? 0; if (n !== m && !(what === "lid" && /\bcover/i.test(t))) off.push(`${x.id}: ${what} ${n}/${m}: ${t} = ${a}`); } });
    expect(off).toEqual([]);
  });
  test("Afrikaans is Afrikaans, written properly", () => {
    for (const x of RECIPES) for (const t of texts(x.af)) {
      expect(t, x.id).not.toMatch(/\b(the|and|with|until|minutes|water for|chopped|add|boil|fry|serve|cups?|teaspoons?|litres?|onions?|oven to)\b/i);
      expect(t, `${x.id}: a point in a number, or a straight apostrophe`).not.toMatch(/\d\.\d|'/);
    }
    for (const x of RECIPES) expect(x.steps.join() === x.af.steps.join(), x.id).toBe(false);
  });
  test("steps fit on a phone and end as sentences", () => { for (const x of RECIPES) for (const s of x.af.steps) expect(s.length < 260 && /[.!]$/.test(s), `${x.id}: ${s.length} ${s}`).toBe(true); });
  test("one address each, without odd letters", () => {
    expect(new Set(RECIPES.map((x) => x.af.slug)).size).toBe(RECIPES.length);
    expect(new Set(RECIPES.map((x) => x.af.name)).size).toBe(RECIPES.length);
    for (const x of RECIPES) expect(x.af.slug, x.id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });
  test("the search finds a meal by its name and by what is in it, in both languages", () => {
    const also = (k: string) => af.meals.cook!.names[k]?.name ?? "", found = (q: string) => RECIPES.filter((x) => matches(x, q, INGREDIENT, also)).map((x) => x.id);
    for (const x of RECIPES) { expect(found(x.name), x.name).toContain(x.id); expect(found(x.af.name), x.af.name).toContain(x.id); }
    expect(found("skaapkerrie")).toEqual(["mutton-curry"]);
    expect(found("maalvleis kool")).toEqual(found("mince cabbage"));
    expect(found("hoender rys").length).toBeGreaterThan(5);
    const onion = found("ui");
    expect(onion).toContain("lentil-curry");
    expect(onion).not.toContain("oats-banana"); // has sugar: "suiker"
  });
});

/** How the steps name an ingredient, where that is not simply the last word of its name. */
const CALLED: Record<string, RegExp> = {
  "garlic": /garlic/, "ginger": /ginger/, "chilli": /chilli/, "pumpkin": /pumpkin/, "coriander": /coriander/, "maize-meal": /maize meal/, "yoghurt": /yoghurt/, "chicken-pieces": /chicken/, "chicken-fillet": /chicken/, "chicken-livers": /livers/, "mince": /mince/, "stew-beef": /meat/, "stew-lamb": /meat/,
  "pork-chops": /chops|meat/, "boerewors": /wors/, "bangers": /sausages/, "pilchards": /fish/, "tuna": /tuna/, "hake": /fish/, "bread": /bread|toast|sandwich/, "bread-unsliced": /loaf/, "macaroni": /macaroni|pasta/, "noodles-2min": /noodles/, "rolls": /roll/, "sugar-beans": /beans/, "sugar-beans-tin": /beans/, "bean-mix": /beans|tins/, "butter-beans": /beans|tins/,
  "kidney-beans": /beans/, "baked-beans": /beans/, "lentils": /lentils/, "red-lentils": /lentils/, "split-peas": /peas/, "tomato-tin": /tomatoes/, "tomato-onion": /tomato and onion mix/, "tomato-sauce": /sauces?/, "corn-cream": /sweetcorn/, "corn-tin": /corn/, "mixed-veg": /vegetables/, "peas": /peas/, "chips": /chips/, "green-beans": /beans/, "cheddar": /cheese/, "feta": /feta/, "maas": /maas/, "cream": /cream/,
  "curry-powder": /curry powder|spices/, "turmeric": /turmeric|spices/, "cumin": /cumin|spices/, "paprika": /paprika|spices/, "cinnamon": /cinnamon|spices/, "chilli-flakes": /chilli|spices/, "mixed-herbs": /herbs/, "chicken-spice": /spice/, "braai-spice": /spice/, "stock-chicken": /stock cube/, "stock-beef": /stock cube/, "stock-veg": /stock cube/, "soy-sauce": /soy sauce|sauces/, "sweet-chilli": /sweet chilli|sauces/, "peri-peri": /peri-peri/,
  "mayonnaise": /mayonnaise|sauces/, "worcester": /Worcester/, "apricot-jam": /jam/, "yeast": /yeast/, "onion-soup": /soup powder/, "corn-flour": /corn flour/, "coconut-milk": /coconut milk/, "breadcrumbs": /crumbs/, "soup-mix": /soup mix/, "soya-mince": /soya mince/, "barley": /barley/, "wraps": /wraps/, "roti": /rotis/, "oil": /\boil|oiled/, "cauliflower": /cauliflower/, "tomato": /tomato/, "eggs": /egg/, "milk": /milk/, "mealies": /mealies/, "avocado": /avocado/, "bay-leaves": /bay leaves/,
};
test("everything on the list is used in the steps, and what the steps name is on the list", () => {
  const word = (k: string) => CALLED[k] ?? new RegExp(INGREDIENT.get(k)!.name.replace(/ \(.*|,.*/g, "").split(" ").at(-1)!.replace(/(?:e?s)$/, ""), "i");
  const lost = RECIPES.flatMap((x) => x.uses.filter((u) => !word(u.key).test(all(x))).map((u) => `${x.id}: ${u.key}`));
  expect(lost).toEqual([]);
  // Words that name one ingredient only.
  const only: [RegExp, string[]][] = [[/margarine/, ["margarine"]], [/\brice\b/i, ["rice"]], [/garlic/, ["garlic"]], [/ginger/, ["ginger"]], [/\beggs?\b/, ["eggs"]], [/carrot/, ["carrot"]], [/cabbage/, ["cabbage"]], [/spinach/, ["spinach"]], [/lemon/, ["lemon"]], [/vinegar/, ["vinegar"]], [/\bsugar\b/, ["sugar"]], [/\bflour\b/, ["flour", "corn-flour"]], [/potato/i, ["potato", "sweet-potato"]], [/mushroom/, ["mushroom"]], [/stock cube/, ["stock-chicken", "stock-beef", "stock-veg"]], [/cheese\b/, ["cheddar", "cottage-cheese", "feta"]], [/chutney/, ["chutney"]], [/mustard/, ["mustard"]], [/mayonnaise/, ["mayonnaise"]], [/\btoast\b/i, ["bread"]]];
  const extra = RECIPES.flatMap((x) => only.filter(([re, keys]) => re.test(all(x)) && !keys.some((k) => uses(x, k))).map(([re]) => `${x.id}: ${re.source}`));
  expect(extra).toEqual([]);
  for (const k of INGREDIENTS) expect(typeof word(k.key).source).toBe("string");
});

/** The same in Afrikaans, for every ingredient that a recipe uses. */
const GENOEM: Record<string, RegExp> = {
  "onion": /\buie?\b|uieringe|ui- en/, "potato": /aartappel/, "sweet-potato": /patat/, "tomato": /tamatie/, "carrot": /wortel/, "cabbage": /kool/, "spinach": /spinasie/, "green-pepper": /soetrissie/, "garlic": /knoffel/, "ginger": /gemmer/, "chilli": /brandrissie/, "butternut": /botterskorsie/, "pumpkin": /pampoen/, "mushroom": /sampioene/, "green-beans": /groenbone/, "spring-onion": /sprietui/, "coriander": /koljander/, "parsley": /pietersielie/, "lemon": /suurlemoen/, "banana": /piesang/, "apple": /appelskywe/, "avocado": /avokado/, "cucumber": /komkommer/, "lettuce": /blaarslaai/, "beetroot": /beet/, "mealies": /mielies/, "cauliflower": /blomkool/,
  "mixed-veg": /groente/, "peas": /ertjies/, "chips": /slaptjips/, "eggs": /eier/, "milk": /melk/, "maas": /maas/, "cream": /room/, "yoghurt": /jogurt/, "cheddar": /kaas/, "feta": /fetakaas/, "cottage-cheese": /maaskaas/, "margarine": /margarien/, "chicken-pieces": /hoender/, "chicken-fillet": /hoender/, "chicken-livers": /lewer/, "mince": /maalvleis/, "stew-beef": /vleis/, "stew-lamb": /vleis/, "pork-chops": /tjops|vleis/, "boerewors": /wors/, "bangers": /worsies/, "viennas": /worsie/, "polony": /polonie/, "bacon": /spek/, "ham": /\bham\b/, "pilchards": /\bvis\b/, "tuna": /tuna/, "hake": /\bvis\b/,
  "maize-meal": /mieliemeel/, "samp": /stampmielies/, "rice": /\brys\b/, "spaghetti": /spaghetti/, "macaroni": /macaroni|pasta/, "noodles-2min": /noedels/, "bread": /brood/, "bread-unsliced": /brood/, "rolls": /broodjie/, "wraps": /tortillas/, "roti": /roti/, "barley": /gars/, "couscous": /koeskoes/, "oats": /hawermout/, "flour": /meel/, "breadcrumbs": /krummels/, "sugar-beans": /bone/, "lentils": /lensies/, "red-lentils": /lensies/, "split-peas": /ertjies/, "soup-mix": /sopmengsel/, "baked-beans": /boontjies/, "butter-beans": /bone|blikke/, "chickpeas": /kekerertjies/, "kidney-beans": /bone/, "bean-mix": /bone|blikke/, "sugar-beans-tin": /bone/, "tomato-tin": /tamaties/, "tomato-onion": /tamatie-en-uie-mengsel/, "tomato-paste": /tamatiepasta/, "corn-cream": /suikermielies/, "corn-tin": /mielies/, "soya-mince": /sojamaalvleis/, "coconut-milk": /klappermelk/, "raisins": /rosyne/, "peanut-butter": /grondboontjiebotter/, "gherkins": /agurkies/,
  "oil": /\bolie\b|gesmeerde|braai-olie/, "sugar": /suiker/, "vinegar": /asyn/, "curry-powder": /kerriepoeier|speserye/, "turmeric": /borrie|speserye/, "cumin": /komyn|speserye/, "paprika": /paprika|speserye/, "cinnamon": /kaneel|speserye/, "chilli-flakes": /brandrissie|speserye/, "mixed-herbs": /kruie/, "bay-leaves": /lourierblare/, "chicken-spice": /speserye/, "braai-spice": /speserye/, "stock-chicken": /aftrekselblokkie/, "stock-beef": /aftrekselblokkie/, "stock-veg": /aftrekselblokkie/, "soy-sauce": /sojasous|souse/, "worcester": /Worcestersous/, "tomato-sauce": /tamatiesous|souse/, "chutney": /blatjang/, "mayonnaise": /mayonnaise|souse/, "mustard": /mosterd/, "sweet-chilli": /soet brandrissiesous|souse/, "peri-peri": /peri-peri/, "baking-powder": /bakpoeier/, "yeast": /\bgis\b/, "apricot-jam": /konfyt/, "honey": /heuning/, "onion-soup": /soppoeier/, "corn-flour": /mielieblom/,
};
test("everything on the list is used in the Afrikaans steps too", () => {
  const no = RECIPES.flatMap((x) => x.uses.filter((u) => !GENOEM[u.key]?.test(x.af.steps.join(" "))).map((u) => `${x.id}: ${u.key}`));
  expect(no).toEqual([]);
});
test("one stock cube or more: the steps say the same as the list", () => {
  for (const x of RECIPES) for (const u of x.uses) if (u.key.startsWith("stock-")) { expect(/stock cubes/.test(all(x)), x.id).toBe(u.as.n > 1); expect(/aftrekselblokkies/.test(x.af.steps.join(" ")), x.id).toBe(u.as.n > 1); }
});
test("pieces made in the steps fit what they go in or on", () => {
  const n = (id: string, key: string) => RECIPES.find((x) => x.id === id)!.uses.find((u) => u.key === key)!.as.n, says = (id: string, re: RegExp) => expect(all(RECIPES.find((x) => x.id === id)!), id).toMatch(re);
  for (const id of ["egg-mayo-sandwich", "tuna-mayo-sandwich", "chicken-mayo-sandwich"]) { says(id, /Make 4 sandwiches/); expect(n(id, "bread"), id).toBe(8); }
  says("mince-jaffles", /Makes 6/); expect(n("mince-jaffles", "bread")).toBe(12);
  says("home-burgers", /Shape 4 flat patties/); expect(n("home-burgers", "rolls")).toBe(4);
  says("lentil-patties", /Shape 8 flat patties.*two on each roll/); expect(n("lentil-patties", "rolls")).toBe(4);
  says("shakshuka", /Make 8 hollows/); expect(n("shakshuka", "eggs")).toBe(8);
});

describe("times that can be true", () => {
  /** Minutes named in a step; of "2 to 3 minutes" the last. */
  const inStep = (s: string) => [...s.matchAll(/(\d+(?:\.\d+)?) (minute|hour)/g)].map((m) => Number(m[1]) * (m[2] === "hour" ? 60 : 1));
  test("no step takes longer than the whole meal, and pap and rice get their time", () => {
    for (const x of RECIPES) {
      for (const s of x.steps) expect(inStep(s).reduce((a, b) => a + b, 0), `${x.id}: ${s}`).toBeLessThanOrEqual(x.mins);
      if (/Make stiff pap/.test(all(x))) expect(x.mins, x.id).toBeGreaterThanOrEqual(45);
      if (uses(x, "rice")) expect(x.mins, x.id).toBeGreaterThanOrEqual(30);
      if (/thaw\. It takes/.test(all(x))) expect(x.mins, x.id).toBeGreaterThanOrEqual(45);
    }
  });
});

describe("safe food", () => {
  test("dried sugar beans are soaked, drained and boiled hard for ten minutes: raw ones make you ill", () => {
    const beans = RECIPES.filter((x) => uses(x, "sugar-beans"));
    expect(beans.length).toBeGreaterThan(3);
    for (const x of beans) { expect(x.ahead, x.id).toMatch(/Soak/); expect(all(x), x.id).toMatch(/Drain the soaked/); expect(all(x), x.id).toMatch(/Boil hard for 10 minutes/); }
    for (const x of RECIPES) if (uses(x, "soup-mix")) expect(all(x), x.id).toMatch(/Boil hard for 10 minutes/); // some mixes have beans in them
  });
  test("whoever cooks chicken, mince, wors or pork reads how to see that it is done, or simmers it for ten minutes", () => {
    for (const x of RECIPES) if ([...RAW].some((k) => uses(x, k))) {
      expect(careOf(x), x.id).toContain("done");
      expect(/pink|cooked through|white right through|off the bone/.test(all(x)) || /(?:[Ss]immer|[Bb]ake|[Cc]over and cook)[^.]* (?:1\d|[2-9]\d) minutes|don't lift it for 15/.test(all(x)), x.id).toBe(true);
    }
  });
  test("frozen fish is thawed first and checked", () => { for (const x of RECIPES) if (uses(x, "hake")) { expect(all(x), x.id).toMatch(/thaw/); expect(all(x), x.id).toMatch(/flakes in the thickest part/); } });
  test("rice for tomorrow goes into the fridge", () => { for (const x of RECIPES) { if (uses(x, "rice")) expect(careOf(x), x.id).toContain("rice"); if (/fried-rice/.test(x.id)) expect(x.tip, x.id).toMatch(/fridge within an hour/); } });
  test("a lunchbox stays cold; a supper says what to do with leftovers", () => {
    const by = (id: string) => careOf(RECIPES.find((x) => x.id === id)!);
    expect(by("egg-mayo-sandwich")).toEqual(["cold"]);
    expect(by("chicken-mayo-sandwich")).toEqual(["done", "cold"]);
    expect(by("mince-cabbage-bredie")).toEqual(["done", "leftovers", "rice"]);
    expect(by("oats-banana")).toEqual([]);
  });
});
