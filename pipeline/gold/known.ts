/**
 * Over 100 of the best known groceries in South Africa: are they one product in every shop that sells them? bun pipeline/gold/known.ts [--all]
 * Each line below is a name, the words its title must have, the size, and the words that make it something else. All listings that fit are found by
 * their titles only, so a listing the matcher never compared shows up too. More than one product number means: read it, for the words
 * also catch another kind now and then.
 */
import { openDb } from "../db.ts";
import { goodBarcode } from "../match/compare.ts";

const KNOWN = `Tastic rice 2kg | tastic; rice | 2kg | basmati, jasmine, brown, wild, bonnet, easy
Tastic rice 1kg | tastic; rice | 1kg | basmati, jasmine, brown, wild, bonnet, easy
Spekko rice 2kg | spekko; rice | 2kg | basmati, jasmine, brown, saman, india, umbrella
White Star maize meal 5kg | white star; maize | 5kg | instant, porridge
White Star maize meal 2.5kg | white star; maize | 2.5kg | instant, porridge
Iwisa maize meal 5kg | iwisa; maize | 5kg | instant, porridge, samp, rice
Snowflake cake flour 2.5kg | snowflake; cake; (flour|wheat) | 2.5kg | self, brown, bread, mix
Sasko cake flour 2.5kg | sasko; cake; (flour|wheat) | 2.5kg | self, brown, bread, mix
Golden Cloud cake flour 2.5kg | golden cloud; cake; (flour|wheat) | 2.5kg | self, brown, bread, mix
Huletts white sugar 2.5kg | huletts; white; sugar | 2.5kg | brown, castor, icing
Huletts white sugar 1kg | huletts; white; sugar | 1kg | brown, castor, icing, caster
Selati white sugar 2.5kg | selati; white; sugar | 2.5kg | brown, castor, icing
Koo baked beans 400g | koo; baked beans; tomato | 400g | 12 x, curry, chilli, light, reduced, no added, bbq, spicy, hot, sweet
Koo chakalaka 410g | koo; chakalaka; mild | 410g | hot, beans, corn
Koo chickpeas 400g | koo; chick ?peas | 400g | 
Koo peach slices 410g | koo; peach; slices | 410g | halves, juice
Koo sweetcorn cream style 415g | koo; corn; cream | 4(10|15|20)g | whole, kernel
All Gold tomato sauce 700ml | all gold; tomato sauce | 700ml | hot, chilli, squeeze, less, reduced, garlic
All Gold apricot jam 900g | all gold; apricot; jam | 900g | peach
Rhodes tomato paste 50g | rhodes; tomato paste | 50g | 
Lucky Star pilchards tomato 400g | lucky star; pilchards; tomato | 400g | chilli, hot, sweet
Lucky Star pilchards tomato 155g | lucky star; pilchards; tomato | 155g | chilli, hot, sweet
Lucky Star tuna in water 170g | lucky star; tuna; water; (chunk|shredded) | 170g | 
Bull Brand corned meat 300g | bull brand; corned meat | 300g | chilli, chakalaka, light
Jungle Oats 1kg | jungle; oats | 1kg | instant, bran, flavour, easy, crunch, energy, flapjack
Jungle Oats 500g | jungle; oats | 500g | instant, bran, flavour, easy, crunch, energy, flapjack, taystee
Weet-Bix 450g | weet-?bix | 450g | blitz, honey, gluten, chocolate, banana, strawberry
Weet-Bix 900g | weet-?bix | 900g | blitz, honey, gluten
Kellogg's Corn Flakes 500g | corn ?flakes | 500g | honey, crumbs, ritebrand, pnp, no name, bokomo, wool, housebrand
Kellogg's Rice Krispies 430g | rice krispies | 430g | vanilla, chocolate, strawberry
Kellogg's Coco Pops 500g | coco pops | 500g | chocos, crunch, bar
Futurelife Smart Food original 500g | future ?life; smart; original | 500g | zero, granola, crunch, bar
Ouma rusks buttermilk 500g | ouma; butter ?milk | 500g | sliced, muesli, bran, condensed, wholewheat
Bakers Tennis 200g | bakers; tennis | 200g | lemon, caramel, chocolate, choc, mini, cappuccino, mint, 5 x, multi
Bakers Romany Creams classic 200g | romany creams; (classic|original) | 200g | mint, vanilla, white, dark, tennis
Bakers Eet-Sum-Mor 200g | eet-sum-mor | 200g | choc, mini, caramel, lemon
Bakers Provita 250g | provita | 250g | multi, seed, crackerbread
Five Roses tea 100 | five roses; tea | (100 ?(s|pack|bags|tea|pk|ea)|100's|250g) | rooibos, chai, green, african, decaf, earl, strong, english
Five Roses tea 26 | five roses; tea | (26 ?(s|pack|bags|tea|pk|ea)|26's|65g) | rooibos, chai, green, african, decaf, earl, strong, english
Joko tea 100 | joko; tea | (100 ?(s|pack|bags|tea|pk|ea)|100's|250g) | african, rooibos
Freshpak rooibos 80 | freshpak; rooibos | (80 ?(s|pack|bags|tea|pk|ea)|80's|200g) | green, chai, vanilla, honey, organic, chamomile, wellness, lemon, ginger, camomile
Freshpak rooibos 160 | freshpak; rooibos | (160 ?(s|pack|bags|tea|pk|ea)|160's|400g) | green, chai, vanilla
Laager rooibos 80 | laager; rooibos | (80 ?(s|pack|bags|tea|pk|ea)|80's|200g) | green, chai, vanilla, kidz, kids, honey, strawberry
Ricoffy 750g | ricoffy | 750g | mild, decaf
Ricoffy 250g | ricoffy | 250g | mild, decaf
Nescafe Gold 200g | nescaf.; gold | 200g | decaf, mild, dark, cappuccino, blend 37, crema, intense, barista
Nescafe Classic 200g | nescaf.; classic | 200g | decaf, mild
Jacobs Kronung 200g | jacobs; kr.nung | 200g | decaf, mild, gold, intense, beans, ground
Frisco 750g | frisco | 750g | 
Milo 500g | ^(nestl. )?milo | 500g | cereal
Clover full cream fresh milk 2L | clover; full cream; milk | 2 ?l | uht, long life, lactose, 6 x, powder
Clover full cream UHT 1L | clover; full cream; (uht|long life) | 1 ?l | 6 x, x 6, lactose, 6 pack
Parmalat full cream UHT 1L | parmalat; full cream; (uht|long life|everfresh) | 1 ?l | 6 x, x 6, lactose, 6 pack, a2
Cremora 750g | cremora | (750|800)g | lite, light
Klim 500g | klim | 500g | 
Clover butter salted 500g | clover; butter; salted | 500g | unsalted, spread, peanut, buttermilk, milk
Rama original 1kg | rama | 1kg | light, olive, brick, buttery, plus
Stork Baking 500g | stork; bak(e|ing) | 500g | 
Flora original 500g | flora; (original|regular|spread) | 500g | light, olive, oil, plant butter, pro
Black Cat smooth 400g | black cat; smooth | 400g | no sugar, unsweetened, sugar free, crunchy, honey, protein
Black Cat crunchy 400g | black cat; crunchy | 400g | no sugar, unsweetened, sugar free, honey, protein
Bovril 125g | bovril | (125|250)g | chicken, cheese
Marmite 125g | marmite | 125g | cheese, reduced
Mrs Ball's original 470g | ball; chutney; original | 470g | hot, peach, lite, chilli
Crosse & Blackwell mayonnaise 750g | crosse; mayon | (750|790|740)(g|ml) | trim, light, lite, reduced, vegan, free
Nando's peri-peri medium 250g | nando; medium; peri | (250|260)(g|ml) | extra, perinaise, marinade, prego, smoky, garlic, vegan, cook, bbq, coconut
Knorrox beef cubes | knorrox; beef; (cube|stock) | . | chicken, onion, mutton, oxtail, soup
Royco brown onion soup | royco; brown onion | . | cook, sauce, 200, gravy
Robertsons Chicken Spice | robertsons; chicken spice | . | refill, peri, bbq
Aromat original 75g | aromat; original | 75g | refill, chilli, cheese
Sunfoil sunflower oil 2L | sunfoil | 2 ?l | canola, olive
Sunfoil sunflower oil 750ml | sunfoil | 750 ?ml | canola, olive, spray
Excella sunflower oil 2L | excella | 2 ?l | canola
Coca-Cola 2L | coca-?cola | 2 ?l | zero, light, no sugar, no caffeine, 6 x, x 6, 200, 2 x, vanilla, cherry
Coke zero 2L | coca-?cola; zero | 2 ?l | caffeine, 6 x, x 6, 200, vanilla, cherry
Fanta orange 2L | fanta; orange | 2 ?l | zero, x 6, 6 x
Oros orange 2L | oros; orange | 2 ?l | lite, free, mango, naartjie, low
Simba salt & vinegar 120g | simba; salt; vinegar | 120g | 
Lay's lightly salted 105g | lay.?s; salted | (105|120|110)g | 
Cadbury Dairy Milk 80g | cadbury; dairy milk; chocolate | (80|79)g | nut, mint, top deck, bubbly, fruit, oreo, almond, caramel, lunch, whole, biscuit, crunch, astros, marvellous, turkish, peppermint, rum, coconut, hazel, white, jelly, mousse, slices
Omo auto washing powder 2kg | omo; powder; auto | 2 ?kg | comfort, hand wash, professional, colour, sensitive
Omo hand washing powder 2kg | omo; powder; hand | 2 ?kg | comfort, auto,
Sunlight dishwashing liquid 750ml | sunlight; dish; (lemon|original|regular) | 750 ?ml | platinum, biocare, antibac, lavender, orange, refill
Sunlight laundry bar 500g | sunlight; laundry; bar | 500 ?g | 
Surf hand washing powder 2kg | surf; powder | 2 ?kg | auto
MAQ washing powder 2kg | maq; powder | 2 ?kg | auto
Sta-soft spring fresh 2L | sta-?soft; spring | 2 ?l | concentrate, refill
Handy Andy lavender 750ml | handy andy; lavender | 750 ?ml | floor, trigger, glass, bathroom, kitchen, spray, bleach
Domestos regular 750ml | domestos; (regular|original) | 750 ?ml | 
Jik regular 750ml | jik; (regular|original) | 750 ?ml | 
Baby Soft 2 ply white 9 | baby soft; 2 ?ply | 9 ?(s|pack|rolls|'s|pk|ea)|9.s | quilt, 1 ply, 3 ply, x 9
Twinsaver 2 ply 9 | twinsaver; 2 ?ply | 9 ?(s|pack|rolls|'s|pk|ea) | 3 ply, towel, tissues, serviette, luxury 3
Colgate Maximum Cavity Protection 100ml | colgate; maximum cavity | 100 ?ml | 2 x
Colgate Triple Action 100ml | colgate; triple action | 100 ?ml | 2 x, 2x
Aquafresh Fresh & Minty 100ml | aquafresh; minty | 100 ?(ml|g) | 2 x, twin, 2 pack
Vaseline Blue Seal original 250ml | vaseline; blue seal; (original|pure) | 250 ?ml | aloe, cocoa, baby, vitamin
Dettol antiseptic liquid 750ml | dettol; (antiseptic|liquid) | 750 ?ml | hand, kitchen, body, wash
Huggies Gold size 4 | huggies; gold; (size|no|sz)[ .]*4 | (66|50|60|46) ?(pack|'?s|pk|nappies) | 
Pampers Premium Care size 3 | pampers; premium; (size|no|sz)[ .]*3 | (60|58|78|120) ?(-|)(pack|'?s|pk|nappies) | 
Nan Optipro 1 900g | nan; optipro; (stage 1|optipro 1|starter) | 900 ?g | gold, ha, stage 2, stage 3
Nan Optipro 2 900g | nan; optipro; (stage 2|optipro 2|no.2) | 900 ?g | gold, ha
Lactogen 1 900g | lactogen; (stage 1|lactogen 1) | 900 ?g | 
Purity banana 125ml | purity; banana | 125 ?ml | mango, yog, custard, pear, apple, prune, strawberry
Panado tablets 24 | panado; tab | 24 ?(s|pack|tablets|'s|pk|ea)|24-tab | syrup, capsule, efferv
Panado syrup strawberry 100ml | panado; strawberry; syrup | 100 ?ml | 
Panado syrup peppermint 100ml | panado; peppermint; syrup | 100 ?ml | 
Grand-Pa powders 38 | grand-?pa; powder | 38 | 
Med-Lemon original 8 | med-?lemon; (original|sachets) | (^|[^0-9])8 ?(s|pack|sachets|'s|pk|ea|-pack) | menthol, ginger, honey, night
Eno regular 100g | \\beno; (regular|original) | 100 ?g | 
Rennie peppermint 48 | rennie; (peppermint|antacid) | 48 | spearmint, orange
Vicks VapoRub 50g | vicks; vapo ?rub | 50 ?g | xtra, baby, strong
Corenza C 20 | corenza | 20 ?('?s|tab) | 
Zam-Buk 60g | zam-?buk | 60 ?g | 
Always Maxi normal 10 | always; maxi; normal | 10 ?(s|pack|'s|pads|pk|ea) | 
Doom odourless 300ml | \\bdoom; odourless | 300 ?ml | 
Whiskas beef 2.7kg? | whiskas; beef | 900 ?g | `;

interface Row { id: number; store: string; name: string; price: number; p: number; barcode: string | null }
const rows = openDb().query("SELECT i.id, i.store, i.name, i.barcode, ip.product_id AS p, (SELECT price FROM prices p WHERE p.item_id = i.id ORDER BY day DESC LIMIT 1) AS price FROM items i JOIN item_product ip ON ip.item_id = i.id WHERE i.active = 1").all() as Row[];
const plain = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[’`]/g, "'").replace(/(\d)\s+(kg|g|ml|l)\b/g, "$1$2").replace(/(\d),(\d)/g, "$1.$2");
const text = new Map(rows.map((r) => [r.id, plain(r.name)])), args = process.argv.slice(2);
let one = 0, sold = 0, shops = 0, joined = 0;
const lines = KNOWN.split("\n");
for (const line of lines) {
  const [name, must, size, not] = line.split(/ \| /) as [string, string, string, string | undefined];
  const need = must.split(";").map((w) => new RegExp(w.trim())), z = new RegExp(`(^|[^0-9.])${size.replace(/(\d)\.(\d)/g, "$1\\.$2").replace(/ \?/g, " ?")}`), avoid = (not ?? "").split(",").map((w) => w.trim()).filter(Boolean);
  const hit = rows.filter((r) => { const t = text.get(r.id)!; return need.every((n) => n.test(t)) && z.test(t) && !avoid.some((w) => t.includes(w)); });
  const by = new Map<number, Row[]>(); for (const r of hit) (by.get(r.p) ?? by.set(r.p, []).get(r.p)!).push(r);
  const stores = new Set(hit.map((r) => r.store)), best = Math.max(0, ...[...by.values()].map((g) => new Set(g.map((r) => r.store)).size));
  if (stores.size) sold++; shops += stores.size; joined += best; if (stores.size && best === stores.size) one++;
  if (args.includes("--all") || best < stores.size || !stores.size) console.log(`${name}: ${best} of ${stores.size} shops together\n${[...by].sort((a, b) => b[1].length - a[1].length).map(([p, g]) => `   ${p}: ${g.map((r) => `[${r.store.slice(0, 2)}${goodBarcode(r.barcode) ? ` ${goodBarcode(r.barcode)!.slice(-5)}` : ""}] ${r.name} R${(r.price / 100).toFixed(0)}`).join(" | ")}`).join("\n")}`);
}
console.log(`${lines.length} products; ${sold} found, ${one} of them are one product in every shop that has them; ${joined} of ${shops} shops in the biggest group.`);
