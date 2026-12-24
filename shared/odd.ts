/**
 * Neighbours on the shelf that are not quite what the word means: bones for "stewing beef", a dairy snack for "yoghurt", after-sun for
 * "sunscreen". They stay in the list with a note, but never win and never land on a shopping list, unless they were asked for.
 * Pure; runs in the browser and works on titles alone.
 */
type Rule = [type: string, title: RegExp, note: string, asked: RegExp, unless?: RegExp];
const RULES: Rule[] = [
  ["beef-stew", /\bbones\b|marrow/i, "bones", /bone|been|marrow|murg|soup|sop/i],
  ["lamb-stew", /\bbones\b/i, "bones", /bone|been|soup|sop/i],
  ["bacon", /minced|\bdiced\b|\bbits\b|bacon roll|off ?cuts|cutts|chopped/i, "bits or mince, not rashers", /minc|dice|bits|roll|cut|chop/i],
  ["boerewors", /braai ?wors|\bwors\b|sizzler/i, "wors, not boerewors", /(?<!boere ?)wors/i, /boere ?wors/i],
  ["yoghurt", /dairy snack|funyo/i, "a dairy snack, not yoghurt", /snack|funyo|yogofun/i],
  ["sunscreen", /after ?-?sun|self ?-?tan|tanning|bronz/i, "after-sun or tanning, no sunscreen", /after|tan|bronz/i],
  ["shaving", /eyebrow|double edge|\brazor blades\b(?! ?(?:refill|cartridge))|trimmer/i, "loose blades or an eyebrow razor", /blade|lemm|eyebrow|minora|double|trimmer/i, /disposable/i],
  ["ice-cream", /frozen dess?ert/i, "a frozen dessert, not ice cream", /dess?ert/i, /ice ?cream/i],
  ["mayonnaise", /salad cream/i, "salad cream", /salad|slaai/i],
  ["conditioner", /2 ?-?in ?-?1|shampoo/i, "shampoo and conditioner in one", /shampoo|2 ?-?in/i],
  ["juice", /smoothie|\b(?!100)\d{1,2} ?%|nectar|\bdrink\b|ready to drink|burst|flavoured(?!.*100 ?%)/i, "a juice drink or nectar, not 100% juice", /smooth|drink|nectar|%|oros|krush|cappy|burst|blend/i, /100 ?%(?!.*smoothie)/i],
  ["cola", /\bzero\b|\blight\b|no sugar|sugar ?-?free|\bdiet\b|\bmax\b/i, "without sugar", /zero|light|lite|no sugar|sugar ?-?free|diet|max|suikervry/i],
  ["soft-drink", /\bzero\b|no sugar|sugar ?-?free|\bdiet\b/i, "without sugar", /zero|light|lite|no sugar|sugar ?-?free|diet|suikervry/i],
  ["jelly-sweets", /krush|fruit snack/i, "fruit purée, not sweets", /krush|fruit snack/i],
  ["rice", /brown|whole ?grain|\bwild\b|basmati|jasmine|arborio|risotto|sushi|\bred\b/i, "another kind of rice", /brown|bruin|grain|wild|basmati|jasmine|arborio|risotto|sushi|red/i],
  ["tomato-sauce", /chilli|\bhot\b|spicy|peri|braai/i, "a spicy one", /chil|hot|spicy|peri|braai/i],
  ["baked-beans", /chilli|curry|bbq|barbe|peri|hot|spicy|sausage|vienna/i, "with another flavour", /chil|curr|bbq|barbe|peri|hot|spicy|saus|vien/i],
  ["bird-food", /poultry|chick\b|layer|hen\b/i, "feed for chickens", /poultry|chick|layer|hen/i],
  ["refuse-bags", /multi-? ?purpose|dog waste|\bpoop?\b/i, "small bags", /multi|dog|poo/i],
  ["beef-mince", /beef (?:&|and) pork|\bmix(?:ed)?\b|\bsoya?\b/i, "mixed with other meat or soya", /mix|pork|soy/i],
  ["peanut-butter", /smart ?food|cereal|powder|porridge/i, "a cereal or powder, not a spread", /smart|cereal|powder|porridge/i],
  ["cereal", /home ?brew|\bmalt\b(?!ed)/i, "malt for brewing, not cereal", /malt|brew/i],
  ["ice", /slush|puppie|fruit|lemonade|rocket|zooty|lolly/i, "a slush or ice lolly, not ice", /slush|puppie|fruit|lemonade|rocket|zooty|lolly/i],
  ["charcoal", /\bwood\b|\blogs?\b|kindling/i, "wood, not charcoal", /wood|hout|logs?\b|kindling/i],
  ["tomatoes-tinned", /onion/i, "with onion", /onion|uie|smoor|mix/i],
  ["pasta-sauce", /spaghetti|hoops|pasta in/i, "ready pasta in sauce, not a sauce", /spaghetti|hoops|pasta in/i],
  ["pepper", /all ?-?in ?-?one|\bsalt\b|lemon/i, "a mix, not plain pepper", /all|salt|sout|lemon|suurlemoen/i],
  ["coffee-instant", /\b[23] ?-?in ?-?1\b/i, "coffee with milk and sugar in it", /in ?-?1|in one|sachet/i],
  ["chocolate-slab", /cooking|baking|bake|easy ?melt|melt easy|dessert choc|dessert milk|dessert selection/i, "chocolate for baking", /cook|bak|melt|dessert/i],
  ["syrup", /feverpain|propan|zinplex|duphalac|lactulose|immune|turbovite|paediatric|virata|alkalinis|urinary/i, "a medicine, not syrup", /fever|propan|zinplex|duphalac|lactul|immun|turbo|paediat|virata|alkal/i],
  ["ginger", /\bshot\b|spray|viral/i, "a remedy, not fresh ginger", /shot|spray/i],
  ["batteries", /hearing aid|zinc air|\bcoin\b|button|cr ?\d{4}|\blr\d/i, "small batteries for hearing aids and watches", /hearing|coin|button|watch|cr ?\d|lr ?\d|2032|2025|2016/i],
  ["caramel-treat", /curd|sauce/i, "a curd or sauce", /curd|sauce/i],
  ["baby-gear", /cleaner|\bbrush|steriliz|sterilis|warmer|\brack\b|dispenser|cooler|insulat|\bbag\b|\bclip\b|chain|holder|\bcase\b/i, "goes with it, but is not the thing itself", /clean|brush|steril|warm|rack|dispens|cool|insulat|bag|clip|chain|holder|case/i],
  ["vinegar", /balsamic|cider|\brice\b|\bwine\b|sushi|glaze|\bmalt\b/i, "another kind of vinegar", /balsam|cider|rice|rys|wine|wyn|sushi|glaze|malt|appel/i],
  ["water", /sparkling|carbonated/i, "sparkling", /spark|fizz|bruis|vonkel|sprankel|carbonat/i],
  ["cabbage", /\bred\b|chinese|savoy|sprout/i, "another kind of cabbage", /red|rooi|chin|savoy|sprout|spruit/i],
  ["milk-plant", /almond (?:&|and) oat|blend/i, "a mix of two", /mix|blend|almond.*oat/i],
  ["milk-goat", /yog(?:h|)urt|cheese/i, "yoghurt or cheese, not milk", /yog|jog|cheese|kaas/i],
  ["fish-smoked", /\bin (?:\w+ )?oil\b|\btin\b/i, "in a tin", /\btin|blik|\boil|olie/i],
  ["fish-fresh", /sashimi|smoked/i, "for sushi or smoked", /sashimi|sushi|smoke|rook/i],
  ["cake-ready", /lentil|veggie cake|potato (?:& ?|and )?(?:lentil |cake)|cookie dough/i, "a vegetable cake or dough, not cake", /lentil|veg|potato|dough/i],
  ["cake-ready", /\bloaf\b|waffle|\bbar\b|\bslices?\b|swiss roll|\bmini\b|\bmug\b|cup ?cake|brownie|blondie|meringue|pavlova|lamington|swirl|\bsponge cake \d\dg/i, "a loaf, slice or small bake, not a whole cake", /loaf|brood|bread|waffle|wafel|\bbar\b|slice|sny|roll|banana|brownie|blondie|mini|mug|cup ?cake|kolwyntjie|meringue|pavlova|lamington|ystervark|swirl|choc|sjok|tinkies|twinkie/i],
  ["spread-sweet", /peanut|frosting/i, "a peanut spread or frosting", /peanut|frost|icing/i],
  ["tomatoes-tinned", /pur[eé]e|passata|paste/i, "smooth purée, not pieces", /pur[eé]e|passata|paste|concentr/i],
  ["tomato-paste", /pur[eé]e|passata/i, "purée or passata, thinner than paste", /pur[eé]e|passata/i],
  ["viennas", /beans/i, "a tin with beans", /bean|tin/i],
  ["sausages", /ground meat|\bmince/i, "minced meat, not sausages", /ground|mince/i],
  ["pork-chops", /steak|prego|schnitzel/i, "a steak, not a chop", /steak|prego|schnitzel/i, /chop/i],
  ["frozen-veg-mixed", /\bpot\b|roast|stir ?-?fry|stew|soup/i, "a mix for one dish", /pot|roast|stir|roer|wok|stew|bredie|soup|sop/i],
  ["crackers", /pretzel/i, "pretzels, not crackers", /pretzel/i],
  ["wraps", /roti|paratha|rice paper|chapati/i, "roti or rice paper, not wraps", /roti|parat|paper|chapati|spring/i],
  ["shampoo", /\bdry shampoo/i, "dry shampoo", /dry/i],
  ["shaving", /stainless blades/i, "loose blades", /blade|lemm/i],
  ["baking-powder", /brewer|flakes|superbrew/i, "not for baking", /brew|flake/i],
  ["beef-mince", /tenderi|patt/i, "not mince", /patt/i],
  ["beef-other", /\bbones?\b/i, "bones, not meat", /\bbones?\b/i],
  ["chillies", /popper|stuffed/i, "a ready snack, not chillies", /popper|stuffed/i],
  ["pawpaw", /ointment|cream|balm/i, "an ointment, not fruit", /ointment|cream|balm/i],
  ["mops-brooms", /refill|replacement|\bhead\b|spare/i, "a spare part", /refill|replace|head|spare/i],
];
const BY = new Map<string, Rule[]>();
for (const r of RULES) { const l = BY.get(r[0]); if (l) l.push(r); else BY.set(r[0], [r]); }

/** What to say about a product that is not quite the kind it stands with; null when it is, or when the shopper asked for it. */
export function oddOne(type: string | null | undefined, title: string, asked = ""): string | null {
  for (const [, says, note, wanted, unless] of BY.get(type ?? "") ?? []) if (says.test(title) && !unless?.test(title) && !wanted.test(asked)) return note;
  return null;
}
