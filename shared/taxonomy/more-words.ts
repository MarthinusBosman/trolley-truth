/**
 * More names for the search box only. The title reader never sees them, so adding a word here can't change what a product is.
 * One line per kind: slug: name, name, ...
 * MORE: slang, spelling and Afrikaans. OTHER: isiZulu, isiXhosa, Sesotho and Setswana, each word with a source in more-words.sources.md.
 * UNSURE: words in those languages that no dictionary or leaflet we could read confirms; they work, but a speaker should look at them.
 */
const MORE = `
skin-medicine: paw paw ointment, pawpaw ointment
milk-plant: plantmelk
milk-flavoured: gegeurde melk
creamer: koffieverromer
cheese-goat: bokkaas
cheese-processed: geprosesseerde kaas
blackberries: swartbessies
litchis: lietsjies
pomegranate: granate, granaat
ginger: gemmerwortel
beef-stew: beesstowevleis, stowevleis
beef-steak: kruisskyf, lendeskyf
beef-roast: beesbraadstuk
lamb-stew: skaapstowevleis, lamstowevleis
pork-roast: varkbraadstuk
seafood: seekos
fish-frozen: bevrore stokvis
fish-smoked: gerookte vis
frozen-fruit: bevrore vrugte
frozen-corn: bevrore mielies
frozen-green-beans: bevrore groenbone
ice-cream-novelty: yslollies, yslollie
sushi: soesji
cake-ready: bruintjies, sjokoladebruintjies
baking-mix: bakmengsel
grains: koeskoes
beans-tinned: kekerertjies, blikkieskekerertjies
lentils: spliterte
tomatoes-tinned: blikkiestamaties
peas-tinned: blikkiesertjies
soup-powder: pakkiesop
stock: aftrekselblokkies
gravy: vleissous
cooking-spray: kookspuit
chocolate-slab: sjokoladeblokke, melksjokolade
sparkling-juice: vonkelsap
water: vonkelwater
water-flavoured: gegeurde water, vitamienwater
juice-concentrate: aanmaakkoeldrank, kwas
drink-powder: drankpoeier
crackers: soutkoekies
corn-snacks: mielieskyfies
popcorn: springmieliepitte
toffee: toffies, noga
lollipops: suigstokkies
curry-paste: kerriepasta
baby-formula: babaformule
baby-gear: bababottels
nappy-cream: doekuitslagroom, boudjieroom
tissues: snesies
conditioner: haaropknapper, opknapper
mouthwash: mondspoelmiddel
body-wash: lyfwas
bath-additives: badskuim
sunscreen: sonskerm
shaving-cream: skeerskuim
cotton-wool: wattestokkies
relaxer: haarverslapper
face-wash: gesigwas
makeup-face: onderlaag, verbloemer
makeup-eyes: oogomlyner
nasal-chest: neussproei
plasters: verbande
cat-litter: katsand
dog-treats: hondehappies
dog-food-wet: nat hondekos
cat-food-wet: nat katkos
mops-brooms: moppe
mosquito-repellent: muskietweerder
firelighters: vuuraanstekers
plates-disposable: weggooiborde
cups-disposable: weggooibekers
scented-candles: geurkerse
disinfectant: ontsmettingsmiddel
non-alcoholic: alkoholvrye bier, alkoholvrye wyn
cake-ready: cupcakes, cupcake
fruit-tinned: tinned fruit salad
insect-spray: ant poison, ant killer, ant spray
pest-traps: ant poison, ant killer, ant bait
chocolate-box: boxed chocolates, boxed chocolate, chocolate box
spice-single: ginger powder, cinnamon powder, turmeric powder, cumin powder, coriander powder, paprika powder
soup-tinned: tinned soup
dog-food-wet: tinned dog food
cat-food-wet: tinned cat food
milk-fresh: milks
milk-uht: milks, box milk, boks melk, langlewe melk, langlewemelk
milk-powder: melkpoeier, poeiermelk
maas: sour milk, suurmelk
bread: loaves, white loaf, brown loaf, half loaf
rolls: broodrolle, hot dog buns, hotdog buns, wors rolle, worsrolle, worsrolletjies
eggs: egss, hoendereiers
margarine: brick margarine, tub margarine
cheese-gouda: soetmelkkaas
salt: fynsout, growwe sout
maize-meal: mealiemeal, mielie-meel, pap meal, mielies meel, maize flour
flour: bruismeel, bruis meel, broodmeel, witbroodmeel, meelblom, koekblom
samp: stampmielies, stamp
beans-dried: butter beans, kidney beans, chickpeas, sugar beans, suikerbone, droe bone, droebone, beans, bone, boontjies
beans-tinned: butter beans, kidney beans, chickpeas, sugar beans, botterbone, koo beans, beans, bone, boontjies, tinned beans, blikkies bone
baked-beans: beans in tomato sauce, gebakte bone, beans, boontjies
green-beans: groenbone, groen bone, groenboontjies
chicken-whole: heel hoender, full chicken
chicken-portions: hoenderstukke, hoenderporsies, chicken braai pack
chicken-breast: chicken fillets, chicken fillet, hoenderborsies
chicken-thigh: hoenderdye, hoenderdytjies
chicken-drumstick: hoenderboudjies
chicken-wings: hoendervlerke
beef-mince: beesmaalvleis, ground beef, maalvleis
beef-steak: meat, vleis, beesvleis, braaivleis, braai meat, biefstuk
beef-stew: meat, vleis, beesvleis, bredievleis, stewing meat, stew meat, goulash
beef-roast: meat, vleis, beesvleis
beef-other: meat, vleis, beesvleis
lamb-chops: meat, vleis, lamstjops, skaaptjops, lamskotelette, braai chops, skaapvleis, lamsvleis, braaivleis, braai meat
lamb-roast: skaapvleis, lamsvleis, skaapboud, lamsboud
lamb-stew: skaapvleis, lamsvleis, skaapnek, stewing meat, bredievleis
pork-chops: meat, vleis, varktjops, varkvleis, braai chops, braaivleis, braai meat
pork-roast: varkvleis, varkboud
pork-ribs: varkvleis, varkribbetjies, ribbetjies, ribs
pork-rashers: varkvleis
beef-offal: tripe, sheep head, trotters, varkpootjies
chicken-offal: chicken hearts
bacon: spekvleis
boerewors: boerie wors, braai wors
frozen-potato: onion rings, frozen onion rings, sweet potato chips, sweet potato fries
frozen-peas: peas
peas-tinned: peas
fish-frozen: salmon, salmon portions, trout, mackerel, basa, cod, dorado, kob, kingklip, snoek, sole
fish-fresh: salmon, trout, mackerel, basa, cod, dorado, kob, kingklip, sole
fish-crumbed: fish sticks, visvingers
pilchards: tin fish, tinfish, tinned fish, canned fish, blikkiesvis, blikvis
fish-tinned: salmon, mackerel, oysters, tin fish, tinfish, tinned fish, canned fish
tuna-tinned: tinned tuna, tuna fish, tin tuna
potatoes: spuds, ertappels
onions: uiewe
spinach: marog
apples: appeltjies
sweetcorn-fresh: mielies, groenmielies
oil: kombuisolie
tea-black: ceylon tee
tea-rooibos: bush tea
coffee-instant: coffee powder
water: bottle water
soap-bath: seep, bath bar, badseep, toilet soap, washing bar
laundry-bar: green bar soap, green bar, greenbar, groen seep, groenseep, blou seep, blue soap, washing soap, laundry soap, wasseep, bar soap laundry
washing-powder: soap powder, washing soap powder, seeppoeier, wasgoedpoeier
dishwashing-liquid: dish soap, dishwashing soap, dish washing soap, washing up liquid, dishwasher liquid, skottelgoedwasmiddel, sunlight liquid
toilet-paper: loo roll, loo rolls, loo paper, bog roll, bog rolls, wc papier, wc paper, toiletrolle, toilet rol, tp
refuse-bags: rubbish bags, rubbish bag, dirt bags, dirt bag, garbage bag, trash bags, dustbin bags, vullissakke, vullis sakke, swart sakke, asblik sakke, bin bag
nappies: babadoeke, baba doeke, nappy, kimbies, newborn nappies, weggooidoeke
baby-wipes: baba doekies, wet wipe
baby-cereal: babapap, baby pap
baby-food: babakos, baby jars
matches: vuurhoutjies, match sticks, matchsticks, lighter, lighters, aansteker
candles: white candles
juice: lemoensap, vrugtesap
cola: coldrink, colddrink, cold drink, cooldrinks, cool drinks, gaskoeldrank, minerals
soft-drink: coldrink, colddrink, cold drink, cooldrinks, cool drinks, gaskoeldrank, minerals
peanut-butter: peanut spread, pindakaas
jelly-sweets: gummies, suurwurms
hard-sweets: boiled sweets, suigoed
lollipops: stokkielekker, stokkielekkers
chocolate-slab: slab
ice-cream: icecream, eiskrim
pasta: noedels, pastas
noodles-instant: 2min noodles, 2 min noodles, noodles packet, instant noodle, twee minuut noedels
soya-mince: soya, sojamaalvleis, soja maalvleis, toppers
frozen-veg-mixed: bevrore groente, frozen veg, mixed veg, gemengde groente
frozen-veg-single: bevrore groente, frozen veg
ice: ysblokkies, ys, ice blocks, bag of ice
wraps: roti, rotis
baking-powder: bakpoeier, koeksoda, suurdeeg, gis
baking-mix: cake premix, koekmengsel, pancake, flapjack
custard-powder: cornflour, maizena, mielieblom, vlapoeier
sweetener: versoeter, soetmiddel
bird-food: voelsaad, voelkos, fowl food, chicken feed
dog-food-dry: hondepille, dog pellets, dog cubes
hand-cream: handroom, handeroom
face-cream: gesigroom
body-lotion: lyfroom
washing-liquid: washing gel, washing pods, washing capsules, wasvloeistof
bleach: bleikmiddel, ijik, chlorine bleach
non-alcoholic: beer, bier, wine, wyn, alcohol free beer, alcohol free wine
fish-smoked: salmon, trout, snoek, mackerel
chips: salt and vinegar, cheese and onion, cream and onion, sour cream and onion
baking-extras: coconut, peel, mixed peel
vegetarian-dry: chia, flax, sesame seeds, poppy seeds, sunflower seeds, hemp seeds, moringa
plates-disposable: plates, bowls, paper bowls
cutlery-disposable: plastic forks, plastic knives, plastic spoons, cutlery
straws-skewers: straws, skewers, toothpicks, sosatie sticks, kebab sticks
health-devices: blood pressure monitor, blood pressure machine, glucose meter, knee guard
eye-ear: ear plugs, reading glasses
hand-sanitiser: masks, face masks
antiseptic: peroxide, hydrogen peroxide
bath-additives: epsom salts, epsom salt, bath bombs
tick-flea: flea collar, tick collar
hair-styling: mousse, hair mousse
nail-care: nail glue, acetone, nail varnish
curry-powder: curry, kerrie
cold-meat: soutvleis, salt beef
burgers: kaasburgers, frikkadelle
sponges-scourers: pot scourers, potskuurders, staalwol
mops-brooms: besem
insect-spray: cockroach killer, insekdoder, fly spray, cockroach spray, muskietspray
cough-syrup: hoesstroop, hoesmedisyne
pain-tablets: hoofpynpille, headache pills, pynpille, pain killers
charcoal: braai coal, coal, kole, braaihout, hout, firewood, fire wood, wood, braai wood, brikette, briquets, briquette
pizza-base: puff pastry, skilferdeeg, blaardeeg, pastry sheets
fruit-tinned: tinned fruit, canned fruit, blikkiesvrugte, tinned peaches, canned peaches, ingelegde perskes
frozen-chips: potato wedges, frozen fries, slaptjips, slap tjips, slaptjips bevrore
pies: pasteie, chicken pies, sausage rolls, spring rolls
eggs-other: egg white
dessert-mix: jelly, jelly powder
grains: pearl couscous, kuskus
tarts-puddings: melktert, milktart
pads: sanitary pad, sanitere doekies
incontinence: adult nappies, adult diapers, volwasse doeke
chicken-crumbed: crumbed chicken, chicken burgers, hoender nuggets
chocolate-box: smarties box, easter egg, paaseiers
chilli-sauce: nandos, peri-peri, chilli sauce, blitsous
beef-stew: chuck, bolo
beef-steak: chuck
chicken-whole: peri peri chicken, peri-peri chicken
chicken-cooked: peri peri chicken, peri-peri chicken
chicken-portions: peri peri chicken, peri-peri chicken
chicken-wings: peri peri wings, peri-peri wings
baby-cereal: baby rice, baby rice cereal, rice cereal baby, baby cereal rice
beef-offal: tongue
solvents: lamp paraffin
kitchen-storage: tongs, braai tongs, braaitang
seasoning: chilli bite mix, chilli bites mix, bhajia mix, bhaji mix, dhaltjie mix
spice-braai: chilli bite mix, chilli bites mix, bhajia mix, bhaji mix, dhaltjie mix
floor-cleaner: tile cleaner
chicken-whole: whole frozen chicken, frozen whole chicken
soft-drink: sparletta pine nut, pine nut cooldrink, pine nut cool drink
cloths: vadoek, vadoeke, vaatdoek, dish towel, tea towel
`;
const OTHER = `
milk-fresh: ubisi, lebese, mashi
milk-uht: ubisi, lebese, mashi
milk-powder: ubisi oluyimpuphu, lebese la phofo
maas: amasi, mafi, madila
cream-fresh: ukhilimu, ucwambu, ikhrim, lebejana
cream-uht: ukhilimu, ucwambu, ikhrim, lebejana
yoghurt: iyogathi, yokate
bread: isinkwa, isonka, bohobe, borotho
eggs: amaqanda, iqanda, mahe, lehe, mae
butter: ibhotela, ibhotolo, botoro, sereledi
margarine: imajarini
cheese-cheddar: ushizi, itshizi, kase, tshisi
cheese-gouda: ushizi, itshizi, kase, tshisi
sugar: ushukela, iswekile, tswekere, sukiri
salt: usawoti, itswayi, ityuwa, letswai
rice: ilayisi, irayisi, raese, reisi
maize-meal: uphuthu, umphokoqo, impuphu, umgubo wombona, phofo, phofo ya poone, bupi, phaletshe
sorghum: amabele, mabele, amazimba
flour: ufulawa, umgubo, iflawa, folouru
samp: isitambu, umngqusho, setampo
porridge: umdokwe, iphalishi, isidudu
oats: ihabile, habore, outsu, outse
cereal: isiriyeli
beans-dried: ubhontshisi, iimbotyi, dinawa
beans-tinned: ubhontshisi, iimbotyi, dinawa
baked-beans: ubhontshisi, iimbotyi, dinawa
frozen-peas: uphizi, ierityisi, iierityisi, dierekisi, erekisi
peas-tinned: uphizi, ierityisi, iierityisi, dierekisi, erekisi
nuts: amantongomane, amakinati, indongomane, iinqoba, matokomane
peanut-butter: ibhotela lamantongomane, ibhotela lamakinati, ipinabhatha, ibhotolo yamandongomane
chicken-whole: inkukhu, inkuku, kgoho, khoho, kgogo
chicken-portions: inkukhu, inkuku, kgoho, khoho, kgogo
chicken-breast: inkukhu, inkuku, kgoho, khoho, kgogo
chicken-thigh: inkukhu, inkuku, kgoho, khoho, kgogo
chicken-drumstick: inkukhu, inkuku, kgoho, khoho, kgogo
chicken-wings: inkukhu, inkuku, kgoho, khoho, kgogo
beef-steak: inyama, nama, inyama yenkomo, nama ya kgomo
beef-stew: inyama, nama, inyama yenkomo, nama ya kgomo
beef-roast: inyama, nama
beef-other: inyama, nama
lamb-chops: inyama, nama, inyama yegusha, nama ya nku
pork-chops: inyama, nama, inyama yengulube, inyama yehagu, nama ya kolobe
lamb-stew: inyama yegusha, nama ya nku
pork-roast: inyama yengulube, inyama yehagu, nama ya kolobe
beef-offal: amathumbu
sausages: isoseyi, soseje
boerewors: boroso
polony: palone
ham: ihem
turkey: ikalikuni, ikarukwini, ikalkuni, kalakune
fish-frozen: inhlanzi, ufishi, intlanzi, tlhapi, hlapi
fish-fresh: inhlanzi, ufishi, intlanzi, tlhapi, hlapi
pilchards: inhlanzi, ufishi, intlanzi, tlhapi, hlapi
potatoes: amazambane, izambane, iitapile, itapile, tapole, ditapole, litapole
sweet-potatoes: ubhatata, patata, dipatata
tomatoes: utamatisi, iitumato, itumato, tamati, ditamati
onions: u-anyanisi, anyanisi, itswele, anyanese, eie
cabbage: iklabishi, ikhabishi, ikhaphetshu, khabetjhe, khabetshe, khabeche
carrots: izaqathe, ukherothi, umnqathe, iminqathe, dihwete, sehwete, digwete, segwete
spinach: isipinashi, imifino, isipinatshi, ispinatshi, sepinitjhi, sepinatshe, morogo
pumpkin: ithanga, mokopu, lephutshe
butternut: solotsi
beetroot-fresh: ubhitrudi, ibhitruthi, dibete, bete
lettuce: uletisi, ilethasi, letise
cucumber: ikhukhamba, komokomore
cauliflower: ukholifulawa, ikholiflawa, kholifolawa
broccoli: ubrokholi, ibrokholi
mushrooms: ikhowa, letswalo, mabowa
garlic: konofole
ginger: ujinja
chillies: tjhilise
celery: seleri
sweetcorn-fresh: ummbila, umbila, umbona, poone, mmidi
bananas: ubhanana, obhanana, ibhanana, iibhanana, dibanana, panana
apples: amahhabhula, ama-apula, i-apula, iapile, ama-apile, diapole
oranges: amawolintshi, i-orenji, iiorenji, dilamunu, lamunu, dinamune, namune
naartjies: dinarike, narike, narikisi
lemons: ulamula, ilamuni, ilemoni, sirilamunu
grapes: igilebhisi, amagilebhisi, idiliya, iidiliya, morara
pears: ipere, amapere, dipere
peaches: impentshisi, amapentshisi, ipesika, iipesika, diperekisi, perekisi
apricots: amabhilikosi, iapelkosi, iaprikosi, apolekose
plums: diporeima, poreima
mangoes: mengo, dimengo
pineapple: uphayinaphu, ipayina, peneapole
fruit-other: ugwava, igwava, kwaba
pawpaw: ipopo, phopho
watermelon: ikhabe, ivatala, lehapu, legapu, magapu
melon: umxoxozi, sepansepeke
avocado: ukwatapheya, iavokhado, avokhado
strawberries: amaqunube, iqunube, monokotshwai
granadilla: amagranadela
oil: amafutha okupheka, uwoyela, ioli, ioyile, i-oyile yokupheka, oli
vinegar: uviniga, iviniga, asene, binika
jam: ujamu, ijam, jeme
honey: uju, ubusi, mahe a dinotshi
soup-powder: isobho, isuphu, sopo
soup-tinned: isobho, isuphu, sopo
curry-powder: ukhali, ikheri
pepper: uphepha, ipepile, ipelepele, pepere
cocoa: ukhokho, khoukhou
tea-black: itiye, iti
tea-rooibos: itiye, iti
coffee-instant: ikhofi, ikofu, kofi
water: amanzi, metsi
ice: iqhwa, umkhenkce, leqhwa
juice: ujusi, ijusi, incindi, lero la tholwana, lero la lamunu
cola: isiphuzo, isiselo, senomaphodi, dinomaphodi
soft-drink: isiphuzo, isiselo, senomaphodi, dinomaphodi
ice-cream: u-ayisikhilimu, iayisikhrim, aesekerimi
jelly-sweets: amaswidi, ilekese, dipompong, dimonamone
hard-sweets: amaswidi, ilekese, dipompong, dimonamone
toffee: amaswidi, ilekese, dipompong, dimonamone
lollipops: amaswidi
chocolate-slab: ushokoledi, itshokholethi, tjhokolete
chocolate-bar: ushokoledi, itshokholethi, tjhokolete
biscuits: iibhisikithi, ibhisikithi, dibiskete, basekeite, bisikiti
cake-ready: ikhekhe, ikeyiki, kuku
popcorn: ipopkhoni
chips: iitshipsi
dessert-mix: ijeli
pies: ipayi
salad-prepared: isaladi
soap-bath: insipho, isepha, sesepa
washing-powder: insipho eyimpuphu, sesepa sa phofo, sesepa sa phofo sa ho hlatswa
toothpaste: umuthi wokuxubha, sesepa sa meno
toothbrush: isixubho, borashe ba meno
toilet-paper: pampiri ya ntlwana
nappies: maleire, leleire
pads: diphete
perfume: isiqholo, amakha
shaving: impuco, lehare
matches: dithutswana, thutswana
candles: ikhandlela, amakhandlela, dikerese, kerese
batteries: dibeteri, beteri
charcoal: amalahle, mashala, magala, malatlha, iinkuni, patsi
pain-tablets: ipilisi, dipilisi, pilisi
cough-syrup: moriana wa ho kgohlela
`;
const UNSURE = `
milk-fresh: lebisi
milk-uht: lebisi
maas: inkomazi
bread: uburotho
margarine: majarini
cheese-cheddar: chisi
cheese-gouda: chisi
rice: iriyisi, raisi
maize-meal: upuphu
flour: uflawa
chicken-offal: amathumbu enkukhu
bacon: ispek
boerewors: iwosi
potatoes: matapola
sweet-potatoes: imbambayila
tea-black: tiye
tea-rooibos: tiye
nappies: inaphukeni
matches: umentshisi, metjhese
body-lotion: amafutha omzimba, amafutha
dog-food-dry: ukudla kwenja
pads: amaphedi
pain-tablets: amaphilisi ekhanda
washing-powder: insipho yokuwasha, isepha yokuvasa, sesepa sa ho hlatswa
laundry-bar: insipho yokuwasha, isepha yokuvasa, sesepa sa ho hlatswa
dishwashing-liquid: insipho yezitsha, isepha yezitya, sesepa sa dijana
soap-bath: insipho yokugeza, isepha yokuhlamba, sesepa sa ho hlapa
baby-formula: ubisi lwengane, ubisi lwezingane, ubisi losana, lebese la bana, lebese la lesea
dog-food-dry: ukudla kwezinja, ukutya kwenja, dijo tsa ntja
flour: phofo ya bohobe, phofo ya koro
oil: oli ya ho pheha
tea-rooibos: itiye lerooibos, iti yerooibos, tee ya rooibos
chicken-offal: maotwana a kgoho, amanqina enkukhu
chicken-portions: nama ya kgoho, nama ya kgogo, inyama yenkuku
chicken-whole: nama ya kgoho, nama ya kgogo, inyama yenkuku
chicken-breast: nama ya kgoho, nama ya kgogo, inyama yenkuku
chicken-drumstick: nama ya kgoho, nama ya kgogo, inyama yenkuku
`;
/** Names that lead a shopper wrong: the kind has them for titles, a search is better off with the plain words. */
const LESS = `
muffins: cupcakes, cupcake
bagels: koeksisters, vetkoek, koeksister
doughnuts: vetkoek, koeksisters, koeksister
tarts-puddings: koeksisters, koeksister
cake-ready: koeksisters, koeksister
jelly-sweets: jelly, jellies
juice-concentrate: hall's, halls
custard-ready: custards
body-lotion: nivea
bathroom-cleaner: tile cleaner
soft-drink: pine nut
dog-treats: pedigree
dog-food-dry: pedigree, husky
all-purpose-cleaner: domestos
talc: athlete's foot, athletes foot cream
`;
const read = (...lists: string[]) => {
  const all = new Map<string, string[]>();
  for (const l of lists.join("").trim().split("\n")) {
    const i = l.indexOf(":"), slug = l.slice(0, i), words = l.slice(i + 1).split(",").map((x) => x.trim()).filter(Boolean);
    if (slug && words.length) all.set(slug, [...new Set([...(all.get(slug) ?? []), ...words])]);
  }
  return all;
};
export const MORE_WORDS = read(MORE, OTHER, UNSURE), LESS_WORDS = read(LESS);
/** For the test that keeps more-words.sources.md complete. */
export const SOURCED = read(OTHER), UNCONFIRMED = read(UNSURE);
