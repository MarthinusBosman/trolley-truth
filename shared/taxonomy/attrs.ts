/**
 * Attribute lists used by the taxonomy. Each value has the words that mean it, in titles and in searches.
 * Key = attribute name, optionally with ":preset" when the same name has another list for another kind of product.
 * The value itself (dashes as spaces) always counts as a word, so only extra words are listed.
 */
export type AttrPreset = Record<string, string[]>;

const nums = (from: number, to: number, words: (n: number) => string[]): AttrPreset =>
  Object.fromEntries(Array.from({ length: to - from + 1 }, (_, i) => [String(from + i), words(from + i)]));

export const ATTRS: Record<string, AttrPreset> = {
  fat: {
    "full-cream": ["full cream", "fullcream", "whole", "volroom", "full fat", "f/cream", "f/c", "vol room"],
    "low-fat": ["low fat", "lowfat", "2%", "medium fat", "laevet", "lae vet", "semi skimmed", "reduced fat", "l/fat", "lite", "light"],
    "fat-free": ["fat free", "fatfree", "skim", "skimmed", "vetvry", "vetvrye", "0% fat", "f/free", "non fat"],
  },
  "fat:yoghurt": {
    "double-cream": ["double cream", "double thick", "dbl cream", "d/cream", "dubbelroom"],
    "full-cream": ["full cream", "full fat", "volroom"],
    "low-fat": ["low fat", "lowfat", "medium fat", "reduced fat", "laevet"],
    "fat-free": ["fat free", "fatfree", "0% fat", "vetvry"],
  },
  "fat:reduced": { reduced: ["reduced fat", "low fat", "lite", "light", "lean", "fat free", "slim"], regular: ["full fat"] },
  "fat:mayo": { reduced: ["reduced fat", "reduced oil", "low oil", "lite", "light", "trim", "low fat"], regular: [] },
  lactose: { "lactose-free": ["lactose free", "easy gest", "easygest", "lac free", "zero lactose"] },
  milkSource: { goat: ["goat", "goats"], sheep: ["ewe", "sheep"] },
  base: {
    soy: ["soya"], almond: ["almonds"], oat: ["oats", "oatly"], coconut: [], rice: [], macadamia: [], cashew: [], hemp: [], pea: [],
  },
  taste: { plain: ["natural", "unflavoured", "unsweetened", "geurlose"], flavoured: ["flavored", "flavour", "fruit"] },
  greek: { greek: ["greek style"], bulgarian: [] },
  "form:cheese": {
    block: ["portion", "wedge"], sliced: ["slices", "slice", "sliced"], grated: ["shredded", "grated"], cubes: ["cubed", "blocks", "bites"], sticks: ["snack stick", "stringers", "strings"], balls: ["ball", "bocconcini"],
  },
  strength: { mild: [], medium: [], mature: ["matured", "vintage", "extra mature"], },
  salt: { salted: ["gesout"], unsalted: ["no salt", "salt free", "ongesout"] },
  eggSize: {
    small: ["klein"], medium: ["med"], large: ["lge", "lrg", "groot"], "extra-large": ["extra large", "xl", "x large", "ex large", "ekstra groot"], jumbo: ["super jumbo"], mixed: [],
  },
  farming: { "free-range": ["free range", "free roaming", "pasture", "pastured"], barn: [], organic: [] },
  state: { fresh: ["vars", "chilled"], frozen: ["bevrore", "iqf", "froz"] },
  bone: { fillet: ["fillets", "filleted", "boneless", "deboned", "filet"], "bone-in": ["bone in"] },
  seasoned: { seasoned: ["marinated", "marinade", "basted", "flavoured", "sauce", "peri peri", "bbq", "crumbed", "spiced", "sosatie"] },
  mince: { "extra-lean": ["extra lean", "xtra lean"], lean: ["maer", "trim", "topside"], regular: ["ground", "economy", "savoury"] },
  breadColour: {
    white: ["wit", "witbrood"], brown: ["bruin", "bruinbrood"], "whole-wheat": ["whole wheat", "wholewheat", "volkoring", "wholemeal"],
    "low-gi": ["low gi"], rye: ["rog"], seed: ["seeded", "seeds", "multi seed", "multiseed", "multigrain", "multi grain"], sourdough: ["sour dough"],
  },
  rollColour: { white: [], brown: [], "whole-wheat": ["wholewheat", "whole wheat"], seed: ["seeded", "sesame"] },
  gluten: { "gluten-free": ["gluten free", "wheat free", "gf"] },
  sugar: {
    regular: ["original taste"],
    "sugar-free": ["sugar free", "no sugar", "zero", "zero sugar", "diet", "light", "lite", "no added sugar", "max", "sugarfree", "suikervry", "0 sugar", "0% sugar", "sugarless"],
  },
  /** Which sugar-free cola: Zero and Light are two products to those who drink them. */
  diet: { zero: ["zero sugar"], light: ["lite", "light taste", "diet"], max: [] },
  fizz: { sparkling: ["sprankel", "carbonated", "fizzy"], still: ["stil", "spring", "natural", "non carbonated"] },
  juiceType: { "100%": ["100%", "100 percent", "pure"], nectar: [], drink: ["fruit drink", "juice drink", "20%", "30%", "40%", "50%"] },
  pulp: { concentrate: ["concentrated"] },
  coffeeRoast: { mild: [], medium: [], dark: ["strong", "extra strong"] },
  caffeine: { decaf: ["decaffeinated", "caffeine free", "kafeienvry"] },
  podSystem: { nespresso: ["nespresso compatible"], "dolce-gusto": ["dolce gusto", "nescafe dolce gusto"], caffitaly: ["caffeluxe", "k fee"], tassimo: [], ese: ["ese"] },
  grind: { beans: ["bean", "whole bean"], ground: ["filter", "grind", "plunger", "moer", "espresso ground"] },
  teaForm: { bags: ["teabags", "tea bags", "bag", "tagless", "tagged"], loose: ["loose leaf", "leaves"] },
  rice: {
    white: ["parboiled", "long grain", "wit", "thai"], basmati: [], jasmine: [], brown: ["bruin"], arborio: ["risotto"], sushi: [], wild: [], "easy-cook": [],
  },
  maize: { super: ["super fine", "superfine"], special: ["special", "spesiaal"], braaipap: ["braai pap"], "unsifted": ["unsifted", "coarse", "straight run"], instant: [] },
  flour: {
    cake: ["koek", "koekmeel"], "white-bread": ["white bread", "bread flour"], brown: ["brown bread", "bruin brood"], "self-raising": ["self raising", "self rising", "bruismeel"],
    "whole-wheat": ["whole wheat", "wholewheat", "volkoring"], almond: [], coconut: [], rye: [], chickpea: ["gram"], "gluten-free": ["gluten free"], "all-purpose": ["all purpose"], semolina: ["semolina"], tapioca: ["cassava"], rice: [], oat: [],
  },
  sugarType: {
    white: ["wit", "witsuiker", "refined", "granulated"], brown: ["bruin", "bruinsuiker", "golden brown"], castor: ["caster"], icing: ["versiersuiker"], "treacle": ["muscovado", "demerara", "dark brown", "molasses"], cubes: ["cube"], preserving: ["jam"], sticks: ["sachets", "stick"],
  },
  pasta: {
    spaghetti: [], macaroni: ["elbows"], penne: [], fusilli: ["screws", "spirals", "corkscrews", "screw"], shells: ["conchiglie", "shell"], fettuccine: ["fettuccini"], tagliatelle: [], linguine: ["linguini"], lasagne: ["lasagna", "lasagne sheets"], farfalle: ["bows"], rigatoni: [], "angel-hair": ["angel hair", "capellini", "vermicelli"], cannelloni: [], orzo: ["risoni"],
  },
  oil: {
    sunflower: ["sonneblom", "sonneblomolie"], canola: [], olive: [], coconut: [], avocado: [], blend: ["blended", "vegetable"], peanut: ["groundnut"], sesame: [], grapeseed: [], macadamia: [], palm: [], flaxseed: ["linseed"], hemp: [],
  },
  oliveGrade: { "extra-virgin": ["extra virgin", "evoo", "x virgin"], pure: ["classic", "light", "mild", "pomace"] },
  fishPack: { "in-water": ["brine", "water", "spring water", "salt water", "in brine"], "in-oil": ["oil", "in oil", "vegetable oil", "olive oil"], "in-sauce": ["tomato", "chilli", "sauce", "mayonnaise", "curry", "tomato sauce"] },
  tunaCut: { chunks: ["chunk", "solid", "steak"], shredded: ["flakes", "flaked", "shredded"] },
  cut: { whole: ["heel", "peeled"], chopped: ["diced", "chopped"], puree: ["passata", "pureed", "crushed"], sliced: ["slices", "halves", "pieces"] },
  chipSize: { single: [], sharing: [] },
  chocForm: { slab: ["bar slab", "slabs"], bar: ["bars"] },
  cocoa: { milk: ["melk"], dark: ["donker", "70%", "85%", "90%"], white: ["wit"] },
  ply: { "1-ply": ["1 ply", "1ply", "one ply", "single ply"], "2-ply": ["2 ply", "2ply", "two ply", "twin ply"], "3-ply": ["3 ply", "3ply", "three ply", "triple ply"], "4-ply": ["4 ply", "4ply"] },
  wash: {
    auto: ["automatic", "machine", "front loader", "top loader", "outomaties", "automat"],
    hand: ["handwash", "hand washing", "twin tub", "handewas"],
  },
  concentrate: { concentrated: ["concentrate", "conc", "ultra concentrated"], refill: [] },
  dishForm: { tablets: ["tabs", "tablet", "capsules", "caps", "pods", "all in one", "all in 1", "quantum"], powder: [], gel: ["liquid"] },
  bleach: { thick: [], regular: ["thin"] },
  nappySize: {
    ...{ "0": ["size 0", "premature", "preemie", "s0"], "1": ["size 1", "newborn", "new born", "s1"], "2": ["size 2", "mini", "s2"], "3": ["size 3", "midi", "s3"], "4": ["size 4", "maxi", "s4"], "4+": ["size 4+", "maxi plus", "4 plus", "s4+"], "5": ["size 5", "junior", "s5"], "6": ["size 6", "xl", "extra large", "s6"], "7": ["size 7", "xxl", "s7"] },
  },
  nappyForm: { taped: [], pants: ["pull ups", "pullups", "nappy pants", "pull up", "underwear"] },
  formulaStage: nums(1, 4, (n) => [`stage ${n}`, `no ${n}`, `nr ${n}`, `number ${n}`, String(n)]),
  "formula:base": { cow: [], soy: ["soya"], goat: ["goats"], "lactose-free": ["lactose free", "al 110"], hypoallergenic: ["ha", "hypo"], "anti-reflux": ["ar", "comfort"] },
  babyAge: { "4-months": ["4 months", "4m", "stage 1", "from 4", "4+"], "6-months": ["6 months", "6m", "stage 2", "from 6", "6+"], "7-months": ["7 months", "7m", "7+", "8 months", "stage 3", "8m"], "12-months": ["12 months", "12m", "10 months", "toddler", "9 months", "12+"] },
  padSize: { regular: ["normal"], super: ["super plus"], long: ["extra long"], night: ["nights", "overnight", "night time"], maxi: ["maxi thick"], mini: ["light"] },
  wings: { wings: ["winged", "with wings"], "no-wings": ["wingless", "without wings", "no wings", "non wing"] },
  gender: { women: ["ladies", "female", "her", "woman", "womens"], men: ["mens", "male", "him", "man"], kids: ["kid", "children", "junior", "baby"] },
  deoForm: { "roll-on": ["roll on", "rollon"], spray: ["aerosol", "body spray", "bodyspray"], stick: [], cream: [] },
  soapForm: { bar: ["bath soap", "soap bar", "tablet"], liquid: ["pump", "hand wash", "handwash"] },
  brushType: { soft: [], medium: [], hard: ["firm"] },
  life: { kitten: ["junior"], puppy: ["pup", "puppies", "junior"], adult: [], senior: ["mature"] },
  breed: { small: ["small breed", "small to medium", "small medium"], large: ["large breed", "large to giant", "medium to large", "medium large"] },
  petFormat: { chunks: ["chunk"], gravy: ["in gravy"], jelly: ["in jelly"], pate: ["loaf"] },
  petTin: { tin: ["can", "canned"], pouch: ["sachet", "pouches"] },
  bagSize: { small: [], medium: [], large: ["lge"], "extra-large": ["xl", "extra large", "jumbo"] },
  battery: { aa: [], aaa: [], c: [], d: [], "9v": [], coin: ["cr2032", "2032", "2025", "2016", "button"] },
  medForm: { tablets: ["tabs", "caplets", "tablet"], capsules: ["caps"], syrup: ["suspension", "liquid"], sachets: ["powders", "powder"], effervescent: ["effervescents", "fizzy"], gummies: ["gummy", "gummie"] },
  spf: { "spf-15": ["spf15", "spf 15"], "spf-20": ["spf20", "spf 20"], "spf-30": ["spf30", "spf 30"], "spf-40": ["spf40", "spf 40"], "spf-50": ["spf50", "spf 50", "spf50+", "spf 50+"] },
  mealieForm: { sweetcorn: ["whole kernel", "kernel", "kernels"], cream: ["creamed", "cream style"], cobs: ["cob", "on the cob"] },
  peanut: { smooth: ["creamy", "glad"], crunchy: ["chunky", "grof"] },
  noSugar: { "no-added-sugar": ["no added sugar", "sugar free", "unsweetened", "no sugar", "zero sugar"] },
  oats: { rolled: ["traditional"], instant: ["1 minute", "sachets", "quick", "express"], "steel-cut": ["steel cut"] },
  beans: { sugar: ["red speckled", "speckled", "suiker"], butter: ["botter"], kidney: ["red kidney"], black: [], white: ["small white", "haricot", "cannellini"], chickpeas: ["chickpea", "garbanzo"], mixed: [], "four-bean": ["4 bean", "three bean", "3 bean", "bean salad"], borlotti: [], pinto: [] },
  lentil: { brown: [], red: [], split: ["black"] },
  heat: { mild: [], hot: ["extra hot", "xtra hot"], "peri-peri": ["peri peri"] },
  seafood: { prawns: ["prawn", "shrimp"], calamari: ["squid"], mussels: ["mussel"], "seafood-mix": ["marinara", "seafood mix", "mix"], crab: ["surimi", "crab sticks"] },
  fish: { hake: ["stokvis"], salmon: [], trout: [], kingklip: [], snoek: [], tuna: [], haddock: [], angelfish: [], sole: [], pilchards: [], mackerel: [], basa: [], cod: [], dorado: [], yellowtail: [], kob: [] },
  apple: { "golden-delicious": ["golden delicious", "golden"], "granny-smith": ["granny smith", "green"], "pink-lady": ["pink lady", "cripps pink"], royal: ["royal gala", "gala"], "top-red": ["top red", "red delicious", "starking", "red"], fuji: [], "sundowner": [], "bravo": [] },
  pepper: { green: [], red: [], yellow: [], mixed: ["robot", "tri colour", "traffic light", "trio"] },
  onion: { brown: [], red: [], white: [], spring: [] },
  grape: { red: [], white: ["green"], black: [], mixed: [] },
  tomato: { cherry: [], cocktail: [], roma: ["jam"], vine: ["on the vine", "truss"], rosa: ["rosatina"], salad: ["round"] },
  lettuce: { iceberg: [], cos: ["romaine"], butter: ["butterhead"], frilly: [], mixed: ["leaves", "leaf", "salad mix"] },
  potato: { baby: ["mediterranean", "petite"], washed: [], brushed: [] },
  bird: { wild: ["garden"], parrot: [], budgie: [], canary: [], cockatiel: [] },
  refill: { refill: ["refills"] , complete: ["starter", "holder", "device"] },
  insect: { "flying": ["fly", "flies", "mosquito", "mosquitoes", "muskiet"], crawling: ["cockroach", "cockroaches", "roach", "ant", "ants", "kakkerlak"], "multi": ["multi", "all insects", "multi insect"] },
};
