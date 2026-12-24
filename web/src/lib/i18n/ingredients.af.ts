/**
 * The ingredients of the meals in Afrikaans, by their key in shared/meals/ingredients.ts. The recipes themselves have both languages in shared/meals/recipes/.
 * key: name [one/many of a piece] {name of a single one, when the piece has no word of its own}. What stands in brackets at the end, "(blik)",
 * is left out behind a number: "2 blikke tuna". `bun run check` fails when one is missing.
 */
import type { OwnName } from '@tt/shared/meals/text';

const LINES = `
onion: uie [ui/uie]
potato: aartappels [aartappel/aartappels]
sweet-potato: patats [patat/patats]
tomato: tamaties [tamatie/tamaties]
carrot: wortels [wortel/wortels]
cabbage: kool [kool/kole]
spinach: spinasie [bossie/bossies]
green-pepper: groen soetrissie [groen soetrissie/groen soetrissies]
garlic: knoffel, vars of fyn [huisie/huisies]
ginger: gemmer, vars of fyn
chilli: vars brandrissies [brandrissie/brandrissies]
butternut: botterskorsie [botterskorsie/botterskorsies]
pumpkin: pampoenstukke
mushroom: sampioene
green-beans: groenbone
spring-onion: sprietuie [sprietui/sprietuie]
coriander: vars koljander (dhania)
parsley: vars pietersielie
lemon: suurlemoene [suurlemoen/suurlemoene]
banana: piesangs [piesang/piesangs]
apple: appels [appel/appels]
avocado: avokado’s [avokado/avokado’s]
cucumber: komkommer [komkommer/komkommers]
lettuce: blaarslaai
beetroot: beet [beet/beet]
mealies: vars mielies [mielie/mielies]
cauliflower: blomkool [kop/koppe]
mixed-veg: bevrore gemengde groente
peas: bevrore ertjies
chips: bevrore slaptjips
corn-frozen: bevrore suikermielies
eggs: eiers [eier/eiers]
milk: melk
maas: maas (amasi)
cream: vars room
yoghurt: gewone jogurt
cheddar: cheddarkaas
feta: fetakaas
mozzarella: mozzarella
cottage-cheese: maaskaas
margarine: margarien
chicken-pieces: hoenderstukke met been
chicken-fillet: hoenderfilette (borsies of ontbeende dye)
chicken-livers: hoenderlewers
mince: beesmaalvleis
stew-beef: beesstowevleis met been
stew-lamb: lams- of skaapstowevleis
pork-chops: varktjops
boerewors: boerewors
bangers: vark- of beesworsies
viennas: Weense worsies [Weense worsie/Weense worsies]
polony: polonie
bacon: spek
ham: gesnyde ham
pilchards: pilchards in tamatiesous (blik) [blik/blikke]
tuna: tuna (blik) [blik/blikke]
hake: bevrore stokvis
maize-meal: mieliemeel
samp: stampmielies
rice: wit rys
spaghetti: spaghetti
macaroni: macaroni of ander kort pasta
noodles-2min: 2-minuut-noedels [pakkie/pakkies]
bread: brood [sny/snye]
bread-unsliced: witbrood, ongesny as jy dit kan kry [brood/brode]
rolls: hamburger- of worsbroodjies [broodjie/broodjies]
wraps: tortillas [tortilla/tortillas]
roti: roti’s [roti/roti’s]
barley: pêrelgars
couscous: koeskoes
oats: hawermout
flour: koekmeel
breadcrumbs: droë broodkrummels
sugar-beans: droë suikerbone
lentils: droë bruin lensies
red-lentils: droë rooi lensies
split-peas: droë spliterte
soup-mix: droë sopmengsel (gars, ertjies, lensies)
baked-beans: boontjies in tamatiesous (blik) [blik/blikke]
butter-beans: botterbone (blik) [blik/blikke]
chickpeas: kekerertjies (blik) [blik/blikke]
kidney-beans: rooi nierbone (blik) [blik/blikke]
bean-mix: vierboonmengsel (blik) [blik/blikke]
sugar-beans-tin: suikerbone (blik) [blik/blikke]
tomato-tin: gekapte tamaties (blik) [blik/blikke]
tomato-onion: tamatie-en-uie-mengsel (blik) [blik/blikke]
tomato-paste: tamatiepasta
corn-cream: geroomde suikermielies (blik) [blik/blikke]
corn-tin: heelpit-suikermielies (blik) [blik/blikke]
soya-mince: sojamaalvleis
coconut-milk: klappermelk (blik) [blik/blikke]
raisins: rosyne
peanut-butter: grondboontjiebotter
gherkins: agurkies
oil: kookolie
sugar: suiker
vinegar: asyn
curry-powder: kerriepoeier
turmeric: borrie
cumin: fyn komyn (jeera)
paprika: paprika
cinnamon: fyn kaneel
chilli-flakes: gedroogde gebreekte brandrissie of brandrissiepoeier
mixed-herbs: gemengde droë kruie
bay-leaves: lourierblare [lourierblaar/lourierblare]
chicken-spice: hoenderspeserye
braai-spice: braaispeserye
stock-chicken: hoenderaftrekselblokkies {hoenderaftrekselblokkie}
stock-beef: beesaftrekselblokkies {beesaftrekselblokkie}
stock-veg: groenteaftrekselblokkies {groenteaftrekselblokkie}
soy-sauce: sojasous
worcester: Worcestersous
tomato-sauce: tamatiesous
chutney: vrugteblatjang
mayonnaise: mayonnaise
mustard: mosterd
sweet-chilli: soet brandrissiesous
peri-peri: peri-peri-sous
baking-powder: bakpoeier
yeast: kitsgis [sakkie/sakkies]
apricot-jam: appelkooskonfyt
honey: heuning
beetroot-jar: beetslaai in ’n fles
onion-soup: bruinuiesoppoeier
corn-flour: mielieblom (Maizena)
`;
export const ingredients: Record<string, OwnName> = Object.fromEntries(LINES.trim().split('\n').map((l) => {
	const m = /^([\w-]+): ([^[{]+?)(?: \[(.+)\/(.+)\])?(?: \{(.+)\})?$/.exec(l);
	if (!m) throw new Error(`ingredients.af.ts: bad line "${l}"`);
	return [m[1]!, { name: m[2]!, one: m[3], many: m[4], single: m[5] }];
}));
