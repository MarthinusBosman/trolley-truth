/**
 * Words on a shopping list that cover quite different things: "fruit", "meat", "something sweet". No price is right for them, so the list asks
 * which one and offers a few everyday kinds. "Milk", "bread" and "cheese" have several kinds too, but everybody means the same one: those just work.
 *
 * Two ways in: a short list of common words (below), and a rule for the rest: a word that names three or more well-stocked kinds, and says nothing
 * else, is a question, unless one of those kinds is what everybody means by it. Pure; runs in the browser and needs no prices.
 */
import type { Query } from "./query.ts";
import { fold, foldAll } from "./words.ts";

/** A kind to choose, with an attribute where one kind holds the different things ("nuts@nut=almonds"). */
export interface Choice { id: string; type: string; attrs: Record<string, string> }

/**
 * words that mean it: kinds to offer, the most bought first. The list shows the first six that the shopper's stores have, so fruit that is only
 * sold for a part of the year can stand before fruit that is always there.
 */
const COMMON = `
fruit, fresh fruit, fruits, vrugte, vars vrugte: bananas apples oranges grapes mangoes peaches naartjies pears avocado pineapple
vegetables, veg, fresh vegetables, fresh veg, groente, groentes, vars groente: potatoes onions tomatoes carrots cabbage frozen-veg-mixed butternut spinach broccoli
fruit and veg, fruit and vegetables, veg and fruit, fresh produce, vrugte en groente, groente en vrugte: bananas apples potatoes onions tomatoes carrots cabbage oranges
veggies for soup, vegetables for soup, veg for soup, soup vegetables, soup veg, groente vir sop, sopgroente: veg-mix-fresh carrots potatoes onions celery butternut
greens, green vegetables, groen groente: spinach broccoli cabbage green-beans lettuce baby-marrow
citrus, citrus fruit, sitrus, sitrusvrugte: oranges lemons naartjies limes grapefruit
salad, salads, salad stuff, slaai, slaaie, slaaigoed: lettuce salad-prepared tomatoes cucumber avocado salad-dressing
meat, fresh meat, meats, vleis, vars vleis, fresh vleis, vars meat, frozen meat, bevrore vleis, inyama, nama: beef-mince chicken-portions beef-stew boerewors pork-chops beef-steak lamb-chops
braai meat, meat for the braai, meat for braai, braaivleis, braai vleis, vleis vir die braai, inyama yokosa: boerewors lamb-chops beef-steak pork-chops chicken-portions sosaties
beef, beesvleis, bees, inyama yenkomo, nama ya kgomo: beef-mince beef-stew beef-steak beef-roast burgers
chicken meat, hoendervleis: chicken-portions chicken-breast chicken-whole chicken-drumstick chicken-thigh chicken-wings
fish, vis, ufishi, inhlanzi, intlanzi, tlhapi, hlapi: fish-frozen pilchards tuna-tinned fish-crumbed fish-fresh fish-smoked
snacks, snack, snack stuff, something to snack, munchies, nibbles, peuselhappies, peuselgoed, happies, versnaperings, southappies: chips biscuits popcorn nuts@nut=peanuts crackers chocolate-slab biltong
something sweet, sweet stuff, sweet things, treats, sweet treats, iets soets, soetgoed, soetigheid, soethappies, bederfies: chocolate-slab biscuits jelly-sweets ice-cream cake-ready marshmallows
dessert, desserts, pudding, puddings, something for dessert, nagereg, nageregte, poeding, poedings: ice-cream custard-ready dessert-mix cake-ready tarts-puddings fruit-tinned
lunchbox stuff, lunch box stuff, lunch stuff, stuff for lunchboxes, stuff for lunch, lunch, kids lunch, school lunch, school lunches, school snacks, stuff for school lunches, kosblikgoed, goed vir kosblikke, goed vir die kosblik, goed vir skoolkos, skoolkos: chips cereal-bar juice yoghurt biscuits cheese-processed apples
breakfast, breakfast stuff, breakfast food, something for breakfast, ontbyt, ontbytgoed, ontbytkos, iets vir ontbyt: cereal oats eggs bread yoghurt bacon porridge
cooldrink, cooldrinks, cool drink, cool drinks, colddrink, colddrinks, cold drink, cold drinks, coldrink, soft drink, soft drinks, fizzy drink, fizzy drinks, koeldrank, koeldranke, gaskoeldrank, soda, isiphuzo, isiselo, dinomaphodi: cola soft-drink juice-concentrate juice iced-tea energy-drink
drinks, drink, something to drink, beverages, drinkgoed, drankies, iets te drinke, iets om te drink: cola soft-drink juice water juice-concentrate iced-tea
sauce, sauces, sous, souse: tomato-sauce mayonnaise chilli-sauce braai-sauce pasta-sauce soy-sauce@kind=soy gravy
condiments: tomato-sauce mayonnaise mustard chutney chilli-sauce salad-dressing
spread, spreads, something for on bread, smeer, smeergoed, broodsmeer: margarine peanut-butter jam spread-sweet spread-savoury cheese-processed
soup, soups, sop, soppe, isobho, isuphu, sopo: soup-powder soup-tinned soup-fresh
beans, bean, bone, boontjies, ubhontshisi, iimbotyi, dinawa: baked-beans beans-dried@beans=sugar beans-tinned green-beans
healthy snacks, healthy snack, gesonde happies, gesonde peuselgoed: nuts@nut=mixed dried-fruit popcorn rice-cakes cereal-bar yoghurt biltong
sweeties, sweetie, candies, lekkergoed: jelly-sweets hard-sweets toffee lollipops marshmallows
herbs, herb, kruie: herbs-dried herbs-fresh
nuts, neute: nuts@nut=peanuts nuts@nut=mixed nuts@nut=cashews nuts@nut=almonds nuts@nut=pecans nuts@nut=macadamias
dairy, dairy stuff, suiwel, suiwelprodukte: milk-fresh cheese-cheddar yoghurt butter cream-fresh maas
tinned food, tinned stuff, tins, canned food, tin food, tinned goods, blikkieskos, blikkies kos, blikkies: baked-beans pilchards tuna-tinned sweetcorn-tinned tomatoes-tinned fruit-tinned
frozen food, frozen stuff, frozen goods, bevrore kos, vrieskos: frozen-veg-mixed frozen-chips fish-frozen chicken-crumbed pizza-ready ice-cream
baking stuff, baking, baking goods, stuff for baking, bakgoed, bakbenodigdhede, goed om te bak: flour sugar baking-powder@kind=baking-powder eggs margarine baking-extras
braai stuff, braai, stuff for the braai, something for the braai, iets vir die braai, braaigoed, goed vir die braai: charcoal firelighters boerewors spice-braai rolls salad-prepared
party stuff, party food, party snacks, partytjiegoed, partytjiekos: chips soft-drink cake-ready jelly-sweets viennas pies
cleaning, cleaning stuff, cleaning supplies, cleaner, cleaners, cleaning materials, detergents and cleaners, skoonmaak, skoonmaakgoed, skoonmaakmiddel, skoonmaakmiddels, skoonmaakprodukte: dishwashing-liquid all-purpose-cleaner bleach washing-powder toilet-cleaner@kind=liquid sponges-scourers
laundry, laundry stuff, washing stuff, stuff for the washing, wasgoed: washing-powder washing-liquid fabric-softener stain-remover laundry-bar
household stuff, household, stuff for the house, huisgoed, huishoudelike goed: toilet-paper dishwashing-liquid refuse-bags kitchen-towel light-bulbs batteries
toiletries, toiletry, bathroom stuff, toiletware, badkamergoed, toiletgoed: soap-bath toothpaste shampoo deodorant body-lotion pads shaving
hair stuff, hair products, haargoed, haarprodukte, haarsorg: shampoo conditioner hair-oil hair-styling relaxer hair-colour
baby stuff, stuff for the baby, stuff for baby, baby, babagoed, babaprodukte, baba goed, goed vir die baba: nappies baby-wipes baby-formula baby-food baby-cereal nappy-cream
medicine, medicines, meds, medication, medisyne, medikasie, umuthi: pain-tablets flu-remedy cough-syrup antacid stomach@for=diarrhoea plasters@kind=plasters
`;

/** What everybody means when they say no more: a word that names one of these is no question, and means this one ("tinned fish" is pilchards, not fish paste). */
export const OBVIOUS: ReadonlySet<string> = new Set(["milk-fresh", "cheese-cheddar", "tea-black", "coffee-instant", "chocolate-slab", "pilchards", "frozen-peas"]);
/** This many kinds make it a question... */
const KINDS = 3;
/** ...that shops really sell: a kind with fewer products is hardly on a shelf. */
const STOCKED = 5;

/** "Stuff", "things" and "products" say the same. */
const STUFF = new Set("thing stuff product item goods goody goed goeters produkte".split(" ").map(fold));
const SILENT = new Set("some any a an the of my our more few nice good kiddies kid lekker cheap cheapest goedkoop goedkoopste please x bietjie paar die van vir om nog".split(" ").map(fold));
/** Only in front, with a number or "of": "2 packets snacks" and "a bag of sweets", but a baby bottle and a packet of soup are things of their own. */
const PACK = /^(?:an? |(\d+) ?(?:x )?)?(?:pack|packet|bag|box|tray|bottle|can|tin|pak|pakkie|sak|sakkie|kas)(?:s|es|ke|kies)? (of |van )?(?=\S)/;
/** Who or when it is for says nothing about which: "fruit for the kids". What it is for can ("spice for chicken"). */
const WHOM = /\s(?:for|vir)\s(?:the |die |my |ons )?(?:kids|children|men|women|ladies|party|family|house|week|weekend|month|school|work|us|me|everyone|kinders|mans|vroue|partytjie|gesin|huis|naweek|maand|skool|werk|almal)$/;
/** What is left of a text to look up: how many, how much and in what pack says nothing about which. "2 x snacks" and "some snacks" are "snack". */
function core(text: string): string {
  const bare = text.trim().toLowerCase().replace(PACK, (all, n, of) => (n || of ? "" : all)).replace(/(^|\s)x?\s?\d+(?:[.,]\d+)?\s?(?:kg|g|ml|l|x)?(?=[\s,]|$)/g, " ");
  const said = foldAll(bare).filter((w) => !SILENT.has(w));
  if (said[0] === "and") said.shift(); // "'n paar vrugte": 'n is read as "and"
  return said.map((w) => (STUFF.has(w) ? "stuff" : w)).join(" ");
}
const read = (id: string): Choice => {
  const [type = "", ...more] = id.split("@");
  return { id, type, attrs: Object.fromEntries(more.map((m) => m.split("=") as [string, string])) };
};
const BOOK = new Map<string, readonly Choice[]>();
for (const line of COMMON.trim().split("\n")) {
  const at = line.lastIndexOf(":"), choices = line.slice(at + 1).trim().split(" ").map(read);
  for (const w of line.slice(0, at).split(",")) { const k = core(w); if (k && !BOOK.has(k)) BOOK.set(k, choices); }
}
/** For the tests: every kind and attribute that is offered must exist. */
export const OFFERED: ReadonlySet<Choice> = new Set([...BOOK.values()].flat());

/**
 * The kinds to choose from when a text on the list is too vague to price, or null when it is clear enough. `q` is how the search reads the text,
 * `sold` how many products a kind has. Kinds that nobody sells now are left to the caller, who knows the shopper's stores.
 */
export function choicesFor(text: string, q: Pick<Query, "types" | "attrs" | "brand" | "left" | "unit" | "corrected">, sold: (kind: string) => number): readonly Choice[] | null {
  const known = BOOK.get(core(text)) ?? BOOK.get(core(text.trim().toLowerCase().replace(WHOM, ""))) ?? (q.corrected ? BOOK.get(core(q.corrected)) : undefined);
  if (known) { const l = known.filter((c) => sold(c.type) > 0); return l.length > 1 ? l : null; }
  // "Chicken 8 piece" says more than "chicken"; "chicken 2kg" does not.
  if (q.brand || q.left.length || q.unit === "each" || Object.keys(q.attrs).length || q.types.some((t) => OBVIOUS.has(t))) return null;
  const kinds = q.types.filter((t) => sold(t) >= STOCKED).sort((a, b) => sold(b) - sold(a));
  return kinds.length >= KINDS ? kinds.map(read) : null;
}

/** On a line without a kind: the shopper wants it as a note, so don't ask again. It is an attribute because lists, links and backups keep those. */
export const KEPT = { note: "kept" } as const;
export const isKept = (attrs: Readonly<Record<string, string>>): boolean => attrs.note === KEPT.note;
