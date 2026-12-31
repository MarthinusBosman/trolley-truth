/**
 * Every English word on the screen. This file sets the shape: another language has the same names, so `bun run check` fails when one is missing.
 * How to add a string or a language: README.md in this folder.
 * `{name}` in a text is filled in by <Rich values={...}>; `**bold**` and `[link](/address)` work there too.
 */
import type { Care } from '@tt/shared/meals/care';
import type { Bigger } from '@tt/shared/meals/more';
import { minutes, type CookWords } from '@tt/shared/meals/text';
import type { Recipe, RecipeText } from '@tt/shared/meals/types';
import { ENGLISH } from '@tt/shared/shelf/say';
import { plural } from './plural.ts';

/** "per litre" at the start of a sentence. */
const cap = (s: string) => s[0]!.toUpperCase() + s.slice(1);

/** The part the search worker needs too. A constant of its own, so that the worker does not get every text of every page. */
export const enWords = {
	/** Used by i18n/format.ts for every amount, day and size. */
	format: { decimal: '.', months: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], longMonths: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] },
	units: {
		'per litre': 'per litre', 'per kg': 'per kg', 'per 100 ml': 'per 100 ml', 'per 100 g': 'per 100 g', 'per item': 'per item', 'per roll': 'per roll', 'per egg': 'per egg', 'per nappy': 'per nappy', 'per bag': 'per bag',
		'per wash': 'per wash', 'per tablet': 'per tablet', 'per wipe': 'per wipe', 'per metre': 'per metre'
	},
	size: { one: 'one', packOf: (n: string) => `pack of ${n}`, for: (size: string) => `for ${size}`, forPack: (size: string) => `for a ${size}`, unknown: 'size not known', Unknown: 'Size not known' },
	aisles: {
		'Dairy & eggs': 'Dairy & eggs', 'Fruit & vegetables': 'Fruit & vegetables', 'Meat, chicken & fish': 'Meat, chicken & fish', Frozen: 'Frozen', 'Deli & ready meals': 'Deli & ready meals', Bakery: 'Bakery',
		'Breakfast & spreads': 'Breakfast & spreads', 'Food cupboard': 'Food cupboard', 'Oils, sauces & spices': 'Oils, sauces & spices', 'Snacks & sweets': 'Snacks & sweets', 'Cold drinks': 'Cold drinks', 'Tea & coffee': 'Tea & coffee',
		Health: 'Health', Baby: 'Baby', 'Household & paper': 'Household & paper', Toiletries: 'Toiletries', 'Cleaning & laundry': 'Cleaning & laundry', Pets: 'Pets', Other: 'Other'
	},
	/** Words the search makes. */
	engine: {
		product: 'Product', size: 'Size', brand: 'Brand', store: 'Store', anySize: 'Any size', anyBrand: 'Any brand', thisBrand: 'This brand', from: (price: string) => `from ${price}`, took: (size: string | null) => `we took ${size ?? 'any size'}`, notStated: (what: string) => `${what} not stated`,
		/** Offered when a search finds nothing at all. The search must understand them. */
		popular: ['milk', 'bread', 'eggs', 'rice', 'chicken'],
		/** Shorter names for the choices under a vague word on the list (shared/vague.ts). The others have the name of their kind. */
		choices: {
			naartjies: 'Naartjies', spinach: 'Spinach', lettuce: 'Lettuce', 'salad-prepared': 'Ready-made salad', sosaties: 'Sosaties', burgers: 'Burger patties', chips: 'Chips', 'jelly-sweets': 'Jelly sweets', 'cake-ready': 'Cake', 'custard-ready': 'Custard',
			'dessert-mix': 'Jelly or instant pudding', 'tarts-puddings': 'Tart or pudding', 'cereal-bar': 'Snack bars', 'soft-drink': 'Other fizzy cooldrink', 'juice-concentrate': 'Squash', 'tomato-sauce': 'Tomato sauce', 'chilli-sauce': 'Chilli or peri-peri sauce',
			'braai-sauce': 'Braai sauce', 'pasta-sauce': 'Pasta sauce', 'soy-sauce@kind=soy': 'Soy sauce', jam: 'Jam', 'spread-sweet': 'Chocolate or sweet spread', 'soup-powder': 'Packet soup', 'soup-fresh': 'Fresh soup', 'baking-powder@kind=baking-powder': 'Baking powder', 'beans-dried@beans=sugar': 'Sugar beans', bread: 'Bread',
			'baking-extras': 'Icing and decorations', charcoal: 'Charcoal, briquettes or wood', 'spice-braai': 'Braai spice', rolls: 'Bread rolls', viennas: 'Viennas', pies: 'Pies', 'toilet-cleaner@kind=liquid': 'Toilet cleaner', 'sponges-scourers': 'Sponges and scourers',
			'washing-liquid': 'Washing liquid', 'stain-remover': 'Stain remover', 'body-lotion': 'Body lotion', shaving: 'Razors and blades', 'hair-oil': 'Hair food and oil', 'hair-styling': 'Hair gel and spray', 'baby-food': 'Baby food', 'nappy-cream': 'Bum cream',
			'pain-tablets': 'Pain and fever medicine', 'flu-remedy': 'Cold and flu medicine', 'cough-syrup': 'Cough medicine', antacid: 'Heartburn medicine', 'stomach@for=diarrhoea': 'Diarrhoea medicine', 'plasters@kind=plasters': 'Plasters',
			'nuts@nut=peanuts': 'Peanuts', 'nuts@nut=mixed': 'Mixed nuts', 'nuts@nut=cashews': 'Cashews', 'nuts@nut=almonds': 'Almonds', 'nuts@nut=pecans': 'Pecan nuts', 'nuts@nut=macadamias': 'Macadamias'
		} as Record<string, string>
	}
};

export const en = {
	...enWords,
	name: 'English', html: 'en-ZA', og: 'en_ZA',
	nav: {
		skip: 'Skip to the page', main: 'Main', more: 'More', close: 'Close', prices: 'Prices', specials: 'Specials', list: 'My list', meals: 'Meals', scan: 'Scan in the shop', basics: 'Basics', stores: 'Stores and cards', allStores: (n: number) => `All ${n} stores`, myStores: (n: number) => plural(n, 'store'),
		find: 'Find a price', how: 'How it works', shrink: 'Shrinking packs', privacy: 'Privacy', source: 'Source code', all: 'All pages', groceries: 'Cheapest groceries', compare: 'Stores compared', language: 'Language', demo: 'Demo with made-up products and prices.'
	},
	/** Pages made in advance: /prices, /compare and their Afrikaans twins. `day` is written out: "23 December 2026". */
	pages: {
		groceriesTitle: (day: string) => `Cheapest groceries, store by store, ${day}`, groceriesH1: 'Cheapest groceries, store by store',
		groceriesDescription: (n: number, day: string) => `The lowest price per litre, kilogram or item for ${n} everyday groceries at South African stores, seen up to ${day}. Tap one for the best price at each store.`,
		groceriesIntro: (day: string) => `The lowest price per litre, kilogram or item that we saw up to ${day}, over all brands and sizes. Tap a name for the best price at each store.`,
		item: 'Grocery', store: 'Store',
		/** `n` stores that sell it: we don't read every store in the country. */
		title: (name: string, n: number, day: string) => `Cheapest ${name} at ${n} SA stores, ${day}`, h1: (name: string, n: number) => `Cheapest ${name} at ${n} SA stores`,
		/** When too few prices are left to compare. */ h1Few: (name: string) => `Prices of ${name}`,
		description: (price: string, unit: string, store: string, until: string, product: string, n: number, day: string) => `${price} ${unit} at ${store}${until ? ` until ${until}` : ''}: ${product}. We compared ${n} products up to ${day}. See the best price at each store and per pack size.`,
		intro: (n: number, stores: number, day: string) => `We compared ${plural(n, 'product')} in ${plural(stores, 'store')}. Prices seen up to ${day}.`,
		best: (unit: string) => `Best price ${unit}`, middle: (price: string, unit: string) => `Half of all the products we compared cost ${price} ${unit} or more.`,
		perStore: 'The best price at each store', product: 'Product', pay: 'You pay', unit: 'Unit price', buy: (n: number) => `each, if you buy ${n}`, special: 'on special', until: (day: string) => `special until ${day}`,
		/** On a page of an earlier day, once a special on it is over. */
		ended: (day: string) => `A special on this page ended on ${day}. We have not seen the new price yet, so here are the best of the other prices.`,
		pairUntil: (day: string) => `This count holds until ${day}, when specials end.`,
		pairEnded: (day: string) => `Specials on this page ended on ${day}. We left those prices out and counted again.`, pairTooFew: (day: string) => `Specials ended on ${day}, and too few prices are left to compare these two stores on this page.`,
		tooFew: (day: string) => `Specials ended on ${day}, and too few prices are left to compare fairly on this page. Look for newer prices:`,
		sizes: 'Does a bigger pack cost less?', sizeYes: (big: string, small: string, pct: number, unit: string) => `Yes. ${cap(unit)}, the best price for ${big} is the lowest of all sizes, and ${pct}% lower than for ${small}.`,
		sizeNo: (small: string, big: string, pct: number, unit: string) => `No. ${cap(unit)}, the best price for ${small} is the lowest of all sizes. For ${big} you pay ${pct}% more.`,
		sizeMiddle: (best: string, big: string, pct: number, unit: string) => `Not always. ${cap(unit)}, the best price for ${best} is the lowest of all sizes. For ${big} you pay ${pct}% more.`,
		sizeSame: (unit: string) => `Not really. ${cap(unit)}, the best prices for the biggest and the cheapest size are about the same.`, size: 'Pack size',
		top: 'The ten cheapest', all: (n: number) => `Compare all ${n} with your own stores and cards`, noVat: 'There is no VAT on this.',
		note: 'These are online prices that anyone pays, without a loyalty card. Your branch can differ, so check the shelf. [How we compare](/about).', more: (aisle: string) => `More: ${aisle}`, other: 'Look up something else', search: 'Search', everything: 'All everyday groceries',
		compareTitle: (day: string) => `South African stores compared: which is cheaper? ${day}`, compareH1: 'Which store is cheaper?',
		compareDescription: (day: string) => `The same products at two stores, side by side: how often each one is cheaper, by how much, and in which aisles. Prices up to ${day}.`,
		compareIntro: (day: string) => `We take the products that two stores both sell, with the same brand and size, and count who is cheaper. Prices seen up to ${day}.`,
		pairTitle: (a: string, b: string, day: string) => `${a} vs ${b}: prices compared, ${day}`, pairH1: (a: string, b: string) => `${a} or ${b}: which is cheaper?`,
		pairDescription: (a: string, b: string, shared: string, x: string, y: string, day: string) => `Of ${shared} products that both sell, ${a} is cheaper for ${x} and ${b} for ${y}. Per aisle and per everyday item, with prices up to ${day}.`,
		moreOften: (a: string) => `${a} is cheaper more often`, close: 'It is close', split: (a: string, b: string) => `${a} for the same products, ${b} for the cheapest basics`, counted: (same: number) => `{a} and {b} both sell **{shared}** of the same products. {a} is cheaper for **{x}** of them, {b} for **{y}**${same ? `, and **{same}** ${same === 1 ? 'costs' : 'cost'} the same` : ''}.`,
		gap: (pct: number) => `When the price is not the same, the difference is usually about ${pct}%.`, basket: 'A basket of {n} basics, any brand, costs **{x}** at {a} and **{y}** at {b}. [What is in it](/basket)', sameCompany: 'Checkers and Shoprite belong to the same company, but their prices are not the same.',
		aisles: 'Who is cheaper in which aisle?', aisle: 'Aisle', both: 'Same products', cheaperAt: (store: string) => `${store} cheaper`, same: 'Same price', everyday: 'Everyday groceries: the best price at each', everydayNote: 'Any brand and size, per litre, kilogram or item. The lower price is marked in yellow.',
		pairNote: 'Specials count, loyalty cards do not. We read each store on its own day: {days}. These are online prices; your branch can differ. [How we compare](/about).', pairLine: (a: string, x: string, b: string, y: string) => `${a} cheaper for ${x}, ${b} for ${y}`
	},
	error: {
		notFound: 'Page not found', wrong: 'Something went wrong', empty: 'That shelf is empty', emptyText: 'There is no page at this address. It may have moved, or the link is broken.', wrongText: 'Try again in a moment. Your list is safe on this phone.',
		search: 'Search prices'
	},
	stores: { aCard: 'a store card', card: (name: string) => (/card$/i.test(name) ? name : `${name} card`) },
	needs: { buy: (n: number) => `when you buy ${n}`, card: (card: string) => `with ${card}` },
	home: {
		title: 'Trolley Truth: what groceries really cost', titleFor: (q: string) => `${q}: best price today`,
		description: 'Type “full cream milk” and see the lowest price per litre at South African stores, with loyalty cards and multi-buys counted in. Free, no adverts, no account.',
		/** Runs on into the search box below it. */
		h1: 'Who has the cheapest…', ask: 'What do you want the best price for?', placeholder: 'milk, bread, nappies', clear: 'Clear the search', scan: 'Scan a barcode',
		what: (n: number) => `We compare ${n} stores by the price per litre, kilogram or item. Free, no adverts, no account.`,
		products: (n: number) => plural(n, 'product'), nothing: 'Nothing found', spoken: (found: string, unit: string, price: string, store: string) => `${found}. Best price ${unit}: ${price} at ${store}`,
		broken: 'That search did not work', brokenText: 'Please try other words. If it keeps happening, tell us on GitHub.',
		/** `mb` is how much the first visit downloads; null when we don't know. */
		getting: (mb: string | null) => `Getting today’s prices${mb ? ` (${mb} MB)` : ''}. After this it is quick, and it works without signal.`, slow: 'Still coming in. Your connection is slow, but it will get there.',
		otherSize: (size: string) => `Nobody has ${size} right now. This is the best price in other sizes.`, best: (unit: string) => `Best price ${unit}`,
		with: (q: string) => `Products with “${q}”`, rest: (n: number) => `${n} more`, only: 'That is the only one we found.', byShelf: 'lowest shelf price first', byUnit: (unit: string) => `cheapest ${unit} first`, byKind: 'sorted by kind', noSizes: 'sizes not known',
		more: (n: number) => `Show more (${n} left)`, change: 'Change stores', onlyMine: (n: number) => `Only prices from your ${plural(n, 'store')}.`, fromAll: (n: number) => `Prices from all ${n} stores.`,
		pick: 'Pick my stores', pickWhy: 'Tell us which stores you can get to and which loyalty cards you have. Then every price is one you can pay.', done: 'Done',
		nothingFor: (q: string) => `Nothing found for “${q}”`, narrow: 'Your filters may be too narrow.', clearFilters: 'Clear filters',
		spelling: 'Check the spelling, or use a plainer word: “milk” instead of a brand name.', onlyIn: (n: number) => `You are only looking in ${plural(n, 'store')}.`, allStores: 'Look in all stores',
		/** For a word like "fruit": buttons with a kind and its best price come after this. */
		which: 'Which one?', many: 'That can be quite different things. Best price for each:', spokenAsk: (names: string) => `Which one? ${names}`,
		oneThing: 'One thing at a time, please', whichFirst: 'Which one first?', missing: (words: string) => `Nothing here matches “${words}”. This is the closest we have.`,
		forCount: (price: string, n: number) => `${price} for ${n}`, withCard: 'With the **{card}** it is cheaper, {price} at {store}{buy}:', haveCard: 'Have the card? [Tick it](/settings).'
	},
	/** The yellow ticket and the other stores under it. */
	answer: { today: (what: string) => `${what}, cheapest today`, rest: 'At the other stores', more: (price: string) => `${price} more`, same: 'about the same', none: (stores: string) => `Nothing to compare at ${stores}.`, dear: (stores: string) => `More than twice this price at ${stores}.`, small: 'For one small pack:', bulk: 'Cheaper in a big pack:', near: 'Almost the same size, and cheaper:' },
	filters: { group: 'Filters', shelf: 'Lowest shelf price first', clear: 'Clear filters', find: (what: string) => `Find a ${what}`, none: (what: string, text: string) => `No ${what} with “${text}”.` },
	row: { andMore: (n: number) => `and ${n} more`, out: 'Out of stock', older: 'Older price', at: 'at', each: 'each', seen: (day: string) => `seen ${day}`, also: (words: string) => `Another shop’s title says “${words}”.` },
	add: {
		many: (name: string, n: number) => `${name}: ${n} on your list`, one: (name: string) => `${name} is on your list`, see: 'See list', have: (n: number) => `On your list (${n}). Add one more`, add: 'Add to my list',
		haveLabel: (name: string, n: number) => `${name}: ${n} on your list, add one more`, addLabel: (name: string) => `Add ${name} to my list`
	},
	note: {
		seen: (age: number, day: string) => `Prices seen ${age === 0 ? 'today' : age === 1 ? 'yesterday' : `${age} days ago`}, ${day}.`, looking: 'Looking for newer prices…', offline: 'You are offline, so these are the prices saved on this phone.',
		since: (day: string) => `We have watched prices since ${day}.`, old: (n: number, day: string) => `These prices are ${n} days old (from ${day}). Check the shelf before you count on them.`, lookingLong: 'Looking for newer prices…', look: 'Look for newer prices',
		oldPage: (day: string) => `You are offline. This page was saved on ${day}; prices may have changed since.`, offlineDay: (day: string) => `You are offline. These are the prices of ${day}, saved on this phone.`
	},
	/** Next to a store when its prices are late or its list came in short. The normal wait of up to four days says nothing. */
	fresh: {
		span: (from: string, to: string) => `Prices seen from ${from} to ${to}.`, late: (stores: string) => `Not read lately: ${stores}.`,
		read: (day: string, stores: string) => `${day}: we read ${stores}.`, all: 'Every store was read in the last four days.',
		old: (day: string) => `We have not been able to read this store since ${day}, so its prices may have changed.`, never: 'We have not managed to read this store yet.',
		nothing: (tried: string, day: string) => `We tried again on ${tried}, but could not read this store. Its prices are from ${day}.`,
		part: (day: string) => `On ${day} we did not get its whole list. A product we missed shows an older price and is never called the cheapest.`,
		/** Next to "Price not known", or to the normal price with `normal` after it. */ ended: (day: string) => `Special ended on ${day}.`, normal: 'This was the normal price during the special.', unknown: 'Price not known',
		noNew: (stores: string) => `We have not seen a new price at ${stores} yet.`, noNewHere: 'No new price here yet:',
		endedAt: (day: string, store: string) => `The special at ${store} ended on ${day}. We have not seen the new price yet.`,
		gone: (day: string) => `not in the list we got on ${day}`,
		/** A sentence of its own. */ held: (day: string) => `On ${day} the store gave a very different price. We show it once we have seen it a second time.`, leftOut: (stores: string) => `Not read lately, so left out: ${stores}.`,
		/** Under prices that Pick n Pay is part of; see branch.ts. */ oneBranch: 'Pick n Pay: prices of one branch.'
	},
	failed: {
		prices: 'We could not load the prices', product: 'We could not load the product', specials: 'We could not load the specials', basket: 'We could not load the basket', meals: 'We could not load the meals', list: 'We could not load the list', stores: 'We could not load the stores',
		wrong: 'Something went wrong on the way here. Nothing on your phone is lost.', offline: 'You are offline and this part is not saved on your phone yet.', again: 'Try again'
	},
	picker: { stores: 'My stores', cards: 'My cards' },
	front: {
		hit: '**{name}** is {price} at {store}. You asked for {below} or less.', often: 'You often buy', everyday: 'Everyday things today', groceries: 'All everyday groceries', list: (n: number) => `${plural(n, 'thing')} on your list`, listGo: 'See where it is cheapest',
		real: 'Specials that are real', usually: (price: string) => `usually ${price}`, traps: 'On special, but not the best price', another: 'Check another special', drops: 'Biggest price drops', was: (price: string) => `was ${price}`,
		staples: {
			'full cream milk': 'Full cream milk', eggs: 'Eggs', 'brown bread': 'Brown bread', 'maize meal': 'Maize meal', 'white rice': 'White rice', 'white sugar': 'White sugar', 'sunflower oil': 'Sunflower oil', 'chicken breasts': 'Chicken breasts',
			potatoes: 'Potatoes', 'toilet paper': 'Toilet paper'
		} as Record<string, string>
	},
	verdicts: {
		genuine: { name: 'Real saving', help: 'At least 5% under the usual price of up to 60 days before it.' }, fake: { name: 'No real saving', help: 'You pay about the same as before, or more. Sometimes the price went up first and then came back down.' },
		weak: { name: 'Tiny saving', help: 'Cheaper than before, but by less than 5%.' }, beaten: { name: 'Cheaper elsewhere', help: 'Another store’s normal price is lower right now.' },
		watching: { name: 'Still checking', help: 'Without a special it cost about the same (less than 5% more), or less. If this special lasts longer than 60 days, we call this the normal price.' },
		/** Not in the data: "watching" where no answer comes while the special lasts (lib/verdict.ts). No "yet" and no "still" here. */
		none: { name: 'No verdict', help: 'We can’t say whether you save. We have too few prices from before the special (we usually need 21 days), they point both ways, or it has been on for more than 60 days.' }
	},
	/** The sentences that come with the prices (why a special is real, whether to wait). They are made in English; see evidence.af.ts. */
	evidence: (sentence: string): string => sentence,
	chart: { oneDay: (day: string) => `One day of prices so far, ${day}. This becomes a line chart as we keep watching.`, usual: (price: string, store: string) => `The dotted line is the usual price${store ? ` at ${store}` : ''}, ${price}.` },
	stepper: { group: (name: string) => `How many ${name}`, less: 'One less', more: 'One more' },
	product: {
		title: 'Product prices', titleFor: (name: string) => `${name}: price per store`, description: 'One product, every store: today’s price, the price history and whether the special is real.',
		descriptionFor: (name: string, price: string, store: string) => `${name} from ${price} at ${store}. Price per store, price history and whether the special is real.`,
		missing: 'We can’t find this product', missingText: 'Stores stop selling things, and then we drop them too. Search for something like it instead.', noVat: 'no VAT on this', compareAll: (kind: string) => `Compare all ${kind}`, share: 'Share this product', copied: 'Link copied',
		perStore: 'Price per store', normally: (price: string) => `normally ${price}`, changed: 'may have changed', ends: (day: string) => `special ends ${day}`, ended: (day: string) => `special ended ${day}`, seeAt: (store: string) => `See it at ${store}`,
		elsewhere: (n: number) => `Also at ${plural(n, 'store')} you did not pick.`, notMine: 'Not at your stores', sells: (stores: string, n: number) => `${stores} ${n === 1 ? 'sells' : 'sell'} it.`, changeMine: 'Change my stores',
		real: 'Is the special real?', history: 'Price history', historyLabel: (words: string) => `Price history. ${words}.`, historyOf: (store: string, now: string, low: string, high: string) => `${store}: now ${now}, lowest ${low}, highest ${high}`,
		/** Only once it has been watched for 21 days. */
		lowest: (price: string, store: string, day: string, n: number) => `${price} at ${store} is the lowest price for one that we have seen at your stores since ${day} (${n} days).`,
		lowestAgain: (price: string, store: string, day: string, n: number) => `${price} at ${store} is as low as we have seen it at your stores since ${day} (${n} days).`,
		buy: 'Buy now.', wait: 'Wait if you can.', either: 'No rush either way.', swaps: 'Cheaper swaps', otherVariant: 'Not the same flavour or kind', less: (pct: number) => `${pct}% less`,
		alert: 'Tell me when it is cheaper', alertSet: 'You will see it on the front page when it is **{price}** or less.', stop: 'Stop watching', price: 'Price, in rand', watch: 'Watch', alertNote: 'We check when you open this app. We can’t send messages, because we don’t know who you are.',
		typePrice: 'Type a price, for example 25 or 24.99', already: (price: string) => `It is already ${price}. We will keep watching.`, willTell: (price: string) => `We will tell you when it is ${price} or less`, report: 'Report a mistake',
		reportNote: 'The form is on GitHub, where you need a free account. No account? Copy the report, add what is wrong and ask someone who has one to post it.', copyReport: 'Copy the report', reportCopied: 'Report copied. Add what is wrong before you send it.', copyYourself: 'Your browser would not copy it. Select the text here and copy it yourself.'
	},
	/** Is it a good price today? `what` is a kind: "full cream fresh milk". */
	standing: {
		title: 'Is it a good price today?', best: (of: number, what: string, unit: string) => `Yes. Of ${of} packs of ${what} at your stores, none costs less ${unit}.`, good: (n: number, of: number, what: string, unit: string) => `Yes. Of ${of} packs of ${what} at your stores, only ${n} cost${n === 1 ? 's' : ''} less ${unit}.`,
		mid: (n: number, of: number, what: string, unit: string) => `Of ${of} packs of ${what} at your stores, ${n} cost${n === 1 ? 's' : ''} less ${unit}.`, poor: (n: number, of: number, what: string, unit: string) => `Not really. Of ${of} packs of ${what} at your stores, ${n} cost less ${unit}.`, cheapest: (unit: string) => `Cheapest ${unit}:`,
		firstDay: (day: string) => `We saw this price for the first time on ${day}. A price chart comes here as we keep watching.`
	},
	list: {
		title: 'My shopping list', description: 'Write a list the way you talk (“milk 2l x3”), see which store is cheapest for the whole list, and tick it off in the store, even without signal.',
		views: { where: 'Where to shop', shop: 'In the store' }, damaged: 'That list link is damaged. Ask for it again.', removed: (name: string) => `${name} removed`, undo: 'Undo',
		shareTitle: 'Shopping list', shareText: (items: string) => `Shopping list:\n${items}`, copied: 'Link copied. Anyone with it can see this list.', notCopied: 'Your browser would not copy the link',
		shared: 'Someone shared a list with you', andMore: (n: number) => ` and ${n} more`, addToMine: 'Add to my list', use: 'Use this list', replace: 'Replace my list', no: 'No thanks',
		h1: 'My list', notSaved: 'Your browser will not save this list (private window or full storage). Share it to yourself before you close the page.', notAt: 'Not at {here}. **{price}** at {store}', lower: 'It costs less at {store}: **{price}**', inTrolley: 'In the trolley', allPrices: 'All prices', takeOff: 'Remove', noVat: 'no VAT', noPlain: 'No plain one here, only this kind.', aNote: 'A note. We have no price for it.', which: 'Which one? Then we can price it.', keepNote: 'Keep it as a note', kept: (name: string) => `${name} stays on your list as a note`, chose: (name: string) => `${name} is on your list`, nowhere: 'None of your stores has it now.',
		anyBrand: 'Any brand', remove: (name: string) => `Remove ${name}`, whatsapp: 'Send on WhatsApp', share: 'Share', clear: 'Clear the list',
		cheapestFor: (have: number, all: number) => (all === 1 && have === 1 ? 'Cheapest store for this' : have === all ? `Cheapest for all ${plural(all, 'thing')}` : `Cheapest for ${have} of ${plural(all, 'thing')}`), shop: 'Shop', goOn: 'Go on',
		getting: 'Getting today’s prices…', working: 'Adding up your list at every store…',
		/** After a step that can be taken back. */
		was: { shop: (n: number) => `Shopping done. ${plural(n, 'thing')} left your list.`, replace: () => 'Your old list was replaced.', clear: () => 'Your list was cleared.' } as Record<'shop' | 'replace' | 'clear', (n: number) => string>,
		how: 'Write it the way you say it', howText: '“milk 2l x3” finds any brand of milk. “brown bread, eggs, sugar” adds all three. For one exact product, pick it from the suggestions. Your list stays on this phone.', basics: 'Start with the basics', bring: 'Bring back a saved list',
		again: 'Buy again', needPrices: 'We need prices for this, and they could not be loaded. Your list is safe.', count: (n: number) => `${plural(n, 'item')} on your list`
	},
	quick: { add: 'Add', label: 'Add to your list', placeholder: 'milk 2l x3', suggestions: 'Suggestions', added: (name: string) => `${name} added`, addedMany: (n: number) => `${plural(n, 'thing')} added`, asNote: (name: string) => `${name} added as a note, we have no price for it`, which: (name: string) => `${name} added. Choose which one on your list.` },
	where: {
		extra: (things: string, store: string) => ` It also gets you ${things}, which ${store} does not have.`, yes: (price: string) => `Yes, a second stop saves you ${price}`,
		yesText: (a: string, b: string, saving: string, trip: string) => `Shopping at both ${a} and ${b} is ${saving} cheaper, and the extra trip costs ${trip}.`, whole: 'A second stop gets you the whole list',
		wholeText: (saving: string, trip: string) => `It saves ${saving} on what both have, and the extra trip costs ${trip}.`, no: 'No, one store is enough',
		noText: (a: string, b: string, saving: string, trip: string) => `Going to both ${a} and ${b} saves only ${saving}, and the extra trip costs you ${trip}.`,
		notHere: 'Not here:', closest: (name: string, price: string) => `Closest: ${name}, ${price}`, notInTotal: '(not in the total)', none: 'No prices for this list yet', noneText: 'None of your stores has these items. Try plainer words, or add more stores under [My stores](/settings).',
		oneStop: 'Cheapest in one stop', what: 'What to buy', forSome: (price: string, have: number, all: number) => (have === all ? `${price} for everything` : `${price} for ${have} of ${all}`), few: (n: number) => (n === 1 ? '1 store has less than half of your list' : `${n} stores have less than half of your list`),
		more: (price: string) => `${price} more`, aboutMore: (price: string) => `about ${price} more`, same: 'costs the same', aboutSame: 'about the same', shopAt: (store: string) => `Shop this list at ${store}`, nowhere: 'None of your stores has', over: 'No price right now', overHere: (day: string) => `Special ended on ${day}, price not known:`,
		closestAt: (name: string, store: string) => `, closest is ${name} at ${store}`, worth: 'Is a second stop worth it?', split: (price: string) => `What to buy where, ${price} in all`, best: 'No, one store has the best of everything',
		choose: 'Still to choose', chooseText: (names: string) => `Not in any total yet: ${names}. Choose which one on your list.`,
		costs: 'An extra stop costs me R', costsLabel: 'Cost of an extra stop in rand', costsNote: 'Petrol and your time. Change it to what it is worth to you.', missing: (n: number, names: string) => `${n === 1 ? 'Not here' : `${n} not here`}${names ? `: ${names}` : ''}`,
		ranked: 'If a store does not have something, we add the highest price from another store for it. So a store does not look cheap just because it has less.'
	},
	shop: {
		hide: 'Hide ticked', allIn: 'Everything on your list is ticked.', at: 'I am at', notePrice: 'Note, no price', which: 'Which one? No price yet', notSeen: 'We don’t see it here', inTrolley: (n: number, all: number) => `in the trolley, ${n} of ${all}.`,
		toGo: (price: string) => `${price} to go.`, done: 'Finish'
	},
	specials: {
		title: 'Specials: which ones are real', description: 'Every special we can find, ranked by what you really save. Real savings, tiny ones and specials that save you nothing, each with the evidence.', h1: 'Is that special any good?', lead: 'We compare each special with the other stores, and with the price before it started.',
		young: (day: string) => `The second part needs 21 days of prices, and we started on ${day}.`, early: (day: string) => `Some specials say “No verdict”: they were already running when we started on ${day}, we have too few clear prices from before them, or they have been on for more than 60 days.`, find: 'Find a special', show: 'Show', all: 'All', store: 'Store', allStores: 'All my stores', aisle: 'Aisle', allAisles: 'All aisles',
		/** `more`: a name was typed and smaller specials with it follow under this list. Never a bare number: this file has the biggest ones only. */
		count: (n: number, more: boolean) => (more ? `${plural(n, 'big special')}, more below` : `${plural(n, 'special')} on this page${n === 1 ? '' : ', the biggest ones'}`), ends: (day: string) => `ends ${day}`, off: (pct: number) => `${pct}% off`, claims: (pct: number) => `${pct}% off, says the store`, sign: (price: string) => `sign says “was ${price}”`, need: (card: string) => `You need the ${card}`,
		more: (n: number) => `Show more (${n} left)`, none: 'No specials like that today', noneText: 'It may be sold without a special. Search all prices to see who is cheapest.', search: 'Search all prices', showAll: 'Show all specials',
		on: 'On special today', alsoOn: 'Also on special', open: 'Open one to see whether it is a good price, with and without a card.'
	},
	/** /meals. The recipes themselves are in shared/meals/recipes, every text in both languages; `recipe` picks the right one. */
	meals: {
		title: 'What can we cook, and what will it cost?', planTitle: 'Suppers for the week', description: 'Weekday recipes from South African kitchens, priced from the latest shelf prices: what a serving costs, what you pay at the till, and a week of suppers for your money.',
		h1: 'What can we cook tonight?', lead: 'Every meal has two prices: what one serving uses, and what you pay at the till, because stores sell whole packs.', planLead: 'Say how much money you have and for how many people. You get the meals, one shopping list and the total at the till.', recipe: (r: Recipe): RecipeText => r, allRecipes: 'All recipes on one page',
		/** Ingredients by key, and spoons; null: as they are in the recipes. */
		cook: null as CookWords | null,
		gone: 'We don’t have that meal, or no store has everything for it now.', meals: 'Meals', plan: 'Plan my week', all: 'All meals', minutes,
		filters: 'Only show', filter: { cheap: 'Under R20 a serving', quick: '30 minutes', veg: 'No meat or fish', nopork: 'No pork', few: '6 things to buy or fewer' },
		noporkNote: '“No pork” leaves out pork and things that often contain it, such as wors, viennas and polony. It does not mean halaal certified: look for the mark on the pack.', vegNote: 'These meals use no meat, fish or meat stock. Some use eggs, milk or cheese.',
		find: 'What do you have? Try mince cabbage', findLabel: 'Find a meal by name or ingredient', kind: 'Kind of meal', kinds: { supper: 'Suppers and soups', lunchbox: 'Lunchbox', breakfast: 'Breakfast', side: 'Sides and braai', all: 'Everything' },
		order: 'Order', orders: { serving: 'Cheapest serving', till: 'Least to pay now', time: 'Quickest', protein: 'Most protein for the money' }, count: (n: number) => plural(n, 'meal'), soak: 'soak the night before', toBuy: (n: number) => (n ? `${plural(n, 'thing')} to buy` : 'you have it all'),
		aServing: 'a serving', atTill: '**{price}** at the till, {store}', proteinFor: (g: number) => `about ${g} g protein for R10`, noStore: 'None of your stores has everything for this.', more: (n: number) => `Show more (${n} left)`,
		none: 'No meals like that', noneText: 'Take a filter away, or search for one ingredient.', showAll: 'Show all meals', people: 'People', stepPeople: 'people', stepSuppers: 'suppers', suppers: 'Suppers',
		// One meal
		ahead: 'start the night before', veg: 'no meat or fish', shareText: (name: string) => `${name}: the recipe, and what it costs`, partUsed: 'That is for the part you use.', whole: (store: string, price: string) => `At ${store} you pay ${price} for whole packs.`, haveAll: 'You have everything already.',
		noPrice: 'None of your stores has everything for this, so we can’t give one price.', goesIn: 'What goes in', tick: 'Tick what you have. We already ticked what most kitchens have; salt, pepper and water are not counted.', steps: 'What to do', dayBefore: 'The day before:', safe: 'Eat it safely',
		care: {
			done: 'Chicken, mince, wors and pork are done when no pink is left, also at the bone. With a meat thermometer you know for sure: 74 °C in the thickest part. Wash your hands, knife and board after raw meat.',
			beans: 'Half-cooked dried beans can make you ill. Boil them hard on the stove for 10 minutes first, even if they go into a slow cooker or hot box after that.',
			cured: 'Ham, polony and viennas can carry listeria. Pregnant women, people over 65 and anyone with weak immunity should eat them only when steaming hot (70 °C).',
			honey: 'There is honey in this, so don’t give it to a baby younger than one year.',
			cold: 'Keep it in the fridge until you leave. Pack two frozen things around it, such as small bottles of water, and eat it the same day. With nothing cold next to it, eat it within two hours, or one on a hot day.',
			leftovers: 'Put leftovers in the fridge within two hours and eat them within two days. Heat what was hot until it steams right through.',
			rice: 'Rice goes off sooner: into the fridge within an hour, eaten by the next day, and heated only once.',
			tin: 'Part of a tin is left over. Put it in the fridge in a closed bowl and eat it within two days, or freeze it.',
			cut: 'Wrap the piece of vegetable or avocado that is left, keep it in the fridge and use it soon.'
		} as Record<Care, string>,
		scaled: (n: number) => `The steps are written for ${n} people. We round the amounts a little; the price counts the exact amount.`,
		inSteps: (n: number, list: { was: string; now: string }[]) => `In the steps, for ${n}: ${list.map((c) => `${c.now} instead of ${c.was}`).join(', ')}.`,
		bigger: {
			boil: 'A bigger pot takes longer to boil. Count the minutes from when it bubbles, and allow more time than we say.',
			batches: 'Fry and brown in more batches: food in a full pan stews. Every batch needs the minutes in the steps.',
			oven: 'Use two dishes or trays, not one deep one, and swap them halfway. A full oven can take 10 to 15 minutes longer, so check the middle.',
			pap: 'A big pot of pap needs about 10 minutes longer. Taste it: it must not be grainy.',
			small: 'A little food dries out sooner. Use a small pot, and add a splash of water when it needs it. The minutes stay the same.'
		} as Record<Bigger, string>,
		usualLine: (usual: number, now: number, day: string, rand: (cents: number) => string) => `${Math.abs(usual / now - 1) < 0.02 ? 'About the usual price for a serving' : `Usually about ${rand(Math.round(usual))} a serving`}, judging by the prices of these kinds of food since ${day}.`, food: 'In one serving, roughly', foodText: (g: number, kj: number) => `${g} g protein and ${kj} kJ.`, foodRand: (g: number) => `That is about ${g} g protein for every R10.`,
		foodNote: 'Worked out from raw weights with the food tables of the US Department of Agriculture ([FoodData Central](https://fdc.nal.usda.gov/), SR Legacy 2018). Our food differs a little, so this is a guide, not diet advice.', share: 'Share this meal', buyFor: (n: number) => `What to buy for ${n}`,
		// The till slip
		packsAt: 'Whole packs at {store}', loose: (size: string, price: string) => `${size} at ${price} per kg, `, forThe: (what: string) => `for the ${what}`, noSize: ', size not on the label', till: 'At the till', haveThis: 'You have everything for this.', lacks: (store: string, things: string) => `${store} has no ${things} that we can price.`,
		home: (things: string, price: string) => `Not in this total, because you have it: ${things}. Buying all of that would cost ${price} more.`, addAll: (n: number) => `Add ${plural(n, 'thing')} to my list`, added: (n: number) => `${plural(n, 'thing')} added to your list`, eachStore: 'The same at each store', without: (things: string) => `without ${things}`,
		seenOn: (day: string) => `Prices seen on ${day}.`, seenFrom: (a: string, b: string) => `Prices seen from ${a} to ${b}.`, tap: 'Tap a product to see it at the store.', guess: 'Where the label has no size we use a careful guess.',
		// What is at home
		atHome: 'What I have at home', ticked: (n: number) => `${plural(n, 'thing')} ticked`, fresh: 'Fresh, frozen, dry and tinned food', basics: 'Basics, spices and sauces', atHomeNote: 'We ticked what most kitchens have. Only tick something if there is enough of it for the week.',
		// The week
		week: 'Your week', money: 'Money for these meals', noLimit: 'no limit', busy: 'Working it out…', oneShop: 'One trip to one store. The plan picks meals that use up each other’s packs, so less goes to waste.', cant: 'We can’t fill that many days',
		cantText: (n: number) => `No single store of yours has everything for ${plural(n, 'different supper')} with these filters. Take a filter away or plan fewer days.`, over: (price: string) => `This is the cheapest plan we could find, and it still costs ${price} more than you have. Try fewer suppers, or tick what you have at home.`,
		fits: (n: number, people: number, price: string) => `${plural(n, 'supper')} for ${people}: ${price}`, under: (price: string) => `, ${price} less than you have`, each: (price: string) => `That is ${price} per person per meal.`, alone: (price: string) => `Buying for each meal by itself would cost ${price}.`,
		inOrder: 'Cook them in this order', keep: 'Keep', keepLabel: (name: string) => `Keep ${name}`, swap: 'Swap', swapLabel: (name: string) => `Swap ${name} for another meal`, spoils: 'What spoils first comes first.', freeze: 'Freeze the meat for later in the week, and take it out the night before.',
		rest: 'Change the rest', another: 'Another plan', sharePlan: 'Share this plan', shareWeek: 'Meals for the week', shared: 'Used in more than one meal', inMeals: (what: string, n: number) => `${what}: ${n} meals`, left: 'What is left over', leftLine: (much: string, what: string, price: string, days: number) => `${much} ${what}, worth ${price}. Use it within ${days} days.`,
		noLeft: 'Almost nothing that spoils.', keeps: (things: string) => `Keeps for next time: ${things}.`, buyWeek: 'What to buy for the week'
	},
	/** /recipes and /recipes/<id>: every recipe on a page of its own, made in advance. */
	recipes: {
		h1: 'Recipes and what they cost', title: (n: number) => `${n} South African recipes, and what they cost`, all: 'All recipes',
		description: (n: number, day: string) => `${n} everyday recipes from South African kitchens, each with the steps, what to buy${day ? ` and what a serving costs, with prices seen up to ${day}` : ' and what goes in'}.`,
		intro: (n: number, day: string) => `${n} everyday recipes.${day ? ` The price is for the part one serving uses, at the store where the whole meal is cheapest. Prices seen up to ${day}.` : ''}`,
		search: 'Search by what you have', pageTitle: (name: string, price: string) => `${name}: recipe${price ? `, ${price} a serving` : ''}`,
		costs: (serving: string, till: string, store: string, day: string) => `${serving} a serving, ${till} at the till at ${store}, ${day}.`, about: (time: string, n: number, things: string) => `${time}, for ${n}. With ${things} and more.`,
		serves: (n: number) => `for ${n}`, cost: 'What it costs', noPrice: 'No store we follow has everything for this today, so there is no price now.', goesIn: (n: number) => `What goes in, for ${n}`,
		notCounted: 'Salt, pepper and water are not counted. Stoves and pots differ, so take the times as a guide.', next: 'Cook it', plan: 'Plan a week with this meal', change: 'For more or fewer people',
		changeNote: 'There you can also tick what you have, choose your store and put everything on your shopping list.', home: (things: string, price: string) => `Not in this total, because most kitchens have it: ${things}. Buying all of that would cost ${price} more.`,
		anyone: 'Without a loyalty card. Your branch can differ.', more: 'More like this', /** On one recipe and on the list of all. */ until: (day: string) => `A special in these prices ends on ${day}.`,
		ended: (day: string) => `A special ended on ${day}. We have not seen the new price yet, so this is the best of the other prices.`, upTo: (day: string) => `until ${day}`, noneLeft: (day: string) => `A special ended on ${day}. We have not seen the new price yet, so there is no price now.`
	},
	/** /scan: standing in front of the shelf. `judge` are the sentences of shared/shelf/judge.ts. */
	scan: {
		title: 'In the shop: is this price good?', description: 'Scan a barcode or type the shelf price and see at once if it is a good price, what other stores ask, and which pack is really the cheapest. Works without signal.',
		h1: 'Is this price good?', what: 'What do you want to do?', views: { scan: 'Scan', type: 'Type price', compare: 'Compare' }, without: 'You can compare packs without prices', typePrice: 'Type the price', barcode: (code: string) => `Barcode ${code}`, looking: 'Looking it up…',
		note: 'Prices are the stores’ online prices, with the date we saw them. The shelf in front of you can differ.',
		lost: {
			unknown: ['We don’t know this barcode', 'Some shops don’t share theirs, and house brands are often missing. Type the price and we compare it with others like it.'],
			shop: ['This label was printed in the shop', 'It is for something weighed here, so no other shop has the same barcode. Type the price per kg and we compare that.'],
			wrong: ['That is not a barcode we can use', 'Try again, or type the price.'], offline: ['The barcode list is not on your phone yet', 'Open this page once with signal and it is saved for next time. You can still type the price.'],
			gone: ['We no longer have prices for this one', 'The shops we read have stopped listing it. Type the price and we compare it with others like it.']
		},
		trouble: {
			refused: ['The camera is switched off for this site', 'To change that, open the menu next to the web address, find the settings or permissions for this site, and allow the camera. Or carry on without it:'], none: ['We can’t find a camera', 'Carry on without it:'],
			busy: ['The camera did not start', 'Another app may be using it. Close that app and try again, or carry on without it:'], unsupported: ['This browser can’t use the camera here', 'Carry on without it:']
		},
		sees: 'What the camera sees', asking: 'Your browser asks if we may use the camera…', notYet: 'Not yet. Hold it a hand’s width away, get light on the bars, and keep still.', point: 'Point at the bars, any way up', stop: 'Stop the camera', lightOff: 'Light off', lightOn: 'Light on',
		again: 'Try the camera again', typeInstead: 'Type the price instead', start: 'Scan a barcode', camera: 'Your browser will ask to use the camera. We only read the bars. The picture is never saved and never leaves your phone.',
		photo: 'Use a photo of the barcode', photoBusy: 'Looking for the bars…', photoNothing: 'We could not read a barcode in that photo. Take it closer, straight from the front, without shine on the bars.', digits: 'Or type the number under the bars', find: 'Find',
		short: 'That is too short. Most barcodes have 13 digits, small ones 8.', bad: 'That is not a barcode we can use. Check each digit, also the small ones at the start and the end.',
		levels: { good: 'Good price', normal: 'Normal price', better: 'You can do better', unknown: 'We can’t say' }, shop: 'Which shop are you in?',
		// One product
		sizeUnknown: 'size not known', onShelf: (per: string) => `${per} on this shelf.`, lowest: 'Lowest today', seen: (day: string) => `Seen ${day}.`, pick: 'Pick your shop or type the price to see if it is good.', price: 'Price on the shelf', pricePerKg: 'Price on the shelf, per kg', priceHint: '54.99 or 2 for R90',
		badPrice: 'Type a price like 54.99, or 2 for R90.', more: (diff: string, store: string, price: string) => `${diff} more than online at ${store} (${price}).`, less: (diff: string, store: string, price: string) => `${diff} less than online at ${store} (${price}).`,
		online: (store: string, card: string, day: string) => `The online price at ${store}${card ? ` with ${card}` : ''}, seen ${day}. If the shelf says something else, type that.`, noPrice: (store: string) => `We have no price for this at ${store}. Type what the shelf says.`,
		forOne: 'for one', with: (card: string) => `with ${card}`, manyFor: (n: number, price: string) => `${n} for ${price}`, next: 'Scan the next one', worth: 'Is the special worth it?',
		special: { real: 'Worth it: a real saving', realNotLowest: 'A real saving, but not the lowest price', fake: 'Not a real saving', weak: 'Hardly a saving', lower: 'Not worth it: there is a lower price', low: 'A low price, though we can’t say if the special is real', unsure: 'We can’t say if this special is real' },
		was: (price: string) => `was ${price}`, ends: (day: string) => `Ends ${day}.`, noProof: 'It is on special here, but without signal we can’t show if the special is real.', others: 'At other shops', each: 'At each shop', ifMany: (n: number) => `, each if you buy ${n}`,
		someTime: 'seen some time ago', changed: ', may have changed', out: 'out of stock', near: (store: string) => `Cheaper, also at ${store}`, away: 'Cheaper at other shops', swaps: 'Cheaper swaps', unlike: 'Shops give this barcode to another size too. Is this what you hold?', history: 'Price history and more',
		// Typed by hand
		whatIsIt: 'What is it?', whatHint: 'white sugar', kind: 'Kind of product', comparedWith: (what: string) => `Compared with: ${what}, any brand`, dontKnow: 'We don’t know that. Use a plain word, like “rice” or “dishwashing liquid”.', priceOnly: 'Price', priceOnlyHint: '54.99', size: 'Size of one pack', multi: 'For a multi-buy, type “2 for R90”.',
		measured: { g: 'We compare this by weight. Type grams or kilograms, like 500 g or 2 kg.', ml: 'We compare this by volume. Type millilitres or litres, like 750 ml or 2 l.', each: 'We compare this by number. Type how many are in the pack, like 18.' }, addUnit: 'Add g, kg, ml or l.', likeThis: 'Type it like 2 kg, 750 ml or 6 x 330 ml.', check: 'Check the price',
		mixed: '“{what}” covers very different things, so comparing their prices would mislead you.', mixedSee: 'See the prices', thisShelf: 'This shelf', middle: 'Middle price', half: (n: number, anySize: boolean) => `Half of the ${n} prices we know are lower, half are higher${anySize ? '. Packs of all sizes, because few have this one' : ''}`,
		usual: 'Usual price', usualOf: (n: number, day: string) => `The middle of what ${n} of them usually cost. Watched since ${day}`,
		young: 'The middle price is today’s, without cards and multi-buys. We have not watched prices long enough to say what is usual over time.', seeAll: 'See all prices', nextTo: 'Compare with the pack next to it',
		// Packs next to each other
		units: 'These are not measured the same way (weight, volume or number), so they can’t be compared.', take: (n: number) => `Take pack ${n}`, noWinner: 'No clear winner', how: 'Type the price and the size of each pack. For a multi-buy, type “2 for R90”.', pack: (n: number) => `Pack ${n}`, remove: (n: number) => `Remove pack ${n}`, manyHint: '2 for R90',
		sizeOne: 'Size of one', badSize: 'Type the size like 2 kg, 750 ml, or 9 for nine rolls.', dearer: (pct: number) => `${pct}% more`, low: 'Lowest', third: 'Add a third pack', isGood: (n: number) => `Is pack ${n} a good price?`, restart: 'Start again',
		judge: ENGLISH
	},
	basket: {
		title: 'The basic basket: which store is cheapest?', description: 'The price of the same basic groceries at every store: maize meal, bread, milk, eggs, oil and more. See which store is cheapest and how food prices change.', h1: 'Which store is cheapest for the basics?',
		intro: 'We look at the same basic groceries at every store, from our last visit to each. We only add up things that every store here sells, so the totals are fair.', none: 'No basket yet', noneText: 'We need more of the basics at more stores before a fair total is possible.',
		totals: 'Totals per store', cheaper: '{a} is **{price}** cheaper than {b} for these {n} things.', prices: (day: string) => `Prices seen up to ${day}, scaled to the same size, without loyalty cards.`,
		left: (stores: string) => `Left out because they lack too many of the basics: ${stores}.`, missing: (store: string, n: number) => `${store} (${plural(n, 'thing')} missing)`, time: 'How the basket price changes',
		chart: (words: string) => `Basket total per store over time. ${words}.`, now: (store: string, price: string) => `${store}: now ${price}`, same: (store: string, day: string) => `${store}: the same as on ${day}`,
		more: (store: string, price: string, day: string) => `${store}: ${price} more than on ${day}`, less: (store: string, price: string, day: string) => `${store}: ${price} less than on ${day}`, days: (n: number) => `${plural(n, 'day')} of prices so far. Food inflation only shows after a few months, so come back.`,
		inside: 'What is in the basket', /** By key in basket.json, without the size; English has them in the file. */ names: {} as Record<string, string>, basic: 'Basic', notIn: 'not in the total', noPrice: 'none', yellow: 'The lowest price in each row is marked in yellow.',
		weeks: 'The basics, week by week', weekOf: (day: string) => `Week of ${day}`, weekMore: (by: string) => `${by} more than the week before`, weekLess: (by: string) => `${by} less than the week before`, weekSame: 'about the same as the week before', under1: 'less than 1%',
		weeksMore: (week: string, price: string, by: string, pct: string, first: string) => `In the week of ${week} the basics cost ${price}. That is ${by} (${pct}) more than in the week of ${first}.`,
		weeksLess: (week: string, price: string, by: string, pct: string, first: string) => `In the week of ${week} the basics cost ${price}. That is ${by} (${pct}) less than in the week of ${first}.`,
		weeksSame: (week: string, price: string, first: string) => `In the week of ${week} the basics cost ${price}, about the same as in the week of ${first}.`,
		weeksNote: (goods: number, stores: string, day: string, n: number) => `The same ${goods} basics every week, the cheapest of each on the shelf, without cards. Average of ${stores}. We have watched prices since ${day} (${n} days).`
	},
	shrink: {
		title: 'Shrinking packs: less for the same money', description: 'Packs that got smaller while the price stayed the same or went up, with the old and new size and how much more you really pay per kilogram or litre.', h1: 'Packs that got smaller',
		intro: 'These packs got smaller since we started watching them. We show what that does to the price per kilogram or litre.', none: 'None seen yet',
		since: (day: string) => `We have watched pack sizes since ${day}.`, noneText: 'When a pack gets smaller, it will be named here.', from: (day: string) => `since ${day}`, before: 'Before', now: 'Now'
	},
	settings: {
		title: 'My stores and cards', description: 'Pick the stores you can get to and the loyalty cards you have, so every price is one you can really pay. Kept on your phone only.', intro: 'Every price and total uses these. They stay on this phone.', alerts: 'Price alerts',
		orLess: (price: string) => `${price} or less`, stop: (name: string) => `Stop watching ${name}`, noAlerts: 'None yet. Open a product and say what you would pay for it.', theme: 'Light or dark', themes: { auto: 'Same as my phone', light: 'Light', dark: 'Dark' },
		copy: 'Save a copy', copyText: 'Your list, alerts, stores and cards in one file. Use it for a new phone, or before you clear your browser.', save: 'Save to a file', bring: 'Bring back from a file', brought: (items: number, alerts: number) => `Brought back ${plural(items, 'list item')} and ${plural(alerts, 'alert')}`,
		notOurs: 'That is not a Trolley Truth file', sure: 'Delete your list, alerts, stores and cards from this phone?', deleted: 'Everything is deleted', yes: 'Yes, delete it all', keep: 'Keep it', delete: 'Delete everything on this phone'
	},
	about: {
		title: 'How it works', description: 'Where the prices come from, how products are compared, how we judge specials, what we get wrong, and why we know nothing about you.', h1: 'How Trolley Truth works',
		lead: 'Shops print the pack price big and the price per litre small. We turn that around. It is free, there are no adverts, and nobody pays to be at the top.', from: 'Where the prices come from',
		fromText: 'We read each store’s web shop about once every three days, slowly and under our own name, so a price can be a few days old. The date is always next to it. We keep to each site’s robots.txt, never log in and never work around a block. Using this website never sends anything to a store: you only see our saved copy.',
		products: (n: string) => `${n} products`, notRead: 'not read yet', online: 'These are online prices. Your own branch can differ, by a little or by a lot. At Pick n Pay we read the prices of one branch, and other branches can be cheaper or dearer. The till is always right; tell us when we are not.', compare: 'How we compare',
		compareText: 'Every product gets a kind (“full cream fresh milk”), a brand and a size. Two things are **the same product** only when brand, kind, flavour and size all match. For the price per litre or kilogram we compare everything of the **same kind**.',
		unsure: 'When we are not sure about the size or the kind, we show the product but never call it the cheapest. Loyalty prices only count for cards you tick, and “2 for R56” always says that you must buy two.', judge: 'How we judge a special',
		since: (day: string) => `We have watched prices since ${day}. We can’t know what something cost before that, or why a store changed a price.`, wrong: 'What we get wrong',
		wrongText: 'A computer reads thousands of product names, so some sizes and matches will be wrong. Every product page has a “Report a mistake” link. It opens a form on GitHub with the details already filled in. GitHub asks for a free account; without one you can copy the report on the product page.', privacy: 'Privacy',
		privacyText: 'We don’t know who you are. There are no accounts, no cookies and no trackers. Your list, stores, cards and price alerts are kept in this browser only and never sent to us. If you clear your browser they are gone, so [save a copy](/settings#backup) if they matter to you. A shared list travels inside the link itself. When you scan a barcode, your phone reads the bars itself: the picture is not saved and not sent. As with any website, the company that hosts this one sees your internet address and which files you open, and a search in the address bar is part of that.',
		owner: 'Do you run one of these stores?', ownerText: 'If you want your shop removed or something corrected, [open an issue on GitHub](https://github.com/MarthinusBosman/trolley-truth/issues/new?title=Store%20request) and we will do it. Trolley Truth is not connected to any store; names are used only to say where a price was seen.',
		code: 'The code', codeText: 'All of it is [open on GitHub](https://github.com/MarthinusBosman/trolley-truth) under the AGPL-3.0 licence. The typeface is Archivo, under the [SIL Open Font License](/fonts/OFL.txt).'
	}
};
export type Strings = typeof en;
/** What format.ts and the search use. */
export type CoreStrings = typeof enWords;
