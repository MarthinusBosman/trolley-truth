/**
 * Every ingredient the recipes use, and exactly which products may be priced for it. The words after `not` come from real titles that
 * once slipped in: "Peri-Peri Chicken Livers" for plain livers, "20% Fat Bread Spread" for margarine you can fry in.
 */
import type { Diet, Ingredient, Source } from "./types.ts";
import type { Unit } from "../types.ts";

type Extra = Omit<Ingredient, "key" | "name" | "unit" | "from" | "diet">;
const list: Ingredient[] = [];
const add = (diet: Diet) => (key: string, name: string, unit: Unit, from: Source | Source[], x: Extra) => { list.push({ key, name, unit, from: Array.isArray(from) ? from : [from], diet, ...x }); };
const veg = add("veg"), meat = add("meat"), fish = add("fish");
const p = (size: number, one: string, many = `${one}s`) => ({ size, one, many });
/** Kept for good in a dry cupboard. */
const LONG = 365;

// ---------------------------------------------------------------- fruit and vegetables
veg("onion", "onions", "g", { type: "onions", not: /pickl|baby|spring|peeled|slic|chop|dice|blemish|shallot|\bred\b|crisp/i }, { piece: p(130, "onion"), each: 150, pack: [400, 7000], keeps: 30, edible: 0.9, usda: "11282" });
veg("potato", "potatoes", "g", { type: "potatoes", not: /baby|sweet|\bcut\b|peeled|season|butter|herb|wedge|medit/i }, { piece: p(170, "potato", "potatoes"), pack: [900, 10000], keeps: 30, edible: 0.9, usda: "11352" });
veg("sweet-potato", "sweet potatoes", "g", { type: "sweet-potatoes", not: /cube|baby|sugar|cinnamon|\bcut\b|let's cook|dice/i }, { piece: p(250, "sweet potato", "sweet potatoes"), pack: [450, 5000], keeps: 21, edible: 0.9, usda: "11507" });
veg("tomato", "tomatoes", "g", { type: "tomatoes", not: /cherry|cocktail|rosa|baby|mini|snack|medley|dried|exotic|cut\b|on the vine|vine|picc|plum|jelly/i }, { piece: p(120, "tomato", "tomatoes"), each: 120, pack: [200, 5000], keeps: 7, edible: 0.95, usda: "11529" });
veg("carrot", "carrots", "g", { type: "carrots", not: /baby|baton|peeled|chef|julienne|grated|slice|dice|cut\b|rainbow|glaze|spaghetti/i }, { piece: p(90, "carrot"), pack: [400, 5000], keeps: 21, edible: 0.89, usda: "11124" });
veg("cabbage", "cabbage", "g", { type: "cabbage", not: /baby|half|\bcut\b|shred|\bred\b|chinese|savoy|quarter|mix|pap\b|slic/i }, { piece: p(1200, "cabbage"), each: 1200, keeps: 14, edible: 0.8, usda: "11109" });
veg("spinach", "spinach", "g", { type: "spinach", not: /baby|frzn|frozen|kale|pak|choi|cream|feta|wrap/i }, { piece: p(300, "bunch", "bunches"), pack: [150, 1000], keeps: 4, edible: 0.85, usda: "11457" });
veg("green-pepper", "green pepper", "g", { type: "peppers", is: /green/i, not: /baby|mini|cut|slic|dice|frozen|stuffed/i }, { piece: p(150, "green pepper"), each: 150, pack: [100, 1500], keeps: 8, edible: 0.82, usda: "11333" });
veg("garlic", "garlic, fresh or crushed", "g", [{ type: "garlic", not: /black|roll|flavou?r|slic/i }, { type: "garlic-paste", attrs: { kind: "garlic" }, not: /black|chilli|ginger|tahini|dhan|tamarind|herb/i }], { piece: p(5, "clove"), bare: 100, mlIsG: true, spoon: 15, pack: [50, 1000], keeps: 60, usda: "tiny" });
veg("ginger", "ginger, fresh or crushed", "g", [{ type: "ginger", is: /^(?:pnp |whole |fresh )?ginger\b/i, not: /natural products|shot|spray|powder|ground/i }, { type: "garlic-paste", attrs: { kind: "ginger" }, not: /garlic|chilli|tamarind/i }], { bare: 100, mlIsG: true, spoon: 15, pack: [50, 1000], keeps: 60, usda: "tiny" });
veg("chilli", "fresh chillies", "g", { type: "chillies", not: /popper|habanero|grants|stuffed|pickl|mixed/i }, { piece: p(10, "chilli", "chillies"), keeps: 14, usda: "tiny" });
veg("butternut", "butternut", "g", { type: "butternut", not: /cube|dice|let's cook|sweet honey|striped|slic|cut\b|spaghetti|cinnamon|\b500 ?g|spiral|noodle/i }, { piece: p(900, "butternut"), each: 900, pack: [700, 6000], keeps: 40, edible: 0.84, usda: "11485" });
veg("pumpkin", "pumpkin pieces", "g", { type: "pumpkin", is: /pumpkin/i, not: /baked|ring|cinnamon|season|roast/i }, { pack: [400, 2000], keeps: 5, edible: 0.9, usda: "11422" });
veg("mushroom", "mushrooms", "g", { type: "mushrooms", not: /mixed|exotic|dried|braai|grill|portabello|stuffed|oyster|shi|butter|garlic|sauce|enoki|king|grow|lion/i }, { pack: [150, 1000], keeps: 5, edible: 0.97, usda: "11260" });
veg("green-beans", "green beans", "g", [{ type: "green-beans", not: /fine|slic|mange|snap|butter/i }, { type: "frozen-green-beans" }], { pack: [200, 1500], keeps: 30, edible: 0.9, usda: "11052" });
veg("spring-onion", "spring onions", "g", { type: "spring-onions", is: /spring/i }, { piece: p(15, "spring onion"), bare: 75, keeps: 6, usda: "tiny" });
veg("coriander", "fresh coriander", "g", { type: "herbs-fresh", is: /coriander/i, not: /mix|plant|pot\b/i }, { keeps: 5, usda: "tiny" });
veg("parsley", "fresh parsley", "g", { type: "herbs-fresh", is: /parsley/i, not: /mix|plant|pot\b/i }, { keeps: 5, usda: "tiny" });
veg("lemon", "lemons", "g", { type: "lemons", not: /organic|seedless|pink|lemongold/i }, { piece: p(110, "lemon"), each: 110, keeps: 21, usda: "tiny" });
veg("banana", "bananas", "g", { type: "bananas", not: /dried|chip|frozen/i }, { piece: p(150, "banana"), pack: [400, 3000], keeps: 5, edible: 0.64, usda: "09040" });
veg("apple", "apples", "g", { type: "apples", not: /slice|dried|snack|mini|kids|fun size/i }, { piece: p(140, "apple"), pack: [500, 3000], keeps: 28, edible: 0.9, usda: "09003" });
veg("avocado", "avocados", "each", { type: "avocado", not: /bag|smash|frozen|butterball|halves|half/i }, { piece: p(1, "avocado"), bare: 1, pack: [1, 8], keeps: 4, grams: 140, usda: "09037" });
veg("cucumber", "cucumber", "each", { type: "cucumber", is: /english/i, not: /mini/i }, { piece: p(1, "cucumber"), pack: [1, 3], keeps: 7, grams: 290, usda: "11205" });
veg("lettuce", "lettuce", "g", { type: "lettuce", not: /rocket|mix|water|kit|baby|solo|dressing|herb|slaw|living/i }, { pack: [100, 600], bare: 150, keeps: 5, usda: "11252" });
veg("beetroot", "beetroot", "g", { type: "beetroot-fresh", not: /baby|cooked|vacuum|pickl|spiral|cube/i }, { piece: p(120, "beetroot", "beetroot"), pack: [450, 3000], keeps: 21, edible: 0.8, usda: "11080" });
veg("mealies", "fresh mealies", "each", { type: "sweetcorn-fresh", is: /sweetcorn|mealie/i, not: /mini|baby|coblet/i }, { piece: p(1, "mealie"), pack: [2, 12], keeps: 4, grams: 100, usda: "11167" });
veg("cauliflower", "cauliflower", "g", { type: "cauliflower", not: /spaghetti|rice|steak|cheese/i }, { piece: p(500, "head"), bare: 500, pack: [250, 1500], keeps: 6, edible: 0.7, usda: "11135" });

// ---------------------------------------------------------------- frozen vegetables
veg("mixed-veg", "frozen mixed vegetables", "g", { type: "frozen-veg-mixed", is: /mixed veg|mix vegetables|country crop/i, not: /stir|roast|stew|pot\b|season|butter|sauce|rice|pasta/i }, { pack: [250, 2500], keeps: 120, usda: "11583" });
veg("peas", "frozen peas", "g", { type: "frozen-peas" }, { pack: [250, 2000], keeps: 120, usda: "11312" });
veg("corn-frozen", "frozen sweetcorn", "g", { type: "frozen-corn", not: /mexican|cob|roast|mix/i }, { pack: [250, 2000], keeps: 120, usda: "11178" });
veg("chips", "frozen potato chips", "g", { type: "frozen-chips", not: /sweet potato|season|wedge|waffle|truffle|loaded|coated|spicy|peri/i }, { pack: [500, 2500], keeps: 120, usda: "11402" });

// ---------------------------------------------------------------- dairy and eggs
veg("eggs", "eggs", "each", { type: "eggs", not: /boiled|quail|duck/i }, { piece: p(1, "egg"), pack: [6, 60], keeps: 28, grams: 50, usda: "01123" });
veg("milk", "milk", "ml", [{ type: "milk-fresh", attrs: { fat: "full-cream" }, not: /lactose|nolac|jersey|a2/i }, { type: "milk-uht", attrs: { fat: "full-cream" }, not: /lactose|nolac/i }, { type: "milk-fresh", attrs: { fat: "low-fat" }, not: /lactose|nolac/i }, { type: "milk-uht", attrs: { fat: "low-fat" }, not: /lactose|nolac/i }], { pack: [500, 6000], keeps: 6, usda: "01077" });
veg("maas", "maas (amasi)", "ml", { type: "maas", not: /strawberr|vanilla|flavou?r/i }, { mlIsG: true, pack: [500, 4000], keeps: 10, usda: "01088" });
veg("cream", "fresh cream", "ml", [{ type: "cream-fresh", not: /double|spray|custard|clotted/i }, { type: "cream-uht", not: /vegan|dessert|coconut/i }], { pack: [200, 1000], keeps: 6, usda: "01052" });
veg("yoghurt", "plain yoghurt", "g", { type: "yoghurt", attrs: { taste: "plain" }, not: /x \d+ ?(?:g|ml)|\bpack\b|vanilla|honey|sweet|lactose|granola|fruit|strawb|grain|multi|blend/i }, { mlIsG: true, spoon: 15, pack: [400, 2000], keeps: 10, usda: "01116" });
veg("cheddar", "cheddar cheese", "g", [{ type: "cheese-cheddar", not: /slice|grated|chilli|mature|vintage|smoke|snack|stick|cube|reduced|lite|process|goat|biltong|flavou?r|melt/i }, { type: "cheese-gouda", not: /slice|grated|chilli|mature|smoke|snack|stick|cube|reduced|lite|process|goat|cumin|boeren|biltong|pepper|flavou?r|melt/i }], { spoon: 7, pack: [150, 1200], loose: 200, keeps: 21, usda: "01009" });
veg("feta", "feta cheese", "g", { type: "cheese-feta", is: /feta/i, not: /sundried|biltong|pepper|herb|reduced|goat|danstyle|olive|marinat|dip|whipped|cube.*oil|chilli/i }, { pack: [100, 1000], loose: 200, keeps: 10, usda: "01019" });
veg("mozzarella", "mozzarella cheese", "g", { type: "cheese-mozzarella", not: /stick|process|snack|bocc|fior|buffalo|slice|ball/i }, { pack: [180, 1000], loose: 200, keeps: 14, usda: "01028" });
veg("cottage-cheese", "cottage cheese", "g", { type: "cheese-cottage", not: /chive|herb|onion|pepper|sweet|chilli|pineapple|biltong|flavou?r|jalap|gherkin|garlic|sundried|avo/i }, { mlIsG: true, spoon: 15, pack: [200, 1000], keeps: 7, usda: "01015" });
veg("margarine", "margarine", "g", { type: "margarine", is: /margarine|brick|stork|bak|holsum|rama original|7\d ?%|8\d ?%|60 ?%/i, not: /lite|light|\b[2-5]\d ?%|low fat|medium|bread spread|olive|free/i }, { spoon: 14, pack: [250, 1000], keeps: 90, usda: "04628" });

// ---------------------------------------------------------------- meat, chicken and fish
const CHICK = /marin|spiced|flavou?r|season|crumbed|barbe|bbq|peri|tikka|coconut|curry|wors|cooked|smoked|nugget|stuffed|kebab|tuscan|moroccan|butterfl|lemon|salsa/i;
meat("chicken-pieces", "chicken pieces, with bone", "g", [{ type: "chicken-portions", not: CHICK }, { type: "chicken-drumstick", not: new RegExp(`${CHICK.source}|fillet`, "i") }, { type: "chicken-thigh", not: new RegExp(`${CHICK.source}|fillet|debon|skinless`, "i") }], { pack: [400, 5000], loose: 500, keeps: 60, edible: 0.68, usda: "05006" });
meat("chicken-fillet", "chicken fillets (breast or deboned thigh)", "g", [{ type: "chicken-breast", is: /fillet|strip|skinless/i, not: CHICK }, { type: "chicken-thigh", is: /debon|fillet/i, not: CHICK }], { /* Most weigh more: too little on the slip would leave the pot short. */ each: 100, pack: [400, 2500], loose: 300, words: ["fillet"], keeps: 60, usda: "05062" });
meat("chicken-livers", "chicken livers", "g", { type: "chicken-offal", attrs: { part: "livers" }, not: CHICK }, { pack: [200, 1000], loose: 250, keeps: 60, usda: "05027" });
meat("mince", "beef mince", "g", { type: "beef-mince", not: /pork|pet\b|chilli|bolog|savoury|soya|flavou?r|mix\b|frikk|patt|burger|meatball|wagyu/i }, { pack: [300, 2500], loose: 300, keeps: 60, usda: "23572" });
meat("stew-beef", "stewing beef, with bone", "g", { type: "beef-stew", not: /\bbones\b|soup|brisket|oxtail|marinat|bbq|barbe|shisan|braai|cooked|corned|smok|halaal lamb|sosatie/i }, { pack: [400, 3000], loose: 500, keeps: 60, edible: 0.75, usda: "23095" });
meat("stew-lamb", "stewing lamb or mutton", "g", { type: "lamb-stew", not: /\bbones?\b avg|lamb bones|tail|cook|curry|cubed/i }, { pack: [400, 3000], loose: 500, keeps: 60, edible: 0.7, usda: "17035" });
meat("pork-chops", "pork chops", "g", { type: "pork-chops", not: /crumbed|texan|prego|marin|smoked|schnitz|slimmer|season|kassler|bbq|sticky/i }, { pack: [400, 2500], pork: true, loose: 300, keeps: 60, edible: 0.77, usda: "10036" });
meat("boerewors", "boerewors", "g", { type: "boerewors", not: /chakalaka|cheese|pattie|bites|n-pork|umlando|farmer joe|randsaver|chicken|ostrich|garlic|chilli|flavou?r|roll|pre-?cooked|braaiwors|lamb|game/i }, { pack: [400, 2500], pork: true, loose: 300, keeps: 60, usda: null });
meat("bangers", "pork or beef sausages", "g", { type: "sausages", is: /banger|sausage/i, not: /cheese|chilli|vegan|cocktail|chorizo|italian|smoked|vienna|chipolata|ground|herb|apple|honey|chicken|ostrich|chic|plant|game|venison|lamb|mutton/i }, { pack: [300, 1500], pork: true, loose: 300, keeps: 60, usda: null });
meat("viennas", "viennas", "g", { type: "viennas", is: /vienna/i, not: /\btin|beans|cocktail|cheese|chilli|plant|no pork|brine/i }, { piece: p(42, "vienna"), pack: [300, 1500], pork: true, loose: 200, keeps: 7, usda: "07962" });
meat("polony", "polony", "g", { type: "polony", not: /garlic|chilli|bites|slice/i }, { pack: [500, 1500], pork: true, loose: 200, keeps: 7, usda: "07959" });
meat("bacon", "bacon", "g", { type: "bacon", not: /turkey|macon|beef|roll\b|loaf|minced|chicken|cheese/i }, { pack: [180, 1000], pork: true, keeps: 7, usda: "10123" });
meat("ham", "sliced ham", "g", { type: "ham", not: /turkey|tulip|tin|picnic|parma|prosc|whole|gammon|tongue|bone|glaz|roast|chicken/i }, { pack: [90, 600], pork: true, loose: 100, keeps: 5, usda: "07029" });
fish("pilchards", "tinned pilchards in tomato", "g", { type: "pilchards", not: /chilli|peri|curry|chakalaka|braai|hot\b/i }, { piece: p(400, "tin"), pack: [380, 1600], keeps: 365, edible: 0.65, usda: "15089" });
fish("tuna", "tinned tuna", "g", { type: "tuna-tinned", not: /mayo|salad|chilli|lemon|flavou?r|pasta|bean|corn|tomato|olive|pepper|smoked|jalap|sandwich|curry|zest|herb/i }, { piece: p(170, "tin"), pack: [160, 1020], keeps: 365, edible: 0.7, usda: "15184" });
fish("hake", "frozen hake", "g", { type: "fish-frozen", is: /hake/i, not: /baby(?!.*fillet)|crumb|batter|fishcake|fried|headless|whole|h&g|nugget|smoked|burger|lemon|garlic|butter|sauce|coat/i }, { pack: [400, 2000], loose: 300, words: ["hake", "fillets"], keeps: 120, usda: "15033" });

// ---------------------------------------------------------------- starches
veg("maize-meal", "maize meal", "g", { type: "maize-meal", is: /maize ?meal|mealie|mielie/i, not: /samp|rice|instant|yellow|polenta|braai ?pap|corn meal|quick|porridge|sour|rapid|flavou?r|high fibre|unsifted/i }, { pack: [900, 12500], spoon: 9, keeps: 120, usda: "20422" });
veg("samp", "samp", "g", { type: "samp", is: /samp/i, not: /beans|quick|easy|pre-?cook|parboil|koring/i }, { pack: [500, 5000], keeps: LONG, usda: "20322" });
veg("rice", "white rice", "g", { type: "rice", attrs: { rice: "white" }, not: /flavou?r|microwave|maize|jasmine|basmati|brown|sushi|cauli|instant|cooked|boil in|organic|short grain/i }, { pack: [450, 10000], keeps: LONG, usda: "20446" });
veg("spaghetti", "spaghetti", "g", { type: "pasta", attrs: { pasta: "spaghetti" }, not: /gluten|whole|wheat free|protein|spinach|lentil|chickpea|rice|corn/i }, { pack: [400, 3000], keeps: LONG, usda: "20420" });
veg("macaroni", "macaroni or other short pasta", "g", [{ type: "pasta", attrs: { pasta: "macaroni" }, not: /gluten|whole|protein|lentil|chickpea|cheese|rice|corn/i }, { type: "pasta", attrs: { pasta: "penne" }, not: /gluten|whole|protein|lentil|chickpea|rice|corn/i }, { type: "pasta", attrs: { pasta: "fusilli" }, not: /gluten|whole|protein|lentil|chickpea|rice|corn/i }], { pack: [400, 3000], keeps: LONG, usda: "20420" });
veg("noodles-2min", "2-minute noodles", "g", { type: "noodles-instant", not: /cup|bowl|beef|chicken|prawn|seafood|assorted|mutton|meat|pork/i }, { piece: p(70, "packet"), each: 68, pack: [60, 900], keeps: LONG, usda: "06583" });
veg("bread", "bread", "g", { type: "bread", is: /white|brown/i, not: /dough|maize|garlic|gluten|square|thin|bun|roll|half|sweet|raisin|low gi|rye|sourdough|ciabatta|baguette|pot ?brood|boere|unsliced|mini|potato|frozen|crumb/i }, { piece: p(35, "slice"), pack: [550, 900], keeps: 4, usda: "18069" });
veg("bread-unsliced", "white bread, unsliced if you can get it", "g", { type: "bread", is: /white/i, not: /dough|maize|garlic|gluten|square|thin|bun|roll|half|sweet|raisin|low gi|rye|sourdough|ciabatta|baguette|mini|potato|frozen|crumb|boere/i }, { piece: p(700, "loaf", "loaves"), pack: [550, 900], keeps: 3, usda: "18069" });
veg("rolls", "hamburger or hot dog rolls", "each", { type: "rolls", is: /hamburger|hot ?dog|burger bun/i, not: /mini|brioche|gluten|cheese|slider|frozen|filled|dough|cocktail|seed|vienna/i }, { piece: p(1, "roll"), pack: [4, 12], keeps: 4, grams: 50, usda: "18350" });
veg("wraps", "tortilla wraps", "each", { type: "wraps", is: /wrap|tortilla/i, not: /mini|roti|gluten|corn\b|chip|kit|low carb|keto|spinach|tomato|beetroot|veg|ancient|protein|paper/i }, { piece: p(1, "wrap"), pack: [4, 12], keeps: 10, grams: 45, usda: "18364" });
veg("roti", "rotis", "each", { type: "wraps", is: /roti/i, not: /mini|filled|curry|samoosa|flour mix/i }, { piece: p(1, "roti"), pack: [4, 20], keeps: 7, usda: null });
veg("barley", "pearl barley", "g", { type: "grains", attrs: { kind: "barley" }, not: /quick|cooked|mix|soup/i }, { pack: [400, 1000], keeps: LONG, usda: "20005" });
veg("couscous", "couscous", "g", { type: "grains", attrs: { kind: "couscous" }, not: /flavou?r|pearl|giant|israeli|whole|cauli|season|mix/i }, { pack: [400, 1000], keeps: LONG, usda: "20028" });
veg("oats", "oats", "g", { type: "oats", not: /sachet|flavou?r|so easy|bran|gluten|steel|berry|banana|vanilla|honey|cup\b|creamy|sugar|supertieng|protein/i }, { pack: [450, 2000], keeps: LONG, usda: "20038" });
veg("flour", "cake flour", "g", { type: "flour", attrs: { flour: "cake" }, not: /gluten|almond|self/i }, { spoon: 8, pack: [900, 5000], cupboard: true, keeps: 180, usda: "20084" });
veg("breadcrumbs", "dry breadcrumbs", "g", { type: "breadcrumbs", is: /bread ?crumb/i, not: /lemon|smok|southern|panko|season|herb|chilli|peri|gluten/i }, { spoon: 7, keeps: 120, usda: "18079" });

// ---------------------------------------------------------------- dried and tinned
veg("sugar-beans", "dried sugar beans", "g", { type: "beans-dried", attrs: { beans: "sugar" }, not: /white|mix|soup/i }, { pack: [450, 2000], keeps: LONG, usda: "16042" });
veg("lentils", "brown lentils, dried", "g", { type: "lentils", is: /brown/i, not: /brine|tin|flavou?r|dhal|heat|red|organic/i }, { pack: [400, 2000], keeps: LONG, usda: "16069" });
veg("red-lentils", "split red lentils, dried", "g", { type: "lentils", is: /red/i, not: /brine|flavou?r|dhal|heat|organic/i }, { pack: [400, 2000], keeps: LONG, usda: "16144" });
veg("split-peas", "split peas, dried", "g", { type: "lentils", is: /split.*peas?\b|peas?.*split/i, not: /brine|dhal|heat|lentil/i }, { pack: [400, 1000], keeps: LONG, usda: "16085" });
veg("soup-mix", "dried soup mix (barley, peas, lentils)", "g", [{ type: "beans-dried", is: /soup mix/i }, { type: "lentils", is: /soup mix/i, not: /flavou?r|powder/i }], { pack: [400, 1000], keeps: LONG, usda: "16085" });
veg("baked-beans", "tinned baked beans", "g", { type: "baked-beans", is: /baked beans/i, not: /chilli|curry|bbq|barbe|smoke|butter|reduced|betic|sausage|vienna|braai/i }, { piece: p(410, "tin"), pack: [380, 1700], keeps: LONG, usda: "16006" });
veg("butter-beans", "tinned butter beans", "g", { type: "beans-tinned", is: /butter bean/i, not: /curry|tomato|chilli|organic/i }, { piece: p(410, "tin"), pack: [380, 1700], keeps: LONG, usda: "16073" });
veg("chickpeas", "tinned chickpeas", "g", { type: "beans-tinned", is: /chick ?pea/i, not: /curry|tomato|chilli|organic|roast|dried/i }, { piece: p(400, "tin"), pack: [380, 1700], keeps: LONG, edible: 0.6, usda: "16358" });
veg("kidney-beans", "tinned red kidney beans", "g", { type: "beans-tinned", is: /kidney/i, not: /curry|tomato|chilli|organic/i }, { piece: p(400, "tin"), pack: [380, 1700], keeps: LONG, edible: 0.6, usda: "16145" });
veg("bean-mix", "tinned four-bean mix", "g", { type: "beans-tinned", is: /(?:four|4|three|3|mixed) bean/i, not: /curry|chilli|organic|salad/i }, { piece: p(400, "tin"), pack: [380, 1700], keeps: LONG, edible: 0.6, usda: "16145" });
veg("sugar-beans-tin", "tinned sugar beans", "g", { type: "beans-tinned", is: /sugar bean|speckled|borlotti|barlotti/i, not: /curry|chilli/i }, { piece: p(410, "tin"), pack: [380, 1700], keeps: LONG, usda: "16021" });
veg("tomato-tin", "tinned chopped tomatoes", "g", { type: "tomatoes-tinned", is: /tomato/i, not: /onion|curry|jalap|chilli|indian|mexican|peri|cherry|puree|purée|whole|smok|braai|relish|paste|basil|herb|origan|oregan|pepper/i }, { piece: p(400, "tin"), pack: [380, 1700], keeps: LONG, usda: "11531" });
veg("tomato-onion", "tinned tomato and onion mix", "g", { type: "tomatoes-tinned", is: /onion/i, not: /curry|chilli|peri|braai|relish|cape malay/i }, { piece: p(410, "tin"), pack: [380, 1700], keeps: LONG, usda: "11533" });
veg("tomato-paste", "tomato paste", "g", { type: "tomato-paste", is: /paste|concentrate/i, not: /spicy|garlic|chilli|basil|herb|onion/i }, { spoon: 16, pack: [40, 500], keeps: 7, usda: "11546" });
veg("corn-cream", "tinned creamstyle sweetcorn", "g", { type: "sweetcorn-tinned", is: /cream ?style/i }, { piece: p(410, "tin"), pack: [380, 1700], keeps: LONG, usda: "11174" });
veg("corn-tin", "tinned whole kernel corn", "g", { type: "sweetcorn-tinned", is: /kern[ae]l/i, not: /chilli|mexican/i }, { piece: p(410, "tin"), pack: [330, 1700], keeps: LONG, edible: 0.65, usda: "11172" });
veg("soya-mince", "soya mince", "g", { type: "soya-mince", not: /chunk|chicken|sausage|ready|tin/i }, { pack: [180, 1000], keeps: LONG, usda: null });
veg("coconut-milk", "tinned coconut milk", "ml", { type: "coconut-milk", attrs: { form: "milk" }, not: /lite|light|powder|drink|buttanutt|organic|\b1 ?l\b/i }, { piece: p(400, "tin"), pack: [380, 1000], keeps: LONG, usda: "12118" });
veg("raisins", "raisins", "g", { type: "dried-fruit", attrs: { fruit: "raisins" }, not: /yog|choc|mix.*nut|coat|organic/i }, { spoon: 10, pack: [100, 1000], keeps: 180, usda: "09298" });
veg("peanut-butter", "peanut butter", "g", { type: "peanut-butter", not: /spread|sugar free|no sugar|protein|honey|choc|powder|flavou?r|keto/i }, { spoon: 16, pack: [250, 1000], cupboard: true, keeps: 120, usda: "16398" });
veg("beetroot-jar", "beetroot salad in a jar", "g", { type: "veg-tinned", is: /beetroot/i, not: /baby|whole|chilli|onion|cubed/i }, { pack: [350, 800], keeps: 21, usda: "11609" });
veg("gherkins", "gherkins", "g", { type: "pickles", is: /gherkin/i, not: /relish|spread|onion|chilli|hot/i }, { pack: [300, 1000], keeps: 60, usda: "tiny" });

// ---------------------------------------------------------------- the cupboard: used by the spoon
veg("oil", "cooking oil", "ml", { type: "oil", not: /spray|sesame|avo|coconut|grape|macad|peanut|olive|flax|chilli|infused|mct|hemp/i }, { pack: [500, 5000], cupboard: true, keeps: 180, edible: 0.92, usda: "04506" });
veg("sugar", "sugar", "g", { type: "sugar", is: /white|brown/i, not: /castor|caster|icing|cube|stick|sachet|treacle|dark|xylitol|syrup/i }, { spoon: 12.5, pack: [500, 5000], cupboard: true, keeps: LONG, usda: "19335" });
veg("vinegar", "vinegar", "ml", { type: "vinegar", is: /white|brown|spirit|grape/i, not: /balsamic|apple|wine|clean|rice|lemon|malt|flavou?r/i }, { pack: [375, 2000], cupboard: true, keeps: LONG, usda: "tiny" });
veg("curry-powder", "curry powder", "g", { type: "curry-powder", is: /curry powder/i, not: /all.?in.?one|sishebo|paste/i }, { spoon: 7, pack: [40, 500], cupboard: true, keeps: LONG, usda: "tiny" });
veg("turmeric", "turmeric (borrie)", "g", { type: "spice-single", attrs: { spice: "turmeric" }, not: /fresh|root|capsule|organic/i }, { spoon: 9, pack: [30, 300], cupboard: true, keeps: LONG, usda: "tiny" });
veg("cumin", "ground cumin (jeera)", "g", { type: "spice-single", attrs: { spice: "cumin" }, not: /seed|whole|dhan|coriander|mix/i }, { spoon: 6, pack: [30, 300], cupboard: true, keeps: LONG, usda: "tiny" });
veg("paprika", "paprika", "g", { type: "spice-single", attrs: { spice: "paprika" }, not: /smoked/i }, { spoon: 7, pack: [30, 300], cupboard: true, keeps: LONG, usda: "tiny" });
veg("cinnamon", "ground cinnamon", "g", { type: "spice-single", attrs: { spice: "cinnamon" }, not: /stick|whole|sugar|bark|quill/i }, { spoon: 8, pack: [20, 300], cupboard: true, keeps: LONG, usda: "tiny" });
veg("chilli-flakes", "dried crushed chillies or chilli powder", "g", [{ type: "spice-single", attrs: { spice: "crushed-chilli" }, not: /smok|garlic|whole/i }, { type: "spice-single", attrs: { spice: "chilli-powder" }, not: /smok|garlic|mix/i }], { spoon: 6, pack: [20, 300], cupboard: true, keeps: LONG, usda: "tiny" });
veg("mixed-herbs", "dried mixed herbs", "g", { type: "herbs-dried", attrs: { herb: "mixed" }, not: /salt|season|salad/i }, { spoon: 3, pack: [10, 200], cupboard: true, keeps: LONG, usda: "tiny" });
veg("bay-leaves", "bay leaves", "g", { type: "herbs-dried", attrs: { herb: "bay-leaves" }, not: /ground/i }, { piece: p(0.2, "bay leaf", "bay leaves"), pack: [3, 100], cupboard: true, keeps: LONG, usda: "tiny" });
veg("chicken-spice", "chicken spice", "g", { type: "spice-braai", attrs: { for: "chicken" }, is: /chicken spice|spice.*chicken/i, not: /peri|bbq|all.?in.?one|sishebo|lemon|air|butter|tikka|curry/i }, { spoon: 10, pack: [60, 500], cupboard: true, keeps: LONG, usda: "tiny" });
veg("braai-spice", "braai spice", "g", { type: "spice-braai", attrs: { for: "braai" }, is: /spice|season/i, not: /peri|hot|chilli|all.?in.?one|sishebo|salt free/i }, { spoon: 10, pack: [60, 500], cupboard: true, keeps: LONG, usda: "tiny" });
meat("stock-chicken", "chicken stock cubes", "each", { type: "stock", is: /chicken/i, not: /curry|pot\b|liquid|noodle|powder|demi|concentrate|low salt|reduced/i }, { piece: p(1, "cube"), pack: [6, 48], cupboard: true, keeps: LONG, usda: "tiny" });
meat("stock-beef", "beef stock cubes", "each", { type: "stock", is: /beef/i, not: /chilli|curry|pot\b|liquid|powder|demi|concentrate|low salt|reduced/i }, { piece: p(1, "cube"), pack: [6, 48], cupboard: true, keeps: LONG, usda: "tiny" });
veg("stock-veg", "vegetable stock cubes", "each", { type: "stock", is: /vegetable/i, not: /pot\b|liquid|powder|concentrate|beef|chicken|low salt|reduced/i }, { piece: p(1, "cube"), pack: [6, 48], cupboard: true, keeps: LONG, usda: "tiny" });
veg("soy-sauce", "soy sauce", "ml", { type: "soy-sauce", attrs: { kind: "soy" }, not: /spray|sweet|mushroom|tamari|gluten|sushi|season|sachet/i }, { pack: [100, 1000], cupboard: true, keeps: LONG, usda: "tiny" });
fish("worcester", "Worcester sauce", "ml", { type: "soy-sauce", attrs: { kind: "worcester" }, not: /spice|sprinkle/i }, { mlIsG: true, pack: [100, 1000], cupboard: true, keeps: LONG, usda: "tiny" });
veg("tomato-sauce", "tomato sauce", "ml", { type: "tomato-sauce", not: /chilli|hot|spic|peri|sugar|lite|braai|pasta|bbq|sachet/i }, { mlIsG: true, pack: [350, 2000], cupboard: true, keeps: 180, usda: "11935" });
veg("chutney", "fruit chutney", "g", { type: "chutney", is: /chutney/i, not: /hot|chilli|garlic|sugar|lite|sachet|jalap|carb/i }, { mlIsG: true, spoon: 18, pack: [200, 1200], cupboard: true, keeps: 180, usda: "tiny" });
veg("mayonnaise", "mayonnaise", "g", { type: "mayonnaise", is: /mayo/i, not: /peri|garlic|chilli|vegan|cream\b|flavou?r|sachet|truffle|jalap|chipot|bacon|japan|kewpie|egg free|plant|carb|sriracha/i }, { mlIsG: true, spoon: 14, pack: [350, 2000], cupboard: true, keeps: 60, usda: "04018" });
veg("mustard", "mustard", "g", { type: "mustard", not: /powder|seed|honey|dijon|whole ?grain|english|dress/i }, { mlIsG: true, spoon: 15, pack: [150, 1000], cupboard: true, keeps: 180, usda: "tiny" });
veg("sweet-chilli", "sweet chilli sauce", "ml", { type: "chilli-sauce", attrs: { kind: "sweet-chilli" }, is: /sweet chil/i, not: /mayo|sachet|dip|salsa|carb/i }, { mlIsG: true, pack: [200, 1000], cupboard: true, keeps: 180, usda: "tiny" });
veg("peri-peri", "peri-peri sauce", "ml", { type: "chilli-sauce", attrs: { kind: "peri-peri" }, is: /sauce/i, not: /mayo|sachet|marinade|spice|creamy|carbsmart|honey|mango/i }, { mlIsG: true, pack: [125, 1000], cupboard: true, keeps: 180, usda: "tiny" });
veg("baking-powder", "baking powder", "g", { type: "baking-powder", attrs: { kind: "baking-powder" } }, { spoon: 13, pack: [40, 500], cupboard: true, keeps: LONG, usda: "tiny" });
veg("yeast", "instant yeast", "g", { type: "baking-powder", attrs: { kind: "yeast" }, is: /yeast/i, not: /fresh|nutrit|brew|flake/i }, { piece: p(10, "sachet"), pack: [8, 500], cupboard: true, keeps: 180, usda: "tiny" });
veg("apricot-jam", "apricot jam", "g", { type: "jam", attrs: { flavour: "apricot" }, not: /sugar|lite|organic|no added|preserve/i }, { spoon: 20, pack: [250, 1200], cupboard: true, keeps: 180, usda: "19297" });
veg("honey", "honey", "g", { type: "honey", not: /raw|fynbos|organic|comb|mustard|manuka|flavou?r|sachet/i }, { spoon: 21, pack: [250, 1000], cupboard: true, keeps: LONG, usda: "19296" });
veg("onion-soup", "brown onion soup powder", "g", { type: "soup-powder", is: /brown onion/i, not: /mug|cup/i }, { spoon: 9, pack: [40, 400], cupboard: true, keeps: LONG, usda: "tiny" });
veg("corn-flour", "corn flour (Maizena)", "g", { type: "custard-powder", is: /corn ?flour|maizena|corn starch/i, not: /custard/i }, { spoon: 8, pack: [200, 1000], cupboard: true, keeps: LONG, usda: "20027" });

export const INGREDIENTS: readonly Ingredient[] = list;
export const INGREDIENT = new Map(list.map((i) => [i.key, i]));
if (INGREDIENT.size !== list.length) throw new Error("meals: an ingredient is listed twice");
