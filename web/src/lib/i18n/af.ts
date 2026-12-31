/**
 * Afrikaans, as people in South Africa shop and talk. Amounts and sizes have a decimal comma (R24,99; 1,5 l).
 * One word for one thing, here and in the other *.af.ts files, the recipes and the names of the pages:
 * special aanbieding, basket mandjie, trolley trollie, list lysie, store winkel, pack pak, tin blik (blikkies- in one word), shelf price rakprys,
 * tick merk, share deel, till betaalpunt, aisle afdeling, brand handelsmerk, card kaart, barcode strepieskode, app toep, browser blaaier, link skakel,
 * watch dophou, saving besparing, meal ete, supper aandete, serving porsie, stock aftreksel, viennas Weense worsies, wraps tortillas,
 * peanuts grondboontjies, beans bone (only baked beans are boontjies in tamatiesous).
 */
import { minutes } from '@tt/shared/meals/text';
import type { CoreStrings, Strings } from './en.ts';
import { evidence } from './evidence.af.ts';
import { ingredients } from './ingredients.af.ts';
import { makeJudge } from './judge.af.ts';
import { plural } from './plural.ts';

const stores = (n: number) => plural(n, 'winkel');
const items = (n: number) => plural(n, 'item');

const cap = (s: string) => s[0]!.toUpperCase() + s.slice(1);

export const afWords: CoreStrings = {
	format: { decimal: ',', months: ['Jan', 'Feb', 'Mrt', 'Apr', 'Mei', 'Jun', 'Jul', 'Aug', 'Sept', 'Okt', 'Nov', 'Des'], longMonths: ['Januarie', 'Februarie', 'Maart', 'April', 'Mei', 'Junie', 'Julie', 'Augustus', 'September', 'Oktober', 'November', 'Desember'] },
	units: {
		'per litre': 'per liter', 'per kg': 'per kg', 'per 100 ml': 'per 100 ml', 'per 100 g': 'per 100 g', 'per item': 'per item', 'per roll': 'per rol', 'per egg': 'per eier', 'per nappy': 'per doek', 'per bag': 'per sakkie',
		'per wash': 'per wasbeurt', 'per tablet': 'per tablet', 'per wipe': 'per doekie', 'per metre': 'per meter'
	},
	size: { one: 'een', packOf: (n) => `pak van ${n}`, for: (size) => `vir ${size}`, forPack: (size) => `vir ’n ${size}`, unknown: 'grootte onbekend', Unknown: 'Grootte onbekend' },
	aisles: {
		'Dairy & eggs': 'Suiwel en eiers', 'Fruit & vegetables': 'Vrugte en groente', 'Meat, chicken & fish': 'Vleis, hoender en vis', Frozen: 'Bevrore kos', 'Deli & ready meals': 'Deli en klaargemaakte kos', Bakery: 'Bakkery',
		'Breakfast & spreads': 'Ontbyt en smere', 'Food cupboard': 'Spens', 'Oils, sauces & spices': 'Olie, souse en speserye', 'Snacks & sweets': 'Peuselhappies en lekkers', 'Cold drinks': 'Koeldrank', 'Tea & coffee': 'Tee en koffie',
		Health: 'Gesondheid', Baby: 'Baba', 'Household & paper': 'Huishouding en papier', Toiletries: 'Toiletware', 'Cleaning & laundry': 'Skoonmaak en wasgoed', Pets: 'Troeteldiere', Other: 'Ander'
	},
	engine: {
		product: 'Produk', size: 'Grootte', brand: 'Handelsmerk', store: 'Winkel', anySize: 'Enige grootte', anyBrand: 'Enige handelsmerk', thisBrand: 'Hierdie handelsmerk', from: (price) => `vanaf ${price}`, took: (size) => `ons het ${size ?? 'enige grootte'} gevat`,
		notStated: (what) => `${what} nie vermeld nie`,
		popular: ['melk', 'brood', 'eiers', 'rys', 'hoender'],
		choices: {
			spinach: 'Spinasie', 'salad-prepared': 'Klaargemaakte slaai', burgers: 'Hamburgerfrikkadelle', chips: 'Skyfies', 'jelly-sweets': 'Jellielekkers', 'cake-ready': 'Koek', 'custard-ready': 'Vla',
			'dessert-mix': 'Jellie of kitspoeding', 'tarts-puddings': 'Tert of poeding', 'cereal-bar': 'Peuselstafies', 'soft-drink': 'Ander gaskoeldrank', 'juice-concentrate': 'Aanmaakkoeldrank', 'chilli-sauce': 'Brandrissie- of peri-peri-sous',
			'braai-sauce': 'Braaisous', 'pasta-sauce': 'Pastasous', 'soy-sauce@kind=soy': 'Sojasous', jam: 'Konfyt', 'spread-sweet': 'Sjokolade- of soetsmeer', 'soup-powder': 'Pakkiesop', 'soup-fresh': 'Vars sop', 'baking-powder@kind=baking-powder': 'Bakpoeier', 'beans-dried@beans=sugar': 'Suikerbone', bread: 'Brood',
			'baking-extras': 'Versiersuiker en versierings', charcoal: 'Houtskool, brikette of hout', 'spice-braai': 'Braaispeserye', viennas: 'Weense worsies', pies: 'Pasteie', 'toilet-cleaner@kind=liquid': 'Toiletskoonmaker',
			'washing-liquid': 'Wasvloeistof', 'stain-remover': 'Vlekverwyderaar', 'hair-oil': 'Haarvoeding en -olie', 'hair-styling': 'Haarjel en -sproei', 'baby-food': 'Babakos', 'nappy-cream': 'Boudjieroom',
			'flu-remedy': 'Verkoue- en griepmedisyne', 'cough-syrup': 'Hoesmedisyne', antacid: 'Sooibrandmedisyne', 'stomach@for=diarrhoea': 'Diarreemedisyne', 'plasters@kind=plasters': 'Pleisters',
			'nuts@nut=peanuts': 'Grondboontjies', 'nuts@nut=mixed': 'Gemengde neute', 'nuts@nut=cashews': 'Kasjoeneute', 'nuts@nut=almonds': 'Amandels', 'nuts@nut=pecans': 'Pekanneute', 'nuts@nut=macadamias': 'Makadamias'
		}
	}
};

export const af: Strings = {
	...afWords,
	name: 'Afrikaans', html: 'af-ZA', og: 'af_ZA',
	nav: {
		skip: 'Gaan direk na die inhoud', main: 'Hoofkieslys', more: 'Meer', close: 'Maak toe', prices: 'Pryse', specials: 'Aanbiedings', list: 'My\u00a0lysie', meals: 'Etes', scan: 'Skandeer in die winkel', basics: 'Mandjie', stores: 'Winkels en kaarte', allStores: (n) => `Al ${n} winkels`, myStores: stores,
		find: 'Soek ’n prys', how: 'Hoe dit werk', shrink: 'Pakke wat krimp', privacy: 'Privaatheid', source: 'Bronkode', all: 'Alle bladsye', groceries: 'Goedkoopste kruideniersware', compare: 'Winkels vergelyk', language: 'Taal', demo: 'Demonstrasie met uitgedinkte produkte en pryse.'
	},
	pages: {
		groceriesTitle: (day) => `Goedkoopste kruideniersware per winkel, ${day}`, groceriesH1: 'Goedkoopste kruideniersware per winkel',
		groceriesDescription: (n, day) => `Die laagste prys per liter, kilogram of item vir ${n} alledaagse kruideniersware by Suid-Afrikaanse winkels, gesien tot ${day}. Tik op een vir die beste prys by elke winkel.`,
		groceriesIntro: (day) => `Die laagste prys per liter, kilogram of item wat ons tot ${day} gesien het, van alle handelsmerke en groottes. Tik op ’n naam vir die beste prys by elke winkel.`,
		item: 'Item', store: 'Winkel',
		title: (name, n, day) => `Goedkoopste ${name} by ${n} SA winkels, ${day}`, h1: (name, n) => `Goedkoopste ${name} by ${n} winkels`, h1Few: (name) => `Pryse van ${name}`,
		description: (price, unit, store, until, product, n, day) => `${price} ${unit} by ${store}${until ? ` tot ${until}` : ''}: ${product}. Ons het ${n} produkte vergelyk tot ${day}. Sien die beste prys by elke winkel en per pakgrootte.`,
		intro: (n, s, day) => `Ons het ${plural(n, 'produk', 'produkte')} by ${stores(s)} vergelyk. Pryse gesien tot ${day}.`,
		best: (unit) => `Beste prys ${unit}`, middle: (price, unit) => `Die helfte van al die produkte wat ons vergelyk het, kos ${price} ${unit} of meer.`,
		perStore: 'Die beste prys by elke winkel', product: 'Produk', pay: 'Jy betaal', unit: 'Eenheidsprys', buy: (n) => `elk, as jy ${n} koop`, special: 'aanbieding', until: (day) => `aanbieding tot ${day}`,
		ended: (day) => `’n Aanbieding op hierdie bladsy het op ${day} geëindig. Ons het die nuwe prys nog nie gesien nie, so hier is die beste van die ander pryse.`,
		pairUntil: (day) => `Hierdie telling geld tot ${day}, wanneer aanbiedings eindig.`,
		pairEnded: (day) => `Aanbiedings op hierdie bladsy het op ${day} geëindig. Ons het daardie pryse uitgelaat en weer getel.`, pairTooFew: (day) => `Aanbiedings het op ${day} geëindig, en daar is te min pryse oor om hierdie twee winkels op hierdie bladsy te vergelyk.`,
		tooFew: (day) => `Aanbiedings het op ${day} geëindig, en daar is te min pryse oor om op hierdie bladsy regverdig te vergelyk. Soek nuwer pryse:`,
		sizes: 'Is ’n groter pak goedkoper?', sizeYes: (big, small, pct, unit) => `Ja. ${cap(unit)} is die beste prys vir ${big} die laagste van al die groottes, en ${pct}% laer as vir ${small}.`,
		sizeNo: (small, big, pct, unit) => `Nee. ${cap(unit)} is die beste prys vir ${small} die laagste van al die groottes. Vir ${big} betaal jy ${pct}% meer.`,
		sizeMiddle: (best, big, pct, unit) => `Nie altyd nie. ${cap(unit)} is die beste prys vir ${best} die laagste van al die groottes. Vir ${big} betaal jy ${pct}% meer.`,
		sizeSame: (unit) => `Nie juis nie. ${cap(unit)} is die beste pryse vir die grootste en die goedkoopste grootte omtrent dieselfde.`, size: 'Pakgrootte',
		top: 'Die tien goedkoopstes', all: (n) => `Vergelyk al ${n} met jou eie winkels en kaarte`, noVat: 'Hierop is daar geen BTW nie.',
		note: 'Dit is aanlyn pryse wat enigiemand betaal, sonder ’n lojaliteitskaart. Jou tak s’n kan verskil, so kyk op die rak. [Hoe ons vergelyk](/about).', more: (aisle) => `Meer: ${aisle}`, other: 'Soek iets anders', search: 'Soek', everything: 'Alle alledaagse kruideniersware',
		compareTitle: (day) => `Suid-Afrikaanse winkels vergelyk: watter een is goedkoper? ${day}`, compareH1: 'Watter winkel is goedkoper?',
		compareDescription: (day) => `Dieselfde produkte by twee winkels, langs mekaar: hoe dikwels elkeen goedkoper is, met hoeveel, en in watter afdelings. Pryse tot ${day}.`,
		compareIntro: (day) => `Ons neem die produkte wat albei winkels verkoop, met dieselfde handelsmerk en grootte, en tel wie goedkoper is. Pryse gesien tot ${day}.`,
		pairTitle: (a, b, day) => `${a} teenoor ${b}: pryse vergelyk, ${day}`, pairH1: (a, b) => `${a} of ${b}: watter een is goedkoper?`,
		pairDescription: (a, b, shared, x, y, day) => `Van ${shared} produkte wat albei verkoop, is ${a} goedkoper vir ${x} en ${b} vir ${y}. Per afdeling en per alledaagse item, met pryse tot ${day}.`,
		moreOften: (a) => `${a} is vir meer produkte goedkoper`, close: 'Dit is naby aan mekaar', split: (a, b) => `${a} vir dieselfde produkte, ${b} vir die goedkoopste basiese goed`, counted: (same) => `{a} en {b} verkoop albei dieselfde **{shared}** produkte. {a} is goedkoper vir **{x}** daarvan, {b} vir **{y}**${same ? ', en **{same}** kos dieselfde' : ''}.`,
		gap: (pct) => `Wanneer die prys nie dieselfde is nie, is die verskil gewoonlik omtrent ${pct}%.`, basket: '’n Mandjie met {n} basiese goed, enige handelsmerk, kos **{x}** by {a} en **{y}** by {b}. [Wat daarin is](/basket)', sameCompany: 'Checkers en Shoprite behoort aan dieselfde maatskappy, maar hulle pryse is nie dieselfde nie.',
		aisles: 'Wie is goedkoper in watter afdeling?', aisle: 'Afdeling', both: 'Dieselfde produkte', cheaperAt: (store) => `${store} goedkoper`, same: 'Selfde prys', everyday: 'Alledaagse kruideniersware: die beste prys by elkeen', everydayNote: 'Enige handelsmerk en grootte, per liter, kilogram of item. Die laer prys is geel gemerk.',
		pairNote: 'Aanbiedings tel, lojaliteitskaarte nie. Ons lees elke winkel op sy eie dag: {days}. Dit is aanlyn pryse; jou tak s’n kan verskil. [Hoe ons vergelyk](/about).', pairLine: (a, x, b, y) => `${a} goedkoper vir ${x}, ${b} vir ${y}`
	},
	error: {
		notFound: 'Bladsy nie gevind nie', wrong: 'Iets het skeefgeloop', empty: 'Hierdie rak is leeg', emptyText: 'Daar is nie ’n bladsy by hierdie adres nie. Dit is dalk geskuif, of die skakel is stukkend.', wrongText: 'Probeer weer oor ’n rukkie. Jou lysie is veilig op hierdie foon.',
		search: 'Soek pryse'
	},
	stores: { aCard: '’n winkelkaart', card: (name) => (/card$/i.test(name) ? name : `${name}-kaart`) },
	needs: { buy: (n) => `as jy ${n} koop`, card: (card) => `met ${card}` },
	home: {
		title: 'Trolley Truth: wat kruideniersware regtig kos', titleFor: (q) => `${q}: beste prys vandag`,
		description: 'Tik “volroommelk” en sien die laagste prys per liter by Suid-Afrikaanse winkels, met lojaliteitskaarte en koop-meer-aanbiedings reg ingereken. Gratis, sonder advertensies of rekening.',
		h1: 'Wie het die goedkoopste…', ask: 'Waarvoor soek jy die beste prys?', placeholder: 'melk, brood, doeke', clear: 'Maak die soekblokkie skoon', scan: 'Skandeer ’n strepieskode',
		what: (n) => `Ons vergelyk ${n} winkels volgens die prys per liter, kilogram of item. Gratis, sonder advertensies of rekening.`,
		products: (n) => plural(n, 'produk', 'produkte'), nothing: 'Niks gevind nie', spoken: (found, unit, price, store) => `${found}. Beste prys ${unit}: ${price} by ${store}`,
		broken: 'Daardie soektog het nie gewerk nie', brokenText: 'Probeer asseblief ander woorde. As dit aanhou gebeur, laat weet ons op GitHub.',
		getting: (mb) => `Ons haal vandag se pryse${mb ? ` (${mb} MB)` : ''}. Hierna is dit vinnig, en dit werk sonder sein.`, slow: 'Dit laai nog. Jou verbinding is stadig, maar die pryse is op pad.',
		otherSize: (size) => `Niemand het nou ${size} nie. Dit is die beste prys vir ander groottes.`, best: (unit) => `Beste prys ${unit}`,
		with: (q) => `Produkte met “${q}”`, rest: (n) => `Nog ${n}`, only: 'Dit is die enigste een wat ons gevind het.', byShelf: 'laagste rakprys eerste', byUnit: (unit) => `goedkoopste ${unit} eerste`, byKind: 'volgens soort', noSizes: 'groottes onbekend',
		more: (n) => `Wys meer (nog ${n})`, change: 'Verander winkels', onlyMine: (n) => `Net pryse van jou ${stores(n)}.`, fromAll: (n) => `Pryse van al ${n} winkels.`,
		pick: 'Kies my winkels', pickWhy: 'Sê vir ons by watter winkels jy kan uitkom en watter lojaliteitskaarte jy het. Dan is elke prys een wat jy kan betaal.', done: 'Klaar',
		nothingFor: (q) => `Niks gevind vir “${q}” nie`, narrow: 'Jou filters is dalk te nou.', clearFilters: 'Verwyder filters',
		spelling: 'Kyk of dit reg gespel is, of gebruik ’n eenvoudiger woord: “melk” eerder as ’n handelsmerk.', onlyIn: (n) => `Jy soek net in ${stores(n)}.`, allStores: 'Soek in alle winkels',
		which: 'Watter een?', many: 'Dit kan heel verskillende goed wees. Beste prys vir elk:', spokenAsk: (names) => `Watter een? ${names}`,
		oneThing: 'Een ding op ’n slag, asseblief', whichFirst: 'Watter een eerste?', missing: (words) => `Niks hier pas by “${words}” nie. Dit is die naaste wat ons het.`,
		forCount: (price, n) => `${price} vir ${n}`, withCard: 'Met die **{card}** is dit goedkoper, {price} by {store}{buy}:', haveCard: 'Het jy die kaart? [Merk dit](/settings).'
	},
	answer: { today: (what) => `${what}, vandag die goedkoopste`, rest: 'By die ander winkels', more: (price) => `${price} meer`, same: 'omtrent dieselfde', none: (names) => `Niks by ${names} om mee te vergelyk nie.`, dear: (names) => `Meer as dubbel hierdie prys by ${names}.`, small: 'Vir een klein pak:', bulk: 'Goedkoper in ’n groot pak:', near: 'Amper dieselfde grootte, maar goedkoper:' },
	filters: { group: 'Filters', shelf: 'Laagste rakprys eerste', clear: 'Verwyder filters', find: (what) => `Soek ’n ${what}`, none: (what, text) => `Geen ${what} met “${text}” nie.` },
	row: { andMore: (n) => `en nog ${n}`, out: 'Uit voorraad', older: 'Ouer prys', at: 'by', each: 'elk', seen: (day) => `gesien ${day}`, also: (words) => `’n Ander winkel se titel sê “${words}”.` },
	add: {
		many: (name, n) => `${name}: ${n} op jou lysie`, one: (name) => `${name} is op jou lysie`, see: 'Sien lysie', have: (n) => `Op jou lysie (${n}). Voeg nog een by`, add: 'Voeg by my lysie',
		haveLabel: (name, n) => `${name}: ${n} op jou lysie, voeg nog een by`, addLabel: (name) => `Voeg ${name} by my lysie`
	},
	note: {
		seen: (age, day) => `Pryse ${age === 0 ? 'vandag' : age === 1 ? 'gister' : `${age} dae gelede`} gesien, ${day}.`, looking: 'Ons soek nuwer pryse…', offline: 'Jy is vanlyn, so dit is die pryse wat op hierdie foon gestoor is.',
		since: (day) => `Ons hou pryse al sedert ${day} dop.`, old: (n, day) => `Hierdie pryse is ${n} dae oud (van ${day}). Kyk eers op die rak voor jy daarop staatmaak.`, lookingLong: 'Ons soek nuwer pryse…', look: 'Soek nuwer pryse',
		oldPage: (day) => `Jy is vanlyn. Hierdie bladsy is op ${day} gestoor; pryse het intussen dalk verander.`, offlineDay: (day) => `Jy is vanlyn. Dit is die pryse van ${day}, wat op hierdie foon gestoor is.`
	},
	fresh: {
		span: (from, to) => `Pryse gesien van ${from} tot ${to}.`, late: (stores) => `Nie onlangs gelees nie: ${stores}.`,
		read: (day, stores) => `${day}: ons het ${stores} gelees.`, all: 'Elke winkel is in die afgelope vier dae gelees.',
		old: (day) => `Ons kon hierdie winkel sedert ${day} nie lees nie, so sy pryse het dalk verander.`, never: 'Ons kon hierdie winkel nog nie lees nie.',
		nothing: (tried, day) => `Ons het op ${tried} weer probeer, maar kon nie hierdie winkel lees nie. Sy pryse is van ${day}.`,
		part: (day) => `Op ${day} het ons nie sy hele lys gekry nie. ’n Produk wat ons gemis het, wys ’n ouer prys en word nooit die goedkoopste genoem nie.`,
		ended: (day) => `Aanbieding het op ${day} geëindig.`, normal: 'Dit was die gewone prys tydens die aanbieding.', unknown: 'Prys onbekend',
		noNew: (stores) => `Ons het nog nie ’n nuwe prys by ${stores} gesien nie.`, noNewHere: 'Nog geen nuwe prys hier nie:',
		endedAt: (day, store) => `Die aanbieding by ${store} het op ${day} geëindig. Ons het die nuwe prys nog nie gesien nie.`,
		gone: (day) => `nie in die lys wat ons op ${day} gekry het nie`,
		held: (day) => `Op ${day} het die winkel ’n heel ander prys gegee. Ons wys dit sodra ons dit ’n tweede keer gesien het.`, leftOut: (stores) => `Nie onlangs gelees nie, so uitgelaat: ${stores}.`,
		oneBranch: 'Pick n Pay: pryse van een tak.'
	},
	failed: {
		prices: 'Ons kon nie die pryse laai nie', product: 'Ons kon nie die produk laai nie', specials: 'Ons kon nie die aanbiedings laai nie', basket: 'Ons kon nie die mandjie laai nie', meals: 'Ons kon nie die etes laai nie', list: 'Ons kon nie die lys laai nie', stores: 'Ons kon nie die winkels laai nie',
		wrong: 'Iets het op pad hierheen skeefgeloop. Niks op jou foon is weg nie.', offline: 'Jy is vanlyn en hierdie deel is nog nie op jou foon gestoor nie.', again: 'Probeer weer'
	},
	picker: { stores: 'My winkels', cards: 'My kaarte' },
	front: {
		hit: '**{name}** is {price} by {store}. Jy wou {below} of minder betaal.', often: 'Jy koop dikwels', everyday: 'Alledaagse goed vandag', groceries: 'Alle alledaagse kruideniersware', list: (n) => `${items(n)} op jou lysie`, listGo: 'Kyk waar dit die goedkoopste is',
		real: 'Aanbiedings wat eg is', usually: (price) => `gewoonlik ${price}`, traps: 'Aanbiedings wat nie die beste prys is nie', another: 'Kyk na nog ’n aanbieding', drops: 'Grootste prysdalings', was: (price) => `was ${price}`,
		staples: {
			'full cream milk': 'Volroommelk', eggs: 'Eiers', 'brown bread': 'Bruinbrood', 'maize meal': 'Mieliemeel', 'white rice': 'Wit rys', 'white sugar': 'Wit suiker', 'sunflower oil': 'Sonneblomolie', 'chicken breasts': 'Hoenderborsies',
			potatoes: 'Aartappels', 'toilet paper': 'Toiletpapier'
		}
	},
	verdicts: {
		genuine: { name: 'Egte besparing', help: 'Minstens 5% laer as die gewone prys in die 60 dae of minder voor die aanbieding.' }, fake: { name: 'Geen egte besparing', help: 'Jy betaal omtrent dieselfde as voorheen, of meer. Soms het die prys eers gestyg en toe weer gedaal.' },
		weak: { name: 'Klein besparing', help: 'Goedkoper as voorheen, maar met minder as 5%.' }, beaten: { name: 'Elders goedkoper', help: '’n Ander winkel se gewone prys is nou laer.' },
		watching: { name: 'Ons kyk nog', help: 'Sonder ’n aanbieding het dit omtrent dieselfde gekos (minder as 5% meer), of minder. As die aanbieding langer as 60 dae aanhou, sê ons dis die gewone prys.' },
		none: { name: 'Geen uitspraak', help: 'Ons kan nie sê of jy spaar nie. Ons het te min pryse van voor die aanbieding (gewoonlik het ons 21 dae nodig), die pryse wys nie almal dieselfde kant toe nie, of dit is al langer as 60 dae aan die gang.' }
	},
	evidence,
	chart: { oneDay: (day) => `Tot dusver een dag se pryse, ${day}. Dit word ’n lyngrafiek namate ons meer pryse sien.`, usual: (price, store) => `Die stippellyn is die gewone prys${store ? ` by ${store}` : ''}, ${price}.` },
	stepper: { group: (name) => `Hoeveel ${name}`, less: 'Een minder', more: 'Een meer' },
	product: {
		title: 'Produkpryse', titleFor: (name) => `${name}: prys per winkel`, description: 'Een produk, elke winkel: vandag se prys, die prysgeskiedenis en of die aanbieding eg is.',
		descriptionFor: (name, price, store) => `${name} vanaf ${price} by ${store}. Prys per winkel, prysgeskiedenis en of die aanbieding eg is.`,
		missing: 'Ons kry nie hierdie produk nie', missingText: 'Winkels hou soms op om goed te verkoop, en dan haal ons dit ook af. Soek eerder iets soortgelyks.', noVat: 'geen BTW hierop nie', compareAll: (kind) => `Vergelyk alle ${kind}`, share: 'Deel hierdie produk', copied: 'Skakel gekopieer',
		perStore: 'Prys per winkel', normally: (price) => `gewoonlik ${price}`, changed: 'het dalk verander', ends: (day) => `aanbieding eindig op ${day}`, ended: (day) => `aanbieding het op ${day} geëindig`, seeAt: (store) => `Sien dit by ${store}`,
		elsewhere: (n) => `Ook by ${stores(n)} wat jy nie gekies het nie.`, notMine: 'Nie by jou winkels nie', sells: (names) => `${names} verkoop dit.`, changeMine: 'Verander my winkels',
		real: 'Is die aanbieding eg?', history: 'Prysgeskiedenis', historyLabel: (words) => `Prysgeskiedenis. ${words}.`, historyOf: (store, now, low, high) => `${store}: nou ${now}, laagste ${low}, hoogste ${high}`,
		lowest: (price, store, day, n) => `Vir een is ${price} by ${store} die laagste prys wat ons sedert ${day} (${n} dae) by jou winkels gesien het.`,
		lowestAgain: (price, store, day, n) => `${price} by ${store} is net so laag soos die laagste prys wat ons sedert ${day} (${n} dae) by jou winkels gesien het.`,
		buy: 'Koop nou.', wait: 'Wag as jy kan.', either: 'Geen haas nie.', swaps: 'Goedkoper keuses', otherVariant: 'Nie dieselfde geur of soort nie', less: (pct) => `${pct}% minder`,
		alert: 'Laat weet my wanneer dit goedkoper is', alertSet: 'Jy sal dit op die voorblad sien wanneer dit **{price}** of minder is.', stop: 'Moenie meer dophou nie', price: 'Prys, in rand', watch: 'Hou dop', alertNote: 'Ons kyk wanneer jy hierdie toep oopmaak. Ons kan nie boodskappe stuur nie, want ons weet nie wie jy is nie.',
		typePrice: 'Tik ’n prys, byvoorbeeld 25 of 24,99', already: (price) => `Dit is reeds ${price}. Ons hou dit steeds dop.`, willTell: (price) => `Ons sal jou laat weet wanneer dit ${price} of minder is`, report: 'Rapporteer ’n fout',
		reportNote: 'Die vorm is op GitHub, waar jy ’n gratis rekening moet hê. Het jy nie een nie? Kopieer die verslag, skryf daarby wat verkeerd is en vra iemand met ’n rekening om dit te plaas.', copyReport: 'Kopieer die verslag', reportCopied: 'Verslag gekopieer. Skryf daarby wat verkeerd is voordat jy dit stuur.', copyYourself: 'Jou blaaier wou dit nie kopieer nie. Kies die teks hier en kopieer dit self.'
	},
	standing: {
		title: 'Is dit vandag ’n goeie prys?', best: (of, what, unit) => `Ja. Van ${of} pakke ${what} by jou winkels is nie een ${unit} goedkoper nie.`, good: (n, of, what, unit) => `Ja. Van ${of} pakke ${what} by jou winkels is net ${n} ${unit} goedkoper.`,
		mid: (n, of, what, unit) => `Van ${of} pakke ${what} by jou winkels is ${n} ${unit} goedkoper.`, poor: (n, of, what, unit) => `Nie juis nie. Van ${of} pakke ${what} by jou winkels is ${n} ${unit} goedkoper.`, cheapest: (unit) => `Goedkoopste ${unit}:`,
		firstDay: (day) => `Ons het hierdie prys op ${day} vir die eerste keer gesien. Hier kom ’n prysgrafiek namate ons meer pryse sien.`
	},
	list: {
		title: 'My inkopielysie', description: 'Skryf ’n lysie soos jy praat (“melk 2l x3”), sien watter winkel die goedkoopste is vir die hele lysie, en merk dit in die winkel af, selfs sonder sein.',
		views: { where: 'Waar om te koop', shop: 'In die winkel' }, damaged: 'Daardie skakel na ’n lysie is beskadig. Vra weer daarvoor.', removed: (name) => `${name} is verwyder`, undo: 'Ontdoen',
		shareTitle: 'Inkopielysie', shareText: (list) => `Inkopielysie:\n${list}`, copied: 'Skakel gekopieer. Enigiemand wat dit het, kan hierdie lysie sien.', notCopied: 'Jou blaaier wou nie die skakel kopieer nie',
		shared: 'Iemand het ’n lysie met jou gedeel', andMore: (n) => ` en nog ${n}`, addToMine: 'Voeg by my lysie', use: 'Gebruik hierdie lysie', replace: 'Vervang my lysie', no: 'Nee dankie',
		h1: 'My lysie', notSaved: 'Jou blaaier wil nie hierdie lysie stoor nie (privaat venster of vol geheue). Deel dit met jouself voor jy die bladsy toemaak.', notAt: 'Nie by {here} nie. **{price}** by {store}', lower: 'Dit kos minder by {store}: **{price}**', inTrolley: 'In die trollie', allPrices: 'Alle pryse', takeOff: 'Verwyder', noVat: 'geen BTW', noPlain: 'Geen gewone een hier nie, net hierdie soort.', aNote: '’n Nota. Ons het nie ’n prys daarvoor nie.', which: 'Watter een? Dan kan ons ’n prys gee.', keepNote: 'Hou dit as ’n nota', kept: (name) => `${name} bly as ’n nota op jou lysie`, chose: (name) => `${name} is op jou lysie`, nowhere: 'Nie een van jou winkels het dit nou nie.',
		anyBrand: 'Enige handelsmerk', remove: (name) => `Verwyder ${name}`, whatsapp: 'Stuur met WhatsApp', share: 'Deel', clear: 'Maak die lysie leeg',
		cheapestFor: (have, all) => (all === 1 && have === 1 ? 'Goedkoopste winkel hiervoor' : have === all ? `Goedkoopste vir al ${all}` : `Goedkoopste vir ${have} van ${all}`), shop: 'Koop', goOn: 'Gaan voort',
		getting: 'Ons haal vandag se pryse…', working: 'Ons tel jou lysie by elke winkel op…',
		was: { shop: (n) => `Klaar gekoop. ${items(n)} is van jou lysie af.`, replace: () => 'Jou ou lysie is vervang.', clear: () => 'Jou lysie is leeggemaak.' },
		how: 'Skryf dit soos jy dit sê', howText: '“melk 2l x3” vind melk van enige handelsmerk. “bruinbrood, eiers, suiker” voeg al drie by. Vir een spesifieke produk, kies dit uit die voorstelle. Jou lysie bly op hierdie foon.', basics: 'Begin met die basiese goed', bring: 'Bring ’n gestoorde lysie terug',
		again: 'Koop weer', needPrices: 'Ons het pryse hiervoor nodig, en dit kon nie laai nie. Jou lysie is veilig.', count: (n) => `${items(n)} op jou lysie`
	},
	quick: { add: 'Voeg by', label: 'Voeg by jou lysie', placeholder: 'melk 2l x3', suggestions: 'Voorstelle', added: (name) => `${name} is bygevoeg`, addedMany: (n) => `${items(n)} is bygevoeg`, asNote: (name) => `${name} is as ’n nota bygevoeg, want ons het nie ’n prys daarvoor nie`, which: (name) => `${name} is bygevoeg. Kies watter een op jou lysie.` },
	where: {
		extra: (things, store) => ` Jy kry dan ook ${things}, wat ${store} nie het nie.`, yes: (price) => `Ja, ’n tweede stop bespaar jou ${price}`,
		yesText: (a, b, saving, trip) => `As jy by ${a} én ${b} koop, is dit ${saving} goedkoper, en die ekstra rit kos ${trip}.`, whole: 'Met ’n tweede stop kry jy die hele lysie',
		wholeText: (saving, trip) => `Dit bespaar ${saving} op wat albei het, en die ekstra rit kos ${trip}.`, no: 'Nee, een winkel is genoeg',
		noText: (a, b, saving, trip) => `As jy na ${a} én ${b} gaan, spaar jy net ${saving}, en die ekstra rit kos jou ${trip}.`,
		notHere: 'Nie hier nie:', closest: (name, price) => `Naaste: ${name}, ${price}`, notInTotal: '(nie in die totaal nie)', none: 'Nog geen pryse vir hierdie lysie nie', noneText: 'Nie een van jou winkels het hierdie items nie. Probeer eenvoudiger woorde, of voeg meer winkels by onder [My winkels](/settings).',
		oneStop: 'Goedkoopste op een plek', what: 'Wat om te koop', forSome: (price, have, all) => (have === all ? `${price} vir alles` : `${price} vir ${have} van ${all}`), few: (n) => (n === 1 ? '1 winkel het minder as die helfte van jou lysie' : `${n} winkels het minder as die helfte van jou lysie`),
		more: (price) => `${price} meer`, aboutMore: (price) => `omtrent ${price} meer`, same: 'kos dieselfde', aboutSame: 'omtrent dieselfde', shopAt: (store) => `Koop hierdie lysie by ${store}`, nowhere: 'Nie een van jou winkels het', over: 'Op die oomblik geen prys nie', overHere: (day) => `Aanbieding het op ${day} geëindig, prys onbekend:`,
		closestAt: (name, store) => `, naaste is ${name} by ${store}`, worth: 'Is ’n tweede stop die moeite werd?', split: (price) => `Wat jy waar koop, altesaam ${price}`, best: 'Nee, een winkel is vir alles die beste',
		choose: 'Moet nog gekies word', chooseText: (names) => `Nog in geen totaal nie: ${names}. Kies watter een op jou lysie.`,
		costs: '’n Ekstra stop kos my R', costsLabel: 'Koste van ’n ekstra stop in rand', costsNote: 'Petrol en jou tyd. Verander dit na wat dit vir jou werd is.', missing: (n, names) => `${n === 1 ? 'Nie hier nie' : `${n} nie hier nie`}${names ? `: ${names}` : ''}`,
		ranked: 'As ’n winkel iets nie het nie, tel ons die hoogste prys van elders daarvoor by. So lyk ’n winkel nie goedkoop net omdat dit minder het nie.'
	},
	shop: {
		hide: 'Versteek gemerktes', allIn: 'Alles op jou lysie is gemerk.', at: 'Ek is by', notePrice: 'Nota, geen prys', which: 'Watter een? Nog geen prys nie', notSeen: 'Ons sien dit nie hier nie', inTrolley: (n, all) => `in die trollie, ${n} van ${all}.`,
		toGo: (price) => `Nog ${price} se goed om te koop.`, done: 'Klaar'
	},
	specials: {
		title: 'Aanbiedings: watter is eg', description: 'Elke aanbieding wat ons kan kry, gerangskik volgens wat jy regtig spaar. Egte besparings, klein besparings en aanbiedings wat jou niks spaar nie, elk met die bewyse.', h1: 'Is daardie aanbieding die moeite werd?', lead: 'Ons vergelyk elke aanbieding met die ander winkels, en met die prys van voor dit begin het.',
		young: (day) => `Vir die tweede deel het ons 21 dae se pryse nodig, en ons het op ${day} begin.`, early: (day) => `By party aanbiedings staan “Geen uitspraak”: hulle was reeds aan die gang toe ons op ${day} begin het, ons het te min duidelike pryse van voor hulle begin het, of hulle hou al langer as 60 dae aan.`, find: 'Soek ’n aanbieding', show: 'Wys', all: 'Alles', store: 'Winkel', allStores: 'Al my winkels', aisle: 'Afdeling', allAisles: 'Alle afdelings',
		count: (n, more) => (more ? `${plural(n, 'groot aanbieding')}, nog hieronder` : `${plural(n, 'aanbieding')} op hierdie bladsy${n === 1 ? '' : ', die grootste'}`), ends: (day) => `eindig op ${day}`, off: (pct) => `${pct}% af`, claims: (pct) => `${pct}% af, sê die winkel`, sign: (price) => `bordjie sê “was ${price}”`, need: (card) => `Jy het die ${card} nodig`,
		more: (n) => `Wys meer (nog ${n})`, none: 'Geen sulke aanbiedings vandag nie', noneText: 'Dit word dalk sonder ’n aanbieding verkoop. Soek in alle pryse om te sien wie die goedkoopste is.', search: 'Soek in alle pryse', showAll: 'Wys alle aanbiedings',
		on: 'Vandag se aanbiedings', alsoOn: 'Nog aanbiedings', open: 'Maak een oop om te sien of dit ’n goeie prys is, met en sonder ’n kaart.'
	},
	meals: {
		title: 'Wat kan ons kook, en wat sal dit kos?', planTitle: 'Aandetes vir die week', description: 'Weeksdagresepte uit Suid-Afrikaanse kombuise, met die nuutste rakpryse: wat ’n porsie kos, wat jy by die betaalpunt betaal, en ’n week se aandetes vir jou geld.',
		h1: 'Wat kan ons vanaand kook?', lead: 'Elke ete het twee pryse: wat een porsie gebruik, en wat jy by die betaalpunt betaal, want winkels verkoop heel pakke.', planLead: 'Sê hoeveel geld jy het en vir hoeveel mense. Jy kry die etes, een inkopielysie en die totaal by die betaalpunt.', recipe: (r) => (r as Partial<typeof r>).af ?? r, allRecipes: 'Al die resepte op een bladsy',
		cook: { decimal: ',', names: ingredients, spoon: (kind, many) => ({ cup: 'koppie', tbsp: 'eetlepel', tsp: 'teelepel' })[kind] + (many ? 's' : '') },
		gone: 'Ons het nie daardie ete nie, of geen winkel het nou alles daarvoor nie.', meals: 'Etes', plan: 'Beplan my week', all: 'Alle etes', minutes: (m) => minutes(m).replace(' h', ' u'),
		filters: 'Wys net', filter: { cheap: 'Onder R20 per porsie', quick: '30 minute', veg: 'Geen vleis of vis', nopork: 'Geen varkvleis', few: '6 goed of minder om te koop' },
		noporkNote: '“Geen varkvleis” laat varkvleis uit, en goed waarin dit dikwels is, soos wors, Weense worsies en polonie. Dit beteken nie dat die kos as halaal gesertifiseer is nie: soek die merk op die pak.', vegNote: 'Hierdie etes het geen vleis, vis of vleisaftreksel in nie. Party het eiers, melk of kaas in.',
		find: 'Wat het jy? Probeer maalvleis kool', findLabel: 'Soek ’n ete volgens naam of bestanddeel', kind: 'Soort ete', kinds: { supper: 'Aandetes en sop', lunchbox: 'Kosblik', breakfast: 'Ontbyt', side: 'Bykosse en braai', all: 'Alles' },
		order: 'Volgorde', orders: { serving: 'Goedkoopste porsie', till: 'Minste om nou te betaal', time: 'Vinnigste', protein: 'Meeste proteïen vir jou geld' }, count: (n) => plural(n, 'ete'), soak: 'week dit die vorige aand', toBuy: (n) => (n ? `${n} ${n === 1 ? 'ding' : 'goed'} om te koop` : 'jy het alles'),
		aServing: 'per porsie', atTill: '**{price}** by die betaalpunt, {store}', proteinFor: (g) => `omtrent ${g} g proteïen vir R10`, noStore: 'Nie een van jou winkels het alles hiervoor nie.', more: (n) => `Wys meer (nog ${n})`,
		none: 'Geen sulke etes nie', noneText: 'Verwyder ’n filter, of soek net een bestanddeel.', showAll: 'Wys alle etes', people: 'Mense', stepPeople: 'mense', stepSuppers: 'aandetes', suppers: 'Aandetes',
		ahead: 'begin die vorige aand', veg: 'geen vleis of vis', shareText: (name) => `${name}: die resep, en wat dit kos`, partUsed: 'Dit is vir die deel wat jy gebruik.', whole: (store, price) => `By ${store} betaal jy ${price} vir heel pakke.`, haveAll: 'Jy het reeds alles.',
		noPrice: 'Nie een van jou winkels het alles hiervoor nie, so ons kan nie een prys gee nie.', goesIn: 'Bestanddele', tick: 'Merk wat jy het. Ons het reeds gemerk wat die meeste kombuise het; sout, peper en water tel ons nie saam nie.', steps: 'So maak jy dit', dayBefore: 'Die vorige dag:', safe: 'Eet dit veilig',
		care: {
			done: 'Hoender, maalvleis, wors en varkvleis is gaar wanneer daar geen pienk oor is nie, ook nie by die been nie. Met ’n vleistermometer weet jy verseker: 74 °C in die dikste deel. Was jou hande, mes en snyplank nadat jy met rou vleis gewerk het.',
			beans: 'Droë bone wat halfgaar is, kan jou siek maak. Kook dit eers 10 minute vinnig op die stoof, ook as dit daarna in ’n prutpot of hooikis gaan.',
			cured: 'Ham, polonie en Weense worsies kan listeria bevat. Swanger vroue, mense ouer as 65 en almal met swak weerstand moet dit net eet as dit stomend warm is (70 °C).',
			honey: 'Hier is heuning in, so moenie dit vir ’n baba jonger as een jaar gee nie.',
			cold: 'Hou dit in die yskas tot jy ry. Pak twee bevrore dinge daarteen, soos klein bottels water, en eet dit dieselfde dag. Met niks kouds daarby nie, eet dit binne twee uur, of een op ’n warm dag.',
			leftovers: 'Sit oorskiet binne twee uur in die yskas en eet dit binne twee dae. Maak kos wat warm was, weer warm tot dit dwarsdeur stoom.',
			rice: 'Rys bederf gouer: sit dit binne ’n uur in die yskas, eet dit teen die volgende dag en maak dit net een keer weer warm.',
			tin: 'Daar bly ’n deel van ’n blik oor. Sit dit in ’n toe bak in die yskas en eet dit binne twee dae, of vries dit.',
			cut: 'Draai die oorskietstuk groente of avokado toe, hou dit in die yskas en gebruik dit gou.'
		},
		scaled: (n) => `Die stappe is vir ${n} mense geskryf. Ons rond die hoeveelhede effens af; die prys is vir die presiese hoeveelheid.`,
		inSteps: (n, list) => `In die stappe, vir ${n}: ${list.map((c) => `${c.now} in plaas van ${c.was}`).join(', ')}.`,
		bigger: {
			boil: '’n Groter pot vat langer om te begin kook. Tel die minute vandat dit borrel, en reken op meer tyd as wat ons sê.',
			batches: 'Braai minder op ’n slag: in ’n vol pan stowe die kos en word dit nie bruin nie. Elke slag het die minute in die stappe nodig.',
			oven: 'Gebruik twee bakke of bakplate, nie een diep een nie, en ruil hulle halfpad om. ’n Vol oond kan 10 tot 15 minute langer vat, so toets die middel.',
			pap: '’n Groot pot pap het omtrent 10 minute langer nodig. Proe dit: dit mag nie korrelrig wees nie.',
			small: '’n Klein hoeveelheid kos kook gouer droog. Gebruik ’n klein pot en gooi ’n skeut water by as dit nodig is. Die minute bly dieselfde.'
		},
		usualLine: (usual, now, day, rand) => `${Math.abs(usual / now - 1) < 0.02 ? 'Omtrent die gewone prys vir ’n porsie' : `Gewoonlik omtrent ${rand(Math.round(usual))} per porsie`}, volgens die pryse van hierdie soorte kos sedert ${day}.`, food: 'In een porsie, min of meer', foodText: (g, kj) => `${g} g proteïen en ${kj} kJ.`, foodRand: (g) => `Dit is omtrent ${g} g proteïen vir elke R10.`,
		foodNote: 'Uitgewerk volgens rou gewig, met die voedseltabelle van die Amerikaanse departement van landbou ([FoodData Central](https://fdc.nal.usda.gov/), SR Legacy 2018). Ons kos verskil ’n bietjie, so dit is ’n riglyn, nie dieetadvies nie.', share: 'Deel hierdie ete', buyFor: (n) => `Wat om vir ${n} te koop`,
		packsAt: 'Heel pakke by {store}', loose: (size, price) => `${size} teen ${price} per kg, `, forThe: (what) => `vir die ${what}`, noSize: ', grootte nie op die etiket nie', till: 'By die betaalpunt', haveThis: 'Jy het alles hiervoor.', lacks: (store, things) => `${store} het geen ${things} waarvoor ons ’n prys het nie.`,
		home: (things, price) => `Nie in hierdie totaal nie, want jy het dit: ${things}. As jy dit alles moet koop, kos dit ${price} meer.`, addAll: (n) => `Voeg ${n} ${n === 1 ? 'ding' : 'goed'} by my lysie`, added: (n) => `${n} ${n === 1 ? 'ding' : 'goed'} by jou lysie gevoeg`, eachStore: 'Dieselfde by elke winkel', without: (things) => `sonder ${things}`,
		seenOn: (day) => `Pryse gesien op ${day}.`, seenFrom: (a, b) => `Pryse gesien van ${a} tot ${b}.`, tap: 'Tik op ’n produk om dit by die winkel te sien.', guess: 'Waar die etiket geen grootte het nie, gebruik ons ’n versigtige skatting.',
		atHome: 'Wat ek by die huis het', ticked: (n) => `${n} gemerk`, fresh: 'Vars, bevrore en droë kos, en blikkieskos', basics: 'Basiese goed, speserye en souse', atHomeNote: 'Ons het gemerk wat die meeste kombuise het. Merk net iets as daar genoeg daarvan is vir die week.',
		week: 'Jou week', money: 'Geld vir hierdie etes', noLimit: 'geen perk', busy: 'Ons werk dit uit…', oneShop: 'Een rit na een winkel. Die plan kies etes wat mekaar se pakke opgebruik, so minder kos gaan verlore.', cant: 'Ons kan nie soveel dae vul nie',
		cantText: (n) => `Nie een van jou winkels het op sy eie alles vir ${plural(n, 'verskillende aandete')} met hierdie filters nie. Verwyder ’n filter of beplan minder dae.`, over: (price) => `Dit is die goedkoopste plan wat ons kon kry, en dit kos steeds ${price} meer as wat jy het. Probeer minder aandetes, of merk wat jy by die huis het.`,
		fits: (n, people, price) => `${plural(n, 'aandete')} vir ${people}: ${price}`, under: (price) => `, ${price} minder as wat jy het`, each: (price) => `Dit is ${price} per persoon per ete.`, alone: (price) => `As jy vir elke ete apart koop, kos dit ${price}.`,
		inOrder: 'Kook hulle in hierdie volgorde', keep: 'Hou', keepLabel: (name) => `Hou ${name}`, swap: 'Ruil', swapLabel: (name) => `Ruil ${name} vir ’n ander ete`, spoils: 'Wat eerste bederf, kom eerste.', freeze: 'Vries die vleis vir later in die week, en haal dit die vorige aand uit.',
		rest: 'Verander die res', another: 'Nog ’n plan', sharePlan: 'Deel hierdie plan', shareWeek: 'Etes vir die week', shared: 'In meer as een ete gebruik', inMeals: (what, n) => `${what}: ${n} etes`, left: 'Wat oorbly', leftLine: (much, what, price, days) => `${much} ${what}, ${price} werd. Gebruik dit binne ${days} dae.`,
		noLeft: 'Byna niks wat bederf nie.', keeps: (things) => `Bly goed tot volgende keer: ${things}.`, buyWeek: 'Wat om vir die week te koop'
	},
	recipes: {
		h1: 'Resepte en wat hulle kos', title: (n) => `${n} Suid-Afrikaanse resepte, en wat hulle kos`, all: 'Alle resepte',
		description: (n, day) => `${n} alledaagse resepte uit Suid-Afrikaanse kombuise, elkeen met die stappe, wat om te koop${day ? ` en wat ’n porsie kos, met pryse gesien tot ${day}` : ' en wat daarin kom'}.`,
		intro: (n, day) => `${n} alledaagse resepte.${day ? ` Die prys is vir die deel wat een porsie gebruik, by die winkel waar die hele ete die goedkoopste is. Pryse gesien tot ${day}.` : ''}`,
		search: 'Soek volgens wat jy het', pageTitle: (name, price) => `${name}: resep${price ? `, ${price} per porsie` : ''}`,
		costs: (serving, till, store, day) => `${serving} per porsie, ${till} by die betaalpunt by ${store}, ${day}.`, about: (time, n, things) => `${time}, vir ${n}. Met ${things} en meer.`,
		serves: (n) => `vir ${n}`, cost: 'Wat dit kos', noPrice: 'Geen winkel wat ons volg, het vandag alles hiervoor nie, so daar is nou nie ’n prys nie.', goesIn: (n) => `Bestanddele vir ${n}`,
		notCounted: 'Sout, peper en water tel ons nie saam nie. Stowe en potte verskil, so neem die tye as ’n riglyn.', next: 'Kook dit', plan: 'Beplan ’n week met hierdie ete', change: 'Vir meer of minder mense',
		changeNote: 'Daar kan jy ook merk wat jy het, jou winkel kies en alles op jou inkopielysie sit.', home: (things, price) => `Nie in hierdie totaal nie, want die meeste kombuise het dit: ${things}. As jy dit alles moet koop, kos dit ${price} meer.`,
		anyone: 'Sonder ’n lojaliteitskaart. Jou tak s’n kan verskil.', more: 'Nog sulke etes', until: (day) => `’n Aanbieding in hierdie pryse eindig op ${day}.`,
		ended: (day) => `’n Aanbieding het op ${day} geëindig. Ons het die nuwe prys nog nie gesien nie, so dit is die beste van die ander pryse.`, upTo: (day) => `tot ${day}`, noneLeft: (day) => `’n Aanbieding het op ${day} geëindig. Ons het die nuwe prys nog nie gesien nie, so daar is nou nie ’n prys nie.`
	},
	scan: {
		title: 'In die winkel: is dit ’n goeie prys?', description: 'Skandeer ’n strepieskode of tik die rakprys en sien dadelik of dit ’n goeie prys is, wat ander winkels vra, en watter pak regtig die goedkoopste is. Werk sonder sein.',
		h1: 'Is dit ’n goeie prys?', what: 'Wat wil jy doen?', views: { scan: 'Skandeer', type: 'Tik prys', compare: 'Vergelyk' }, without: 'Jy kan pakke vergelyk sonder pryse', typePrice: 'Tik die prys', barcode: (code) => `Strepieskode ${code}`, looking: 'Ons soek dit…',
		note: 'Dit is die winkels se aanlyn pryse, met die datum waarop ons dit gesien het. Die rak voor jou kan verskil.',
		lost: {
			unknown: ['Ons ken nie hierdie strepieskode nie', 'Party winkels deel nie hulle s’n nie, en huismerke kort dikwels. Tik die prys en ons vergelyk dit met soortgelyke goed.'],
			shop: ['Hierdie etiket is in die winkel gedruk', 'Dit is vir iets wat hier geweeg is, so geen ander winkel het dieselfde strepieskode nie. Tik die prys per kg en ons vergelyk dit.'],
			wrong: ['Ons kan nie hierdie strepieskode gebruik nie', 'Probeer weer, of tik die prys.'], offline: ['Die lys strepieskodes is nog nie op jou foon nie', 'Maak hierdie bladsy een keer met sein oop, dan is dit gestoor vir volgende keer. Jy kan steeds die prys tik.'],
			gone: ['Ons het nie meer pryse hiervoor nie', 'Die winkels wat ons lees, wys dit nie meer nie. Tik die prys en ons vergelyk dit met soortgelyke goed.']
		},
		trouble: {
			refused: ['Die kamera is vir hierdie webwerf afgeskakel', 'Om dit te verander, maak die kieslys langs die webadres oop, soek die instellings of toestemmings vir hierdie webwerf, en laat die kamera toe. Of gaan daarsonder voort:'], none: ['Ons kry nie ’n kamera nie', 'Gaan daarsonder voort:'],
			busy: ['Die kamera wou nie begin nie', 'Dalk gebruik ’n ander toep dit. Maak daardie toep toe en probeer weer, of gaan daarsonder voort:'], unsupported: ['Hierdie blaaier kan nie die kamera hier gebruik nie', 'Gaan daarsonder voort:']
		},
		sees: 'Wat die kamera sien', asking: 'Jou blaaier vra of ons die kamera mag gebruik…', notYet: 'Nog nie. Hou dit ’n handbreedte weg, kry lig op die strepies, en hou stil.', point: 'Mik na die strepies, enige kant bo', stop: 'Stop die kamera', lightOff: 'Lig af', lightOn: 'Lig aan',
		again: 'Probeer die kamera weer', typeInstead: 'Tik eerder die prys', start: 'Skandeer ’n strepieskode', camera: 'Jou blaaier sal vra of ons die kamera mag gebruik. Ons lees net die strepies. Die prent word nooit gestoor nie en verlaat nooit jou foon nie.',
		photo: 'Gebruik ’n foto van die strepieskode', photoBusy: 'Ons soek die strepies…', photoNothing: 'Ons kon nie ’n strepieskode in daardie foto lees nie. Neem dit van nader, reg van voor, sonder blink kolle op die strepies.', digits: 'Of tik die nommer onder die strepies', find: 'Soek',
		short: 'Dit is te kort. Die meeste strepieskodes het 13 syfers, die kleintjies 8.', bad: 'Ons kan nie hierdie strepieskode gebruik nie. Kyk na elke syfer, ook die kleintjies heel voor en heel agter.',
		levels: { good: 'Goeie prys', normal: 'Gewone prys', better: 'Daar is beter pryse', unknown: 'Ons kan nie sê nie' }, shop: 'In watter winkel is jy?',
		sizeUnknown: 'grootte onbekend', onShelf: (per) => `${per} op hierdie rak.`, lowest: 'Vandag die laagste', seen: (day) => `Gesien ${day}.`, pick: 'Kies jou winkel of tik die prys om te sien of dit goed is.', price: 'Prys op die rak', pricePerKg: 'Prys op die rak, per kg', priceHint: '54,99 of 2 vir R90',
		badPrice: 'Tik ’n prys soos 54,99, of 2 vir R90.', more: (diff, store, price) => `${diff} meer as aanlyn by ${store} (${price}).`, less: (diff, store, price) => `${diff} minder as aanlyn by ${store} (${price}).`,
		online: (store, card, day) => `Die aanlyn prys by ${store}${card ? ` met ${card}` : ''}, gesien ${day}. As die rak iets anders sê, tik dit.`, noPrice: (store) => `Ons het nie ’n prys hiervoor by ${store} nie. Tik wat die rak sê.`,
		forOne: 'vir een', with: (card) => `met ${card}`, manyFor: (n, price) => `${n} vir ${price}`, next: 'Skandeer die volgende een', worth: 'Is die aanbieding die moeite werd?',
		special: { real: 'Die moeite werd: ’n egte besparing', realNotLowest: '’n Egte besparing, maar nie die laagste prys nie', fake: 'Nie ’n egte besparing nie', weak: 'Skaars ’n besparing', lower: 'Nie die moeite werd nie: daar is ’n laer prys', low: '’n Lae prys, maar ons kan nie sê of die aanbieding eg is nie', unsure: 'Ons kan nie sê of hierdie aanbieding eg is nie' },
		was: (price) => `was ${price}`, ends: (day) => `Eindig op ${day}.`, noProof: 'Hier is ’n aanbieding daarvoor, maar sonder sein kan ons nie wys of die aanbieding eg is nie.', others: 'By ander winkels', each: 'By elke winkel', ifMany: (n) => `, elk as jy ${n} koop`,
		someTime: '’n ruk gelede gesien', changed: ', het dalk verander', out: 'uit voorraad', near: (store) => `Goedkoper, ook by ${store}`, away: 'Goedkoper by ander winkels', swaps: 'Goedkoper keuses', unlike: 'Winkels gebruik hierdie strepieskode ook vir ’n ander grootte. Is dit wat jy vashou?', history: 'Prysgeskiedenis en meer',
		whatIsIt: 'Wat is dit?', whatHint: 'wit suiker', kind: 'Soort produk', comparedWith: (what) => `Vergelyk met: ${what}, enige handelsmerk`, dontKnow: 'Ons ken dit nie. Gebruik ’n eenvoudige woord, soos “rys” of “skottelgoedseep”.', priceOnly: 'Prys', priceOnlyHint: '54,99', size: 'Grootte van een pak', multi: 'As jy meer as een moet koop, tik “2 vir R90”.',
		measured: { g: 'Ons vergelyk dit volgens gewig. Tik gram of kilogram, soos 500 g of 2 kg.', ml: 'Ons vergelyk dit volgens volume. Tik milliliter of liter, soos 750 ml of 2 l.', each: 'Ons vergelyk dit volgens getal. Tik hoeveel in die pak is, soos 18.' }, addUnit: 'Voeg g, kg, ml of l by.', likeThis: 'Tik dit soos 2 kg, 750 ml of 6 x 330 ml.', check: 'Kyk na die prys',
		mixed: '“{what}” kan baie verskillende goed wees, so ’n vergelyking volgens prys sal mislei.', mixedSee: 'Sien die pryse', thisShelf: 'Hierdie rak', middle: 'Middelste prys', half: (n, anySize) => `Die helfte van die ${n} pryse wat ons ken, is laer en die helfte is hoër${anySize ? '. Pakke van alle groottes, want min het hierdie een' : ''}`,
		usual: 'Gewone prys', usualOf: (n, day) => `Die middelste van wat ${n} van hulle gewoonlik kos. Sedert ${day} dopgehou`,
		young: 'Die middelste prys is vandag s’n, sonder kaarte en koop-meer-aanbiedings. Ons hou nog nie lank genoeg pryse dop om te sê wat die gewone prys is nie.', seeAll: 'Sien alle pryse', nextTo: 'Vergelyk met die pak langsaan',
		units: 'Dit word nie op dieselfde manier gemeet nie (gewig, volume of getal), so ons kan dit nie vergelyk nie.', take: (n) => `Vat pak ${n}`, noWinner: 'Geen duidelike wenner nie', how: 'Tik die prys en die grootte van elke pak. As jy meer as een moet koop, tik “2 vir R90”.', pack: (n) => `Pak ${n}`, remove: (n) => `Verwyder pak ${n}`, manyHint: '2 vir R90',
		sizeOne: 'Grootte van een', badSize: 'Tik die grootte soos 2 kg, 750 ml, of 9 vir nege rolle.', dearer: (pct) => `${pct}% meer`, low: 'Laagste', third: 'Voeg ’n derde pak by', isGood: (n) => `Is pak ${n} ’n goeie prys?`, restart: 'Begin oor',
		judge: makeJudge(afWords)
	},
	basket: {
		title: 'Die basiese mandjie: watter winkel is die goedkoopste?', description: 'Dieselfde basiese kruideniersware se prys by elke winkel: mieliemeel, brood, melk, eiers, olie en meer. Sien watter winkel die goedkoopste is en hoe kospryse verander.', h1: 'Watter winkel is die goedkoopste vir die basiese goed?',
		intro: 'Ons kyk by elke winkel na dieselfde basiese kruideniersware, volgens ons laaste besoek. Ons tel net goed op wat elke winkel hier verkoop, so die totale is regverdig.', none: 'Nog geen mandjie nie', noneText: 'Ons het meer van die basiese goed by meer winkels nodig voor ’n regverdige totaal moontlik is.',
		totals: 'Totale per winkel', cheaper: '{a} is **{price}** goedkoper as {b} vir hierdie {n} goed.', prices: (day) => `Pryse gesien tot ${day}, omgereken na dieselfde grootte, sonder lojaliteitskaarte.`,
		left: (names) => `Uitgelaat omdat te veel van die basiese goed kort: ${names}.`, missing: (store, n) => `${store} (${n} kort)`, time: 'Hoe die mandjie se prys verander',
		chart: (words) => `Hoe die totaal van die mandjie per winkel verander. ${words}.`, now: (store, price) => `${store}: nou ${price}`, same: (store, day) => `${store}: dieselfde as op ${day}`,
		more: (store, price, day) => `${store}: ${price} meer as op ${day}`, less: (store, price, day) => `${store}: ${price} minder as op ${day}`, days: (n) => `Tot dusver ${plural(n, 'dag', 'dae')} se pryse. ’n Mens sien voedselinflasie eers ná ’n paar maande, so kom kyk weer.`,
		inside: 'Wat in die mandjie is',
		names: {
			'maize-meal': 'Mieliemeel', rice: 'Wit rys', flour: 'Koekmeel', sugar: 'Wit suiker', oil: 'Sonneblomolie', 'bread-white': 'Witbrood', milk: 'Volroommelk', eggs: 'Eiers', chicken: 'Hoenderporsies', mince: 'Beesmaalvleis', 'beans-dry': 'Suikerbone',
			'beans-tin': 'Boontjies in tamatiesous', pilchards: 'Blikkiespilchards', onions: 'Uie', potatoes: 'Aartappels', tomatoes: 'Tamaties', cabbage: 'Kool', bananas: 'Piesangs', apples: 'Appels', tea: 'Teesakkies', coffee: 'Kitskoffie', margarine: 'Margarien',
			'peanut-butter': 'Grondboontjiebotter', maas: 'Maas (amasi)', salt: 'Sout', 'washing-powder': 'Waspoeier'
		},
		basic: 'Item', notIn: 'nie in die totaal nie', noPrice: 'geen', yellow: 'Die laagste prys in elke ry is geel gemerk.',
		weeks: 'Die basiese goed, week vir week', weekOf: (day) => `Week van ${day}`, weekMore: (by) => `${by} meer as die vorige week`, weekLess: (by) => `${by} minder as die vorige week`, weekSame: 'omtrent dieselfde as die vorige week', under1: 'minder as 1%',
		weeksMore: (week, price, by, pct, first) => `In die week van ${week} het die basiese goed ${price} gekos. Dit is ${by} (${pct}) meer as in die week van ${first}.`,
		weeksLess: (week, price, by, pct, first) => `In die week van ${week} het die basiese goed ${price} gekos. Dit is ${by} (${pct}) minder as in die week van ${first}.`,
		weeksSame: (week, price, first) => `In die week van ${week} het die basiese goed ${price} gekos, omtrent dieselfde as in die week van ${first}.`,
		weeksNote: (goods, stores, day, n) => `Elke week dieselfde ${goods} basiese goed, die goedkoopste van elk op die rak, sonder kaarte. Die gemiddelde van ${stores}. Ons hou pryse al sedert ${day} (${n} dae) dop.`
	},
	shrink: {
		title: 'Krimpflasie: minder in die pak vir dieselfde geld', description: 'Pakke wat kleiner geword het terwyl die prys dieselfde gebly of gestyg het, met die ou en nuwe grootte en hoeveel meer jy regtig per kilogram of liter betaal.', h1: 'Pakke wat kleiner geword het',
		intro: 'Hierdie pakke het kleiner geword sedert ons hulle dophou. Ons wys wat dit aan die prys per kilogram of liter doen.', none: 'Nog niks gesien nie',
		since: (day) => `Ons hou pakgroottes al sedert ${day} dop.`, noneText: 'Wanneer ’n pak kleiner word, noem ons dit hier.', from: (day) => `sedert ${day}`, before: 'Voor', now: 'Nou'
	},
	settings: {
		title: 'My winkels en kaarte', description: 'Kies die winkels waar jy kan uitkom en die lojaliteitskaarte wat jy het, sodat elke prys een is wat jy regtig kan betaal. Dit bly net op jou foon.', intro: 'Elke prys en totaal gebruik dit. Dit bly op hierdie foon.', alerts: 'Pryswaarskuwings',
		orLess: (price) => `${price} of minder`, stop: (name) => `Moenie ${name} meer dophou nie`, noAlerts: 'Nog geen nie. Maak ’n produk oop en sê wat jy daarvoor sal betaal.', theme: 'Lig of donker', themes: { auto: 'Soos my foon', light: 'Lig', dark: 'Donker' },
		copy: 'Stoor ’n kopie', copyText: 'Jou lysie, waarskuwings, winkels en kaarte in een lêer. Gebruik dit vir ’n nuwe foon, of voor jy jou blaaier skoonmaak.', save: 'Stoor in ’n lêer', bring: 'Bring terug uit ’n lêer', brought: (n, alerts) => `${items(n)} en ${plural(alerts, 'waarskuwing')} teruggebring`,
		notOurs: 'Dit is nie ’n Trolley Truth-lêer nie', sure: 'Vee jou lysie, waarskuwings, winkels en kaarte van hierdie foon af?', deleted: 'Alles is uitgevee', yes: 'Ja, vee alles uit', keep: 'Hou dit', delete: 'Vee alles op hierdie foon uit'
	},
	about: {
		title: 'Hoe dit werk', description: 'Waar die pryse vandaan kom, hoe ons produkte vergelyk, hoe ons aanbiedings beoordeel, wat ons verkeerd kry, en hoekom ons niks van jou weet nie.', h1: 'Hoe Trolley Truth werk',
		lead: 'Winkels druk die pakprys groot en die prys per liter klein. Ons draai dit om. Dit is gratis, daar is geen advertensies nie, en niemand betaal om boaan te staan nie.', from: 'Waar die pryse vandaan kom',
		fromText: 'Ons lees elke winkel se aanlyn winkel omtrent een keer elke drie dae, stadig en onder ons eie naam, so ’n prys kan ’n paar dae oud wees. Die datum staan altyd daarby. Ons hou ons by elke webwerf se robots.txt, meld nooit aan nie en omseil nooit ’n blokkade nie. Hierdie webwerf stuur nooit iets na ’n winkel nie: jy sien net ons gestoorde kopie.',
		products: (n) => `${n} produkte`, notRead: 'nog nie gelees nie', online: 'Dit is aanlyn pryse. Jou eie tak s’n kan ’n bietjie of baie verskil. By Pick n Pay lees ons die pryse van een tak, en ander takke kan goedkoper of duurder wees. Die betaalpunt is altyd reg; laat weet ons as ons verkeerd is.', compare: 'Hoe ons vergelyk',
		compareText: 'Elke produk kry ’n soort (“volroom vars melk”), ’n handelsmerk en ’n grootte. Twee goed is **dieselfde produk** net as die handelsmerk, soort, geur en grootte almal klop. Vir die prys per liter of kilogram vergelyk ons alles van **dieselfde soort**.',
		unsure: 'As ons nie seker is van die grootte of die soort nie, wys ons die produk, maar noem dit nooit die goedkoopste nie. Lojaliteitspryse tel net vir kaarte wat jy merk, en “2 vir R56” sê altyd dat jy twee moet koop.', judge: 'Hoe ons ’n aanbieding beoordeel',
		since: (day) => `Ons hou pryse al sedert ${day} dop. Ons kan nie weet wat iets voor dit gekos het nie, of hoekom ’n winkel ’n prys verander het nie.`, wrong: 'Wat ons verkeerd kry',
		wrongText: '’n Rekenaar lees duisende produkname, so party groottes en vergelykings sal verkeerd wees. Elke produkbladsy het ’n skakel “Rapporteer ’n fout”. Dit maak ’n vorm op GitHub oop met die besonderhede reeds ingevul. Daarvoor moet jy ’n gratis rekening by GitHub hê. Het jy nie een nie, kan jy die verslag op die produkbladsy kopieer.', privacy: 'Privaatheid',
		privacyText: 'Ons weet nie wie jy is nie. Daar is geen rekeninge, koekies of spoorsnyers nie. Jou lysie, winkels, kaarte en pryswaarskuwings bly net in hierdie blaaier en word nooit na ons gestuur nie. As jy jou blaaier skoonmaak, is dit weg, so [stoor ’n kopie](/settings#backup) as dit vir jou saak maak. As jy ’n lysie deel, is die hele lysie in die skakel self. Wanneer jy ’n strepieskode skandeer, lees jou foon self die strepies: die prent word nie gestoor of gestuur nie. Soos by enige webwerf sien die maatskappy wat hierdie een huisves jou internetadres en watter lêers jy oopmaak, en ’n soektog in die adresbalk is deel daarvan.',
		owner: 'Bestuur jy een van hierdie winkels?', ownerText: 'As jy jou winkel verwyder of iets reggestel wil hê, [maak ’n versoek op GitHub oop](https://github.com/MarthinusBosman/trolley-truth/issues/new?title=Store%20request) en ons sal dit doen. Trolley Truth is nie aan enige winkel verbonde nie; name word net gebruik om te sê waar ’n prys gesien is.',
		code: 'Die kode', codeText: 'Alles is [oop op GitHub](https://github.com/MarthinusBosman/trolley-truth) onder die AGPL-3.0-lisensie. Die lettertipe is Archivo, onder die [SIL Open Font License](/fonts/OFL.txt).'
	}
};
