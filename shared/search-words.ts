/**
 * What the search box needs to know about words, and the title reader does not. Small: it goes to the browser.
 * Extra names for kinds (translations, slang) live in taxonomy/more-words.ts and reach the browser through types.json.
 */
import { fold, foldAll } from "./words.ts";

const lines = (s: string) => s.split(/[\n,]/).map((x) => x.trim()).filter(Boolean);
const key = (s: string) => foldAll(s).join(" ");

/**
 * Names that mean the whole kind, whatever the title says: a search for "toilet rolls" wants every toilet paper. Any other name
 * ("tripe", "puff pastry", "french polony") must be in the title, as long as at least one product has it.
 */
export const WHOLE_KIND = new Set(lines(`
  insipho yokuwasha, isepha yokuvasa, sesepa sa ho hlatswa, insipho yezitsha, isepha yezitya, sesepa sa dijana, insipho yokugeza, isepha yokuhlamba, sesepa sa ho hlapa, lebese la bana, lebese la lesea, ubisi lwengane, ubisi lwezingane, ubisi losana, ukudla kwezinja, ukutya kwenja, dijo tsa ntja, phofo ya bohobe, phofo ya koro, oli ya ho pheha, itiye lerooibos, iti yerooibos, tee ya rooibos, nama ya kgoho, nama ya kgogo, inyama yenkuku,
  cockroach killer, cockroach spray, suckers, sucker, stokkielekkers, stokkielekker, indigestion, indigestion tablets, lunch bags, lunch bag, boxed chocolates, cooldrink, cooldrinks, colddrink, cold drink, koeldrank, baby food, baby jars, pap, pap meal, maize flour, dish soap, dishwashing soap, washing up liquid, dishwasher liquid, tin fish, tinned fish, squash, bum cream, dog treats, washing gel, washing pods, washing capsules, rubber gloves, dishcloth, earbuds,
  brick margarine, braai wors, boerie wors, braai meat, stew meat, beef stew, bush tea, coffee powder, bath bar, toilet soap, greenbar, peanut spread, boiled sweets, ice blocks, cake premix, fowl food, fly spray, pain killers, pot scourers, pastry sheets, frozen fries, slap tjips,
  uht milk, uht, longlife milk, long life milk, powdered milk, instant milk powder, flavoured dairy drink, dairy free milk, tea creamer, coffee creamer, yoghurt drink, drinking yoghurt, dairy fruit mix, dairy juice,
  dairy fruit juice, fruit and dairy, dairy butter, hen eggs, paw paw, spanspek, sweet melon, sweetmelon, melon, fresh fruit mix, garlic cloves, butternut squash, sweetcorn cobs, corn on the cob, mealies, mielies, green mealies, fresh vegetable mix, vegetable mix,
  veg pack, chicken pieces, mixed portions, chicken portions, mixed chicken portions, iqf mixed portions, spinach, lettuce, salad leaves, mince meat, mince, potjiekos, stewing beef, stewing lamb, lamb stewing, stewing mutton, lamb stew, spare ribs, spareribs, pork spare ribs,
  sosaties, kebabs, sosatie, kebab, wors, hot dogs, viennas, vienna, frankfurters, russians, sliced meat, cold cuts, cooked meat, frozen fish fillets, fish fillets, sliced biltong, dry wors, droe wors, drywors, droewors, sliced bread, sandwich bread,
  toaster bread, loaf, flour tortillas, wraps, tortilla, tortillas, tortilla wraps, french loaf, french bread, beskuit, oven chips, french fries, potato fries, potato chips frozen, slap chips, crispy fries, fries, frozen country vegetables, vegetable mix frozen,
  garden vegetables, garden peas, petit pois, corn kernels frozen, dairy ice cream, ice cream tub, ice cream bars, ice cream multipack, ice lollies, ice lolly, ice cream sticks, frozen pizza, frozen meal, frozen meals, ready meal, fresh dip, dips, chilled soup, white maize meal,
  sugar alternative, sweetener tablets, instant dessert, dessert mix, dessert topping, ice cream sauce, pure honey, squeeze honey, raw honey, durum wheat pasta, durum wheat semolina pasta, noodles pasta, 2 minute noodles, two minute noodles, instant porridge, soft porridge,
  instant breakfast porridge, sweet corn, creamy dressing, fruit chutney, gravy powder, instant gravy, thickener, instant soup, thick soup, soup sachet, cup soup, soup powder, dry sauce, sauce sachet, instant sauce, sauce powder, pure sunflower oil, seed oil, cooking oil,
  cooking spray, non stick spray, cooking oil spray, non stick cooking spray, konfyt, jam, savoury biscuits, savoury biscuit, snack crackers, koekies, cookies, cookie, breath mints, mint sweets, cola soft drink, soft drink, sparkling drink, flavoured soft drink,
  sparkling soft drink, carbonated soft drink, carbonated drink, mineral water, still mineral water, natural mineral water, flavoured water, sparkling flavoured drink, flavoured sparkling drink, fruit juice blend, juice blend, fresh juice, fruit blend, still juice, juice box,
  juice concentrate, concentrate, drink concentrate, concentrated juice, cordial concentrate, drink powder, powder drink, powdered drink, instant powdered drink, instant drink, iced tea, ice tea, energy drink can, isotonic drink, coffee granules, roast coffee, roast and ground,
  coffee pods, coffee capsules, espresso pods, espresso capsules, herbal infusion, infusion, wellness tea, herbal tea, fruit tea, drinking chocolate, hot chocolate powder, chocolate drink powder, instant hot chocolate, diapers, diaper, disposable nappies, disposable nappy,
  wet wipes, baby wet wipes, infant formula, baby milk, baby milk powder, infant cereal, baby porridge, toilet rolls, toilet roll, toilet tissue, bathroom tissue, luxury toilet paper, flushable wipes, facial tissues, facial tissue, white tissues, tissue box, handkerchiefs,
  hair shampoo, hair conditioner, conditioning, hair dye, permanent hair colour, permanent colour, hair colourant, hair colouring, creme colour, tooth paste, tooth brush, mouth wash, mouthrinse, mouth rinse, oral rinse, bath soap, beauty bar, beauty soap, cleansing bar,
  hygiene soap, hygiene bar, bar soap, liquid hand soap, hand soap, hand wash, handwash, liquid soap, liquid handwash, liquid hand wash, antibacterial hand wash, feminine wash, intimate wash, vaginal wash, intimate cleansing, body wash, bodywash, shower gel, showergel, shower cream, shower foam, body cleanser,
  face wash, facial wash, face cream, facial cream, facial moisturiser, day cream, sun protection, sun cream, suncream, sunscreen, lip balm, lipbalm, antiperspirant, anti-perspirant, anti perspirant, deo, deo spray, antiperspirant deodorant, razors, razor, period pads, sanitary pads, sanitary towels, panty liners,
  panty liner, liners, daily liners, everyday liners, fish oil, immune booster, immune support, braai seasoning, painkiller tablets, laundry powder, detergent powder, laundry detergent powder, detergent washing powder, laundry detergent, detergent, laundry liquid, liquid detergent, washing liquid, liquid laundry detergent,
  laundry detergent liquid, fabric conditioner, softener refill, fabric conditioner refill, dishwash, dish washing liquid, dish liquid, liquid dishwash, dishwashing liquid refill, dish wash, dish wash liquid, dishwasher tablets, dishwashing tablets, dishwasher detergent, automatic dishwashing tablets, auto dishwashing tablets,
  multi purpose bleach, toilet bowl cleaner, toilet cleaner, paper towel, paper towels, kitchen roll, kitchen rolls, kitchen paper, household towels, household towel, kitchen paper towel, napkins, luncheon serviettes, party serviettes, black bags, black bag, bin bags, bin liners, garbage bags, foil, kitchen foil, plastic wrap, cling film,
  dog kibble, dog meal, pet food, bird seed, wild bird seed, birdseed, chicken seasoning, spice mix, spice blend, seasoning, curry spice, curry powder, spice, spices, braai spice, meat spice, multipurpose cleaner, multi purpose cleaner, surface cleaner, household cleaner, all purpose cleaner, cream cleaner, cleaning liquid, window cleaner, glass cleaner,
  tile cleaner, floor cleaner, rat poison, mouse poison, rat bait, insecticide, bug spray, insect spray, room spray, room freshener, home spray, insect repellent, mosquito repellent, furniture polish, wood polish, birthday cake, birthday cakes, cough mixture, cough syrup, cough and cold syrup, cough linctus, linctus, headache tablets, headache, pain relief tablets, painkillers, painkiller,
  fire starters, fire starter, bubble bath, foam bath, body lotion, body cream, hand cream, hand lotion, moisturiser, skin cream, hair food, hairfood, vitamins, multi vitamin, plasters, condoms, sweets, chicken stock cubes, stock powder, charcoal, bbq sauce, burger patties, burgers, sausages, sausage
`).map(key));

/** Shops write the same thing in different ways; a title with one of these answers a search for another. */
const SAME = `
  d d3, roti rotis, slice sliced, bun roll rolle, donut doughnut, mayo mayonnaise, haloumi halloumi, tumeric turmeric borrie, bicarb bicarbonate, soy soya, pod capsule cap, tissue toilet, flapjack pancake crumpet, sprinkle vermicelli vermicilli hundred, samoosa samosa, chamomile camomile,
  courgette marrow, water brine, spice seasoning, diaper nappy brief, rasher bacon, sour suur, prawn shrimp, facecloth washcloth, pacifier dummy soother, bubble foam, cornflour cornstarch maizena, jalapeno jalapenos, popsicle lolly, worcester worcestershire holbrook holbrookes lazenby, achaar atchar achar, peri-peri periperi, mealie maize mielie corn,
  braaiwors wors boerewors, bobotie bobotie, smokies russian, griller grill cheesegriller, tablet tab, icing icing, kernel kernal, mac macaroni, coriander dhania danya, biryani breyani biriyani, castor caster, cooldrink colddrink, purifier sanitiser, wood hout log
`;
const same = new Map<string, string[]>();
for (const g of lines(SAME)) { const w = [...new Set(g.split(/\s+/).map((x) => fold(x)))]; for (const x of w) same.set(x, [...(same.get(x) ?? []), ...w.filter((y) => y !== x)]); }
/** Does a title (its folded words) say this word, or another word for the same thing? */
export const says = (title: ReadonlySet<string>, w: string): boolean => title.has(w) || !!same.get(w)?.some((x) => title.has(x));

/** The other words for the same thing. It goes both ways: a title with one of them is found by this word. */
export const alsoSaid = (w: string): readonly string[] => same.get(w) ?? [];

/** What people call a thing -> what shops call it. Read before anything else. */
export const INSTEAD: [from: string[], to: string[]][] = ([
  ["koejawel", "guava"], ["koejawels", "guava"], ["ugwava", "guava"], ["igwava", "guava"], ["kwaba", "guava"], ["canned", "tinned"], ["inyama yenkukhu", "chicken"], ["inyama yenkomo", "beef"], ["inyama yengulube", "pork"], ["sun cream", "sunscreen"], ["bully beef", "corned meat"], ["corned beef", "corned meat"], ["bullybeef", "corned meat"], ["mogodu", "tripe"], ["ulusu", "tripe"], ["mala mogodu", "tripe"], ["afval", "tripe"], ["walkie talkies", "chicken heads and feet"], ["walkie talkie", "chicken heads and feet"], ["maotwana", "chicken feet"],
  ["amanqina", "chicken feet"], ["hoenderpootjies", "chicken feet"], ["hoenderlewer", "chicken livers"], ["hoenderlewers", "chicken livers"], ["hoenderlewertjies", "chicken livers"], ["beeslewer", "ox liver"], ["skop", "sheep head"], ["smiley", "sheep head"], ["creme soda", "cream soda"], ["jelly powder", "jelly"], ["jellie", "jelly"], ["jello", "jelly"],
  ["gemmerkoekies", "ginger biscuits"], ["gemmerbier", "ginger beer"], ["melktert", "milk tart"], ["hoenderpastei", "chicken pie"], ["hoender pastei", "chicken pie"], ["ysterbrou", "iron brew"], ["rookspek", "bacon"], ["pannekoekmeel", "pancake mix"], ["pannekoek", "pancake"], ["suurlemoensap", "lemon juice"], ["coke", "coca cola"], ["cokes", "coca cola"], ["woolies", "woolworths"], ["panados", "panado"], ["lemoensap", "orange juice"], ["appelsap", "apple juice"], ["druiwesap", "grape juice"], ["pampoen", "pumpkin"], ["ithanga", "pumpkin"], ["mokopu", "pumpkin"], ["vuurhoutjies", "matches"], ["umentshisi", "matches"], ["metjhese", "matches"], ["pull ups", "nappy pants"], ["pullups", "nappy pants"], ["mopani worms", "mopani"], ["mopane worms", "mopani"], ["kota bread", "bread"], ["kota", "bread"], ["2min noodles", "2 minute noodles"], ["2minute noodles", "2 minute noodles"],
  ["isibindi", "chicken livers"], ["izibindi", "chicken livers"], ["sebete", "chicken livers"], ["imvubelo", "yeast"], ["iyisti", "yeast"], ["igwele", "yeast"], ["tomoso", "yeast"], ["rasenkise", "raisins"], ["dirasenkise", "raisins"], ["udali", "lentils"], ["dilentele", "lentils"], ["umtshayelo", "broom"], ["lefielo", "broom"], ["bantetjhe", "bandage"],
  ["future life", "futurelife"], ["pot noodles", "cup noodles"], ["pot noodle", "cup noodles"], ["mac n cheese", "macaroni cheese"], ["mac and cheese", "macaroni cheese"], ["macaroni and cheese", "macaroni cheese"], ["icing suiker", "icing sugar"], ["maize corn flour", "corn flour"], ["aarbei jogurt", "strawberry yoghurt"], ["hot dog sausages", "viennas"], ["salmon fillet", "salmon portion"], ["salmon fillets", "salmon portion"], ["salmon steak", "salmon portion"], ["salmon steaks", "salmon portion"],
] as [string, string][]).concat(lines(`
  fc milk = full cream milk, lf milk = low fat milk, ff milk = fat free milk, pb = peanut butter, p nut butter = peanut butter, pnut butter = peanut butter, gr beans = green beans, cot cheese = cottage cheese, cott cheese = cottage cheese, loo pap = toilet paper, liq = liquid, brown sug = brown sugar, white sug = white sugar, van essence = vanilla essence,
  fab soft = fabric softener, fab softener = fabric softener, bisc = biscuits, choc chip cook = choc chip cookies, frz = frozen, swt = sweet, bicarb of soda = bicarbonate of soda, wholew = whole wheat, kellogs = kelloggs, stoney ginger = stoney, w paper = toilet paper,
  sw potato = sweet potato, sw potatoes = sweet potatoes, pot salad = potato salad, green grapes = white grapes, groen druiwe = white grapes, grondbone = peanuts, lae vet = low fat, laevet = low fat, skoon lap = cleaning cloth, skoonmaaklap = cleaning cloth, skoonmaaklappe = cleaning cloths,
  geblikte perskes = tinned peaches, geblikte vrugte = tinned fruit, geblikte = tinned, rooibos honey tea = honey rooibos tea, tin beans = tinned beans, tin peas = tinned peas, meat for potjie = potjiekos, potjie meat = potjiekos, potjievleis = potjiekos, fruit and nut chocolate = fruit nut chocolate slab,
  hond kos = dog food, honde kos = dog food, kat kos = cat food, sop bene = beef bones, sopbene = beef bones, soup bones = beef bones, skoonmaak asyn = cleaning vinegar, pastei = pie, pasteie = pies, vleispastei = meat pie, worsrolletjies = sausage rolls, skons = scones, vrugtekoek = fruit cake, aartappelslaai = potato salad,
  bruin rys = brown rice, bruinrys = brown rice, wit rys = white rice, growwe sout = coarse salt, sout growwe = coarse salt, fynsout = fine salt, fyn sout = fine salt, broodmeel = bread flour, koekblom = cake flour, koekmeel = cake flour, bruismeel = self raising flour, bruis meel = self raising flour,
  appelkooskonfyt = apricot jam, appelkoos konfyt = apricot jam, aarbeikonfyt = strawberry jam, aarbei konfyt = strawberry jam, vyekonfyt = fig jam, koeksoda = bicarbonate of soda, bakpoeier = baking powder, gis = yeast, suurdeeg = yeast, kremetart = cream of tartar, geursel = essence, klapper = coconut, mielieblom = maizena,
  kaneel = cinnamon, naeltjies = cloves, neutmuskaat = nutmeg, koljander = coriander, fyn gemmer = ground ginger, lourierblare = bay leaves, pietersielie = parsley, preie = leeks, raap = turnip, brandrissies = chillies, suikerbone = sugar beans, botterbone = butter beans, ertjiesop = pea soup, sardyne = sardines, sardynne = sardines,
  grondboontjies = peanuts, amandels = almonds, rosyne = raisins, dadels = dates, droe perskes = dried peaches, droe appelkose = dried apricots, amandelmelk = almond milk, sojamelk = soya milk, sjokolademelk = chocolate milk, karringmelkbeskuit = buttermilk rusks,
  lamsboud = leg of lamb, skaapboud = leg of lamb, varkboud = pork leg, skaapnek = lamb neck, beesstert = oxtail, varkpootjies = pork trotters, kaasgrillers = cheese grillers, garnale = prawns, volstruis = ostrich, eend = duck, visvingers = fish fingers, viskoekies = fish cakes, hoenderburgers = chicken burgers, hoendersosaties = chicken kebabs, blikkiesperskes = tinned peaches,
  groen seep = green soap, blou seep = blue soap, staalwol = steel wool, besem = broom, emmer = bucket, toiletborsel = toilet brush, tandestokkies = toothpicks, strooitjies = straws, sosatiestokkies = skewers, wasgoedpennetjies = clothes pegs, vriessakkies = freezer bags, toebroodjiesakkies = sandwich bags, aansteker = lighter, vloerpolitoer = floor polish, meubelpolitoer = furniture polish, brandspiritus = methylated spirits, blou spiritus = methylated spirits,
  oogdruppels = eye drops, levertraan = cod liver oil, tandevlos = dental floss, oorstokkies = cotton buds, voetpoeier = foot powder, fopspeen = dummy, lipstif = lipstick, naellak = nail polish, haarjel = hair gel, haarsproei = hair spray, haarborsel = hair brush, waslap = face cloth, wierook = incense,
  bottle teats = teats, bottle teat = teat, kosblik = lunch box, kosblikke = lunch box, kosblikkie = lunch box, tupperware = food container, tupperwares = food containers, q tips = cotton buds, qtips = cotton buds, ear buds = cotton buds, earbuds = cotton buds, sesepa sa ho hlapa = bath soap, sesepa sa ho hlatswa = washing powder, sesepa sa dijana = dishwashing liquid, skewer sticks = skewers, vicks vapor rub = vicks vaporub, vicks vapour rub = vicks vaporub, vapor rub = vapour rub, factor 15 = spf 15, factor 20 = spf 20, factor 30 = spf 30, factor 40 = spf 40, factor 50 = spf 50,
  chicken feet a kgoho = chicken feet, chicken feet enkukhu = chicken feet, beef tongue = tongue, ox tongue = tongue, beestong = tongue, beestonge = tongue,
  roach killer = cockroach killer, roach spray = cockroach spray, roaches = cockroach, athletes foot = antifungal, foot fungus = antifungal, antifungal powder = foot powder, voetskimmel = antifungal, vir kinders = for kids, vir kleuters = for kids,
  streepspek = streaky bacon, strepiespek = streaky bacon, skenkel = shin, skenkels = shin, beesskenkel = beef shin, lamskenkel = lamb shank, lamskenkels = lamb shank, varkskenkel = pork shank,
  paraffin = lamp paraffin, lamp lamp paraffin = lamp paraffin, liquid lamp paraffin = liquid paraffin, lamp paraffin lamp oil = lamp paraffin, apple vinegar = apple cider vinegar, lunch tin = lunch box, lunch tins = lunch box`).map((l) => l.split(" = ") as [string, string])).map(([a, b]) => [foldAll(a), foldAll(b)] as [string[], string[]]);

/**
 * Afrikaans words that only describe ("volgraan brood", "geblikte perskes"). A word of a search that names nothing is read as its English one;
 * the names themselves ("suurroom", "droewors") are left alone.
 */
export const DESCRIBES: ReadonlyMap<string, readonly string[]> = new Map(lines(`
  vars = fresh, rou = raw, volgraan = whole wheat, bruin = brown, wit = white, swart = black, rooi = red, groen = green, geel = yellow, geblikte = tinned, blikkies = tinned, bevrore = frozen, ontpitte = pitted, pitlose = seedless, ontbeende = deboned, aarbei = strawberry, aarbeie = strawberry, perske = peach, appelkoos = apricot, piesang = banana, lemoen = orange, appel = apple, druiwe = grape, sjokolade = chocolate, vanielje = vanilla, gemmer = ginger, heuning = honey, kaas = cheese, hoender = chicken, bees = beef, vark = pork, lam = lamb, skaap = lamb,
  gerookte = smoked, gerasperde = grated, gesnyde = sliced, gekookte = cooked, gebakte = baked, gesoute = salted, ongesoute = unsalted, gedroogde = dried, droe = dried, gemengde = mixed, growwe = coarse, fyn = fine, suikervrye = sugar free, suikervry = sugar free, glutenvrye = gluten free, glutenvry = gluten free, organiese = organic, vrylopende = free range, vryloop = free range, gladde = smooth, grof = coarse, skoonmaak = cleaning, soet = sweet, suur = sour, warm = hot, sagte = soft, esinsundu = brown, ensundu = brown, esimdaka = brown, emdaka = brown, esimhlophe = white, emhlophe = white, lae vet = low fat`).map((l) => { const [a = "", b = ""] = l.split(" = "); return [key(a), foldAll(b)]; }));

/** Staples that people type in a row without an "and" ("milk bread eggs"). None of them describes another one. */
export const ALONE = new Set("butter margarine yeast jam botter gis konfyt milk bread egg sugar tea coffee rice flour salt pepper vinegar oil bacon onion potato tomato soap nappy melk brood eier suiker tee koffie rys meel sout asyn olie spek uie aartappel tamatie seep".split(" ").map(fold));

/**
 * Afrikaans writes two words as one ("kaaswors", "hoendernekkies"), more of them than any list can hold. Both halves are known here, so a word that
 * no list and no title has is read as its two English halves.
 */
const pairs = (s: string) => new Map(lines(s).flatMap((l) => { const [en = "", af = ""] = l.split(":"); return af.trim().split(/\s+/).map((w) => [w, en.trim()] as const); }));
const FRONT = pairs(`chicken: hoender, turkey: kalkoen, beef: bees, pork: vark, lamb: lam lams skaap, fish: vis, cheese: kaas, butter: botter, milk: melk, cream: room, egg: eier, potato: aartappel ertappel, sweet potato: patat, tomato: tamatie, onion: ui uie, carrot: wortel, pumpkin: pampoen, butternut: botterskorsie, spinach: spinasie, corn: mielie, pea: ertjie, bean: boontjie, lentil: lensie, vegetable: groente, mushroom: sampioen, garlic: knoffel, ginger: gemmer, curry: kerrie, chilli: brandrissie,
  apple: appel, pear: peer, peach: perske, apricot: appelkoos, green fig: groenvye groenvy, fig: vye vy, strawberry: aarbei, raspberry: framboos, grape: druiwe druif, orange: lemoen, lemon: suurlemoen sitroen, naartjie: nartjie, guava: koejawel, banana: piesang, pineapple: pynappel, watermelon: waatlemoen, coconut: klapper kokos, almond: amandel, peanut: grondboontjie grondbone, fruit: vrugte, date: dadel, raisin: rosyn, chocolate: sjokolade, vanilla: vanielje, caramel: karamel, honey: heuning, coffee: koffie, tea: tee, rice: rys, oat: hawer hawermout, bran: semel, rye: rog, soya: soja, olive: olyf, sunflower: sonneblom,
  headache: hoofpyn, cough: hoes, throat: keel, nose: neus, eye: oog, ear: oor, tooth: tand tande, foot: voet, hair: haar, baby: baba, dog: hond honde, cat: kat katte, bird: voel, floor: vloer, window: venster, oven: oond, kitchen: kombuis, dish: skottelgoed, laundry: wasgoed`);
const BACK = pairs(`jam: konfyt, juice: sap, soup: sop, sauce: sous, sausage: wors worsie worsies, pie: pastei pasteie pasteitjie pasteitjies, cake: koek, biscuits: koekie koekies, bread: brood, rusks: beskuit, flour: meel, milk: melk, oil: olie, vinegar: asyn, powder: poeier poeiers, cream: room, ointment: salf, drops: druppels, tablets: pil pille tablet tablette, salt: sout, stock: aftreksel, crisps: skyfies, sweets: lekkers, stew: bredie, mix: mengsel, essence: geursel, marmalade: marmelade, bar: stafie stafies, slices: snye snytjies, syrup: stroop, soap: seep, mince: maalvleis, chops: tjop tjops, ribs: rib ribbes ribbetjie ribbetjies, neck: nek nekkie nekkies, liver: lewer lewers lewertjies, tongue: tong, tail: stert, feet: pootjie pootjies, breast: bors borsie borsies, thighs: dye dytjies, portions: stukke stukkies, burgers: burger burgers, meatballs: frikkadel frikkadelle, yoghurt: jogurt, cheese: kaas, spread: smeer, butter: botter, tart: tert, pudding: poeding, ice cream: roomys, salad: slaai, seeds: sade saad pitte, food: kos brokkies pille, bags: sakkies sakke, brush: borsel, cloth: doek doekie lap, paper: papier, cleaner: skoonmaker, spice: speserye kruie`);
/** "kaaswors" -> "cheese sausage"; null when it is not two halves we know. */
export function halves(word: string): string | null {
  const w = word.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f'’-]/g, "");
  for (let i = w.length - 3; i >= 2; i--) {
    const back = BACK.get(w.slice(i)); if (!back) continue;
    const front = FRONT.get(w.slice(0, i)) ?? (/[se]/.test(w[i - 1]!) ? FRONT.get(w.slice(0, i - 1)) : undefined);
    if (front) return `${front} ${back}`;
  }
  return null;
}

/** Real words that people write for a thing that sounds the same: "stake", "cake flower", "tomato source". Only read so when what is typed makes no sense by itself. */
export const SOUNDS: ReadonlyMap<string, string> = new Map(Object.entries({ flower: "flour", stake: "steak", stakes: "steak", serial: "cereal", serials: "cereal", source: "sauce", meet: "meat", leaks: "leeks", bred: "bread", thyne: "thyme", pairs: "pears", muscles: "mussels", bacons: "bacon", beats: "beets", pees: "peas" }));

/** How a word sounds, roughly: "collyflower" and "cauliflower" are the same, and so are "colget" and "Colgate". */
export function sound(w: string): string {
  const s = w.replace(/ph/g, "f").replace(/c(?=[eiy])/g, "s").replace(/ck|[cq]/g, "k").replace(/x/g, "ks").replace(/z/g, "s").replace(/^[aeiouy]+/, "a");
  return (s[0] ?? "") + s.slice(1).replace(/[aeiouyh]/g, "").replace(/(.)\1+/g, "$1");
}

/** What shoppers call the stores. At the end of a search it is where they want it from: "milk shoprite", "bread at checkers". */
export const PLACES: ReadonlyMap<string, readonly string[]> = new Map([["pnp", ["pick n pay", "pick and pay", "picknpay", "pick 'n pay", "pnp"]], ["checkers", ["checkers"]], ["shoprite", ["shoprite"]], ["woolworths", ["woolworths", "woolies"]], ["clicks", ["clicks"]], ["dischem", ["dischem", "dis-chem", "dis chem"]]]);
const PLACE = new RegExp(`^(.*?\\S)\\s+(?:(?:at|by|from|in|van|@)\\s+(?:die\\s+)?)?(${[...PLACES.values()].flat().join("|")})\\s*$`, "i");
/** Around the thing itself: "specials on nappies", "candles for load shedding". */
const AROUND = [/^\s*(?:specials?|deals?|aanbiedings?|price|prices|prys|pryse)\s+(?:on|for|of|op|van|vir)\s+(?=\S)/i, /(?<=\S)\s+(?:for|vir|during|in)\s+(?:load ?-?shedding|beurtkrag)\s*$/i, /(?<=\S)\s+(?:on special|op spesiaal|specials?)\s*$/i];
/** The thing in a search, and the store it was asked from. */
export function bare(text: string): { text: string; store: string | null } {
  let t = text.replace(/(^|\s)(?:1\/2|½|0[.,]5)\s*(?:a\s+)?dozen\b/i, "$1half dozen"), store: string | null = null;
  const m = PLACE.exec(t);
  if (m) { t = m[1]!; const said = m[2]!.toLowerCase(); store = [...PLACES].find(([, names]) => names.includes(said))![0]; }
  for (const re of AROUND) t = t.replace(re, "");
  return { text: t, store };
}

/** Words that say little about what a thing is. When no title has them we don't make a point of it: "vars brood" is bread. */
export const SOFT = new Set("fresh small big large tray lekker nice nat half full kiddies good quality normal ordinary plain regular new soft school multipack".split(" ").map(fold));

/**
 * One thing out of a mixed kind ("persimmon" stands with the other fresh fruit). When no title has it, nobody sells it now: we say so, and name
 * no best price, because another fruit or another tablet is no answer. Any other name that no title has is taken for a translation or slang
 * ("piesangs"), so a new name for one thing out of many belongs here too. After the colon: other kinds that shops file it under.
 */
export const OWN: ReadonlyMap<string, readonly string[]> = new Map(`
persimmon; sharon fruit; dragon fruit; guava; quince; fresh dates: dried-fruit; dates fresh: dried-fruit; starfruit; prickly pear; gooseberries: fruit-other
okra: fruit-other; brussels sprouts: cabbage; sprouts: cabbage veg-mix-fresh; bean sprouts: veg-mix-fresh veg-tinned; alfalfa; celeriac; broccolini; artichoke fresh; shallots: onions; chives fresh: herbs-fresh; turmeric root; palm hearts; water chestnuts; sugar snap peas: peas-fresh; sugar snaps: peas-fresh; snow peas: peas-fresh; patty pans: baby-marrow veg-mix-fresh; tarragon: herbs-fresh; marjoram; asafoetida; cassia
creme fraiche: cream-fresh; panna cotta: dessert-mix; rice pudding; roquefort; emmenthal; colby; tilsiter: cheese-processed; duck eggs; egg replacer
tongue; tongs; braai tongs; braaitang; veal; tomahawk; kudu; springbok; crayfish; lobster; octopus; angelfish; yellowtail; kabeljou; kob; dorado; cod; sole; horse mackerel; cabanossi; bratwurst; kasseler; eisbein; beef jerky; jerky; macon: bacon
focaccia: flatbread; challah; kitka: bread; brioche: rolls bread; panettone: festive-bakes; chapati: flatbread; lavash; strudel; chelsea buns: rolls; cinnamon rolls; cinnamon buns; pain au chocolat; gingerbread house: baking-mix; petit fours; cream horns; vol au vents; cornish pasties; banana bread
buckwheat: flour vegetarian-dry; freekeh; tapioca: flour; soba; soba noodles; konjac noodles; shirataki; glass noodles; tortellini; cappelletti; moringa: supplements-other; wheat germ; chana flour; psyllium: vegetarian-dry
vegemite; taramasalata; baba ganoush; moussaka; lard; beef tallow; shortening; agave nectar; honeycomb; date syrup; corn syrup; monk fruit; plantain chips; kale chips; pita chips: crackers; cassava chips; beetroot crisps; pork crackling; pork rinds; halva; sherbet; humbugs; wasabi peas; chevda; bhuja; florentines; amaretti; speculoos; tigernuts; corn nuts; fruit leather; citric acid
ovaltine; lucozade: energy-drink; root beer; oolong tea: tea-black; mocktail: soft-drink juice-concentrate; chilli con carne: cook-in-sauce; liquid smoke; aioli: mayonnaise chilli-sauce dips; bearnaise sauce; plum sauce; curry ketchup; thousand island; onion marmalade: jam pickles; cooking twine; piping gel; rum essence; cake glitter; cocoa butter cooking; sushi kit; tempura flour
echinacea; chromium; iodine tablets; melatonin; glucosamine; chondroitin; propolis; coq10; l-carnitine; ginkgo; caffeine tablets; krill oil; borage; nicotine gum; nicotine patches; nicotine; resveratrol; cbd oil; cannabis oil; bee pollen; saw palmetto; horny goat weed; magnesium citrate; iron tonic
omeprazole; naproxen; cetirizine; mebendazole; hydrocortisone; insulin; clove oil; isopropyl alcohol; zyrtec; losec; nexiam; altacid; maalox; advil: flu-remedy; voltaren tablets; cataflam; stopayne; bisolvon; medlemon; bonjela; daktarin oral gel; redoxon; sambucol; supradyn; wart remover: skin-medicine
glucometer; nebuliser; oximeter; humidifier; hiv test; ovulation test; drug test; urine test; blood pressure monitor; tens machine; arm sling: plasters; compression socks; compression stockings; heating pad; hot water bottle; contraceptive; vibrator; vibrating ring
ammonia: solvents; lamp paraffin: solvents; turpentine; turps; mineral turpentine; thinners; meths; benzine; kerosene; lamp oil; paint remover; linseed oil raw; dust mask; moth balls; mothballs; snail bait; plunger; damp trap; mosquito racket; mosquito net; insect zapper; clothes airer; coat hangers; laundry hamper; garment bag; colour catcher; shoelaces; shoe laces
balloons; sparklers; party hats; confetti; streamers; bunting; cake board; cake box; doilies; ice cube bags; vacuum bags; vacuum sealer bags; anthracite; wood pellets; smoking chips; stove lighter; butane; butane gas; lighter fluid; mason jar; consol jar; bread bin; vacuum flask; travel mug; spice jar; juice jug; fluorescent tube; halogen bulb; rechargeable bulb
dog leash; dog muzzle; dog jersey; dog jacket; dog coat; dog raincoat; cat scratcher; scratching post; aquarium; fish tank; horse feed; hay; lucerne; teff; wood shavings; tortoise food; turtle food; hamster mix; fish food; goldfish food; fish flakes; koi pellets; koi food; salt lick; layer mash; layer pellets; chick starter; pigeon food; dog toothpaste; dog toothbrush; udder cream; pet nail clipper; cat grass
loofah: sponges-scourers; gua sha; konjac sponge; toe separators; scrubbing gloves; travel bottles; compact mirror; soap dish; hair beads; period cup; period underwear; nipple shield; breast shells; receiver blanket; towelling nappies; shaving brush; denture brush: dental-care; tongue scraper; retainer cleaner; shower steamers; tanning oil; lash glue; eyelash glue; false lashes; false eyelashes; face paint`
  .trim().split(/[;\n]/).map((l) => { const [name = "", kinds = ""] = l.split(":"); return [key(name), kinds.trim().split(" ").filter(Boolean)]; }));

/** Words that name many kinds but mean only the everyday ones: "cheese" is a block, not cottage cheese; "chips" are crisps. */
export const NARROW = new Map(Object.entries({
  cheese: "cheese-cheddar cheese-gouda cheese-mozzarella cheese-other", kaas: "cheese-cheddar cheese-gouda cheese-mozzarella cheese-other", ushizi: "cheese-cheddar cheese-gouda cheese-mozzarella cheese-other", cheezi: "cheese-cheddar cheese-gouda cheese-mozzarella cheese-other",
  butter: "butter", botter: "butter", chips: "chips", skyfies: "chips", cream: "cream-fresh cream-uht", room: "cream-fresh cream-uht", chocolate: "chocolate-slab chocolate-bar", chocolates: "chocolate-slab chocolate-bar", sjokolade: "chocolate-slab chocolate-bar", tjoklits: "chocolate-slab chocolate-bar",
  oranges: "oranges", beans: "beans-dried beans-tinned baked-beans",
}).map(([k, v]) => [fold(k), v.split(" ")]));

/**
 * Names of one product that also stand for a kind. If nobody has it we say so and show the kind; we never pretend that
 * another brand of maas is Inkomazi.
 */
export const PROPER = new Set(`ricoffy frisco nescafe jacobs koffiehuis weetbix pronutro doritos niknaks nutella marmite bovril milo nesquik horlicks oros panado grandpa disprin compral jik handy vim omo skip surf ariel maq sunlight
  domestos harpic vicks strepsils gaviscon eno rennie pepsi sprite fanta stoney twizza creamsoda appletiser powerade energade redbull monster cremora ellis aromat rama flora stork lurpak spekko tastic iwisa ace knorrox oxo bisto simba lays pringles
  ghostpops fritos flings provita salticrax oreo marie tennis romany smarties astros kitkat lunchbar barone tex crunchie toblerone lindt lindor ferrero zambuk vaseline dettol savlon kiwi doom baygon mortein raid pampers huggies nan lactogen cerelac
  friskies felix eukanuba alpo iams dogmor bravecto nexgard simparica milbemax buttro windowlene windex febreze kleenex brillo cif polident infasoy melegi degoran flugone koleston chapstick preen sanpic bref drano tanganda peartiser
  nestum purity pedigree whiskas ultramel nespresso milton bepanthen listerine colgate aquafresh stasoft yogisip inkomazi blitz toppers imana nivea nando nandos liquifruit ceres husky bobtail s26 krispies matches chappies stimorol halls
  klim nespray melrose canderel maltabella morvite indomie maggi tropika lifebuoy protex sudocrem allergex deepheat vanish glade spam canin topside fissan peri`.split(/\s+/).map(fold));
