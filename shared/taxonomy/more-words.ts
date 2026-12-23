/**
 * More names for the search box only: slang, Afrikaans, isiZulu, isiXhosa, Sesotho and Setswana. The title reader never sees them, so
 * adding a word here can't change what a product is. One line per kind: slug: name, name, ...
 */
const MORE = `
milk-fresh: ubisi, lebese, lebisi, mashi, milks
milk-uht: ubisi, lebese, lebisi, mashi, milks, box milk, boks melk, langlewe melk, langlewemelk
milk-powder: melkpoeier, poeiermelk
maas: mafi, inkomazi, amasi, madila, sour milk, suurmelk
bread: isinkwa, isonka, bohobe, borotho, uburotho, loaves, white loaf, brown loaf, half loaf
rolls: broodrolle, hot dog buns, hotdog buns, wors rolle, worsrolle, worsrolletjies
eggs: amaqanda, iqanda, mahe, lehe, mae, egss, hoendereiers
butter: ibhotela, ibhotolo, botoro
margarine: majarini, imajarini, brick margarine, tub margarine
cheese-cheddar: ushizi, chisi
cheese-gouda: ushizi, chisi, soetmelkkaas
sugar: ushukela, iswekile, tswekere, sukiri
salt: usawoti, ityuwa, letswai, fynsout, growwe sout
rice: irayisi, iriyisi, ilayisi, raese, reisi, raisi
maize-meal: impuphu, umgubo wombona, phofo, bupi, mealiemeal, mielie-meel, pap meal, upuphu, mielies meel, maize flour
flour: umgubo, uflawa, ufulawa, folouro, phofo ya bohobe, bruismeel, bruis meel, broodmeel, witbroodmeel, meelblom, koekblom
samp: umngqusho, isitambu, setampo, stampmielies, istambu, stamp
beans-dried: ubhontshisi, iimbotyi, dinawa, butter beans, kidney beans, chickpeas, sugar beans, suikerbone, droe bone, droebone, beans, bone, boontjies
beans-tinned: ubhontshisi, iimbotyi, dinawa, butter beans, kidney beans, chickpeas, sugar beans, botterbone, koo beans, beans, bone, boontjies, tinned beans, blikkies bone
baked-beans: beans in tomato sauce, gebakte bone, beans, boontjies
green-beans: groenbone, groen bone, groenboontjies
chicken-whole: inkukhu, inkuku, kgoho, khoho, kgogo, heel hoender, full chicken
chicken-portions: inkukhu, inkuku, kgoho, khoho, kgogo, hoenderstukke, hoenderporsies, chicken braai pack
chicken-breast: inkukhu, inkuku, kgoho, khoho, kgogo, chicken fillets, chicken fillet, hoenderborsies
chicken-thigh: inkukhu, inkuku, kgoho, khoho, kgogo, hoenderdye, hoenderdytjies
chicken-drumstick: inkukhu, inkuku, kgoho, khoho, kgogo, hoenderboudjies
chicken-wings: inkukhu, inkuku, kgoho, khoho, kgogo, hoendervlerke
beef-mince: beesmaalvleis, ground beef, maalvleis
beef-steak: meat, vleis, inyama, nama, beesvleis, inyama yenkomo, nama ya kgomo, braaivleis, braai meat, biefstuk
beef-stew: meat, vleis, inyama, nama, beesvleis, inyama yenkomo, nama ya kgomo, bredievleis, stewing meat, stew meat, goulash
beef-roast: meat, vleis, inyama, nama, beesvleis
beef-other: meat, vleis, inyama, nama, beesvleis
lamb-chops: meat, vleis, inyama, nama, lamstjops, skaaptjops, lamskotelette, braai chops, skaapvleis, lamsvleis, braaivleis, braai meat
lamb-roast: skaapvleis, lamsvleis, skaapboud, lamsboud
lamb-stew: skaapvleis, lamsvleis, skaapnek, stewing meat, bredievleis
pork-chops: meat, vleis, inyama, nama, varktjops, varkvleis, braai chops, braaivleis, braai meat
pork-roast: varkvleis, varkboud
pork-ribs: varkvleis, varkribbetjies, ribbetjies, ribs
pork-rashers: varkvleis
beef-offal: tripe, sheep head, amathumbu, trotters, varkpootjies
chicken-offal: amathumbu enkukhu, chicken hearts, izibindi, isibindi, sebete
bacon: spekvleis, ispek
boerewors: iwosi, boerie wors, braai wors
fish-frozen: salmon, trout, mackerel, basa, cod, dorado, kob, kingklip, snoek, sole, inhlanzi, intlanzi, tlhapi, hlapi
fish-fresh: salmon, trout, mackerel, basa, cod, dorado, kob, kingklip, sole, inhlanzi, intlanzi, tlhapi, hlapi
fish-crumbed: fish sticks, visvingers
pilchards: tin fish, tinfish, tinned fish, canned fish, blikkiesvis, blikvis, inhlanzi, tlhapi, hlapi
fish-tinned: salmon, mackerel, oysters, tin fish, tinfish, tinned fish, canned fish
tuna-tinned: tinned tuna, tuna fish, tin tuna
potatoes: amazambane, izambane, iitapile, itapile, ditapole, tapole, litapole, matapola, spuds, ertappels
sweet-potatoes: ubhatata, imbambayila, patata
tomatoes: utamatisi, iitumato, itumato, tamati, ditamati
onions: anyanisi, uanyanisi, amanyanisi, itswele, eie, dieie, onyanese, uiewe
cabbage: iklabishi, ikhaphetshu, khabeche, ikhabishi
carrots: ikherothi, izaqathi, umnqathe, dihwete
spinach: morogo, imifino, isipinatshi, sepinatjhe, marog
pumpkin: ithanga, mokopu, lephutshe
bananas: ubhanana, obhanana, dibanana, panana
apples: ama-apula, amahhabhula, diapole, appeltjies
oranges: amawolintshi, dinamune
sweetcorn-fresh: umbila, ummbila, poone, mielies, groenmielies
oil: amafutha okupheka, ioli, ioyile, oli, oile, kombuisolie
tea-black: itiye, iti, tiye, ceylon tee
tea-rooibos: itiye, iti, tiye, bush tea
coffee-instant: ikhofi, ikofu, kofi, kofe, coffee powder
water: amanzi, metsi, bottle water
soap-bath: insipho, isepha, sesepa, seep, bath bar, badseep, toilet soap, washing bar
laundry-bar: green bar soap, green bar, greenbar, groen seep, groenseep, blou seep, blue soap, washing soap, laundry soap, wasseep, bar soap laundry
washing-powder: insipho yokuwasha, sesepa sa ho hlatswa, soap powder, washing soap powder, seeppoeier, wasgoedpoeier
dishwashing-liquid: dish soap, dishwashing soap, dish washing soap, washing up liquid, dishwasher liquid, skottelgoedwasmiddel, sunlight liquid
toilet-paper: loo roll, loo rolls, loo paper, bog roll, bog rolls, wc papier, wc paper, toiletrolle, toilet rol, tp
refuse-bags: rubbish bags, rubbish bag, dirt bags, dirt bag, garbage bag, trash bags, dustbin bags, vullissakke, vullis sakke, swart sakke, asblik sakke, bin bag
nappies: babadoeke, baba doeke, inaphukeni, nappy, kimbies, newborn nappies, weggooidoeke
baby-wipes: baba doekies, wet wipe
baby-cereal: babapap, baby pap
baby-food: babakos, baby jars
matches: umentshisi, metjhese, vuurhoutjies, match sticks, matchsticks, lighter, lighters, aansteker
candles: amakhandlela, ikhandlela, dikerese, khandlela, white candles
juice: ujusi, ijusi, jusi, lemoensap, vrugtesap
cola: isiphuzo, coldrink, colddrink, cold drink, cooldrinks, cool drinks, gaskoeldrank, dinomaphodi, minerals
soft-drink: isiphuzo, coldrink, colddrink, cold drink, cooldrinks, cool drinks, gaskoeldrank, dinomaphodi, minerals
peanut-butter: ibhotela lamantongomane, peanut spread, pindakaas
jam: ujamu, jeme
vinegar: uviniga, binika
jelly-sweets: amaswidi, dimonamone, gummies, suurwurms
hard-sweets: amaswidi, dimonamone, boiled sweets, suigoed
toffee: amaswidi, dimonamone
lollipops: amaswidi, stokkielekker, stokkielekkers
chocolate-slab: ushokoledi, tjhokolete, slab
ice-cream: u-ayisikhilimu, icecream, eiskrim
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
dog-food-dry: ukudla kwenja, hondepille, dog pellets, dog cubes
hand-cream: handroom, handeroom
face-cream: gesigroom
body-lotion: lyfroom, amafutha omzimba, amafutha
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
mops-brooms: ibhrumu, umshanyelo, lefielo, besem
insect-spray: insekdoder, fly spray, cockroach spray, muskietspray
cough-syrup: hoesstroop, hoesmedisyne
pain-tablets: hoofpynpille, amaphilisi ekhanda, headache pills, pynpille, pain killers
charcoal: amalahle, braai coal, coal, kole, braaihout, hout, firewood, fire wood, wood, braai wood, brikette, briquets, briquette
pizza-base: puff pastry, skilferdeeg, blaardeeg, pastry sheets
fruit-tinned: tinned fruit, canned fruit, blikkiesvrugte, tinned peaches, canned peaches, ingelegde perskes
frozen-chips: potato wedges, frozen fries, slaptjips, slap tjips, slaptjips bevrore
pies: pasteie, chicken pies, sausage rolls, spring rolls
eggs-other: egg white
dessert-mix: jelly, jelly powder
grains: pearl couscous, kuskus
tarts-puddings: melktert, milktart
pads: sanitary pad, amaphedi, sanitere doekies
incontinence: adult nappies, adult diapers, volwasse doeke
chicken-crumbed: crumbed chicken, chicken burgers, hoender nuggets
chocolate-box: smarties box, easter egg, paaseiers
chilli-sauce: nandos, peri-peri, chilli sauce, blitsous
`;
/** Names that lead a shopper wrong: the kind has them for titles, a search is better off with the plain words. */
const LESS = `
bagels: koeksisters, vetkoek, koeksister
doughnuts: vetkoek, koeksisters, koeksister
tarts-puddings: koeksisters, koeksister
cake-ready: koeksisters, koeksister
jelly-sweets: jelly, jellies
juice-concentrate: hall's, halls
custard-ready: custards
body-lotion: nivea
dog-treats: pedigree
dog-food-dry: pedigree, husky
all-purpose-cleaner: domestos
`;
const read = (s: string) => new Map(s.trim().split("\n").map((l) => { const i = l.indexOf(":"); return [l.slice(0, i), l.slice(i + 1).split(",").map((x) => x.trim()).filter(Boolean)] as [string, string[]]; }).filter(([, v]) => v.length));
export const MORE_WORDS = read(MORE), LESS_WORDS = read(LESS);
