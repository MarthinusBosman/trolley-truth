/**
 * More borders between kinds, for decide.ts: [kinds it was read as, the right kind, what the title says, but not when it says this].
 * Found by reading 2 630 joins, the 600 oddest prices per unit and the 945 products whose shops' titles name different kinds.
 */
export const SAME_THING: [from: string[], to: string, says: RegExp, not?: RegExp][] = [
  // One product that shops call by two kinds.
  [["ready-meal"], "baby-food", /\bumatie\b/i],
  [["dishwashing-liquid"], "dishwasher", /\bbeckmann\b.*\bdish ?wash/i],
  [["kitchen-storage"], "baby-gear", /\bpigeon\b.*\bmilk\b/i],
  [["baby-jelly"], "petroleum-jelly", /\bblue seal\b/i, /\bbaby\b/i],
  [["glycerine"], "petroleum-jelly", /\btissue oil jelly\b/i],
  [["insect-spray", "air-freshener-refill", "mosquito-repellent"], "mosquito-coils", /\bliq(?:uid)? elec|\belectr\w+ (?:insect|mosquito) killer|\binsect repell\w* (?:liquid|starter)|\braid essentials le\b|\bdoom liquid refill|\bpowergard\b.*\brefill|\bpeaceful sleep\b.*\brefill/i],
  [["bleach"], "bathroom-cleaner", /\bdomestos power foam\b/i],
  [["toilet-cleaner"], "stain-remover", /\bcarbro\b.*\bmachine\b/i],
  [["laundry-bar"], "stain-remover", /\boxi ultra\b/i],
  [["furniture-polish"], "shoe-polish", /\bplush\b.*\bbrown\b/i],
  [["air-freshener"], "air-freshener-refill", /\bglade auto\b/i],
  [["air-freshener"], "deodorant", /\blenth[eé]ric\b.*\bmist\b/i],
  [["incontinence"], "nappies", /\bdry ?nites\b/i],
  [["corn-snacks"], "baby-snacks", /\bhey baby\b|\bkl fruity puffs\b/i],
  [["milk-powder"], "baby-formula", /\bpel[ar]+gon\b/i],
  [["dairy-juice", "baby-formula"], "milk-blend", /\bgrowth (?:\d\+ )?milk\b/i],
  [["sorghum"], "porridge", /\bpurity mabele\b/i],
  [["oats"], "baby-cereal", /\bpurity\b/i],
  [["cheese-gouda", "cheese-cheddar"], "cheese-processed", /\bmaxi slice|\bcheese slices\b/i, /\bnatural\b/i],
  [["cheese-mozzarella"], "cheese-processed", /\bprocessed\b/i],
  [["beans-tinned"], "beans-dried", /\bpride\b.*\bbeans\b/i, /\btin|\bbrine\b/i],
  [["cook-in-sauce"], "packet-sauce", /\bimana\b.*\bsauce\b.*\b\d\d ?g\b/i], // 38 g of powder
  [["tissues"], "toilet-paper", /\bkitten soft\b.*\bsheets\b/i],
  // One thing that stood on two shelves.
  [["condiment"], "braai-sauce", /\bgarlic sauce\b/i],
  [["snack-mix", "dried-fruit"], "nuts", /\bpeanuts? (?:&|and|n) raisin|\braisins? (?:&|and) peanut/i, /coated|choc|yog|trail|brittle/i],
  [["snack-mix"], "veg-crisps", /\bbhoola'?s\b.*\bcrackles\b/i],
  [["veg-crisps"], "corn-snacks", /\bstreaky crackles\b/i],
  [["gum"], "supplements-other", /\bnicorette\b|\bnicotine\b/i],
  // One thing on the wrong shelf in every shop.
  [["gravy"], "dog-food-wet", /\bmarltons\b/i],
  [["conditioner", "shampoo"], "pet-grooming", /\bbob martin\b/i],
  [["supplements-other"], "tick-flea", /\bantezole\b/i],
  [["shaving-cream"], "hair-oil", /\b(?:beard|moustache)\b.*\boil\b/i],
  [["stain-remover"], "shoe-polish", /\bshoe dye\b/i],
  [["bread"], "baking-mix", /\bpre-?mix\b/i],
  [["tissues"], "cleaning-wipes", /\bbro wipes\b/i],
  [["snuff"], "stomach", /\bcast[oe]r oil\b/i],
  [["skin-medicine"], "supplements-other", /\blysine\b.*\btab/i],
  [["baby-lotion"], "sunscreen", /\bsunscreen\b/i],
  [["dried-fruit"], "chocolate-box", /\btumbles\b/i],
  [["cloths"], "bath-accessories", /\bbath (?:sheet|towel)\b/i],
  [["deodorant"], "air-freshener", /\bpillow mist\b/i],
  [["glass-cleaner"], "mops-brooms", /\bgood grips\b|\bsqueegee\b/i],
  [["omega-oils"], "supplements-other", /\bco-?enzyme\b|\bco-?q\s?-?10\b|\bq10\b/i, /omega|fish|krill|salmon/i],
];
