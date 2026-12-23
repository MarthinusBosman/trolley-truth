/**
 * The words of the redesigned screens, in one place, so another language only needs a second object of this shape.
 * Components call `t()` inside the markup; whoever adds a language makes `t` return the right one.
 * Money, days and sizes come in already written out.
 */
import { plural } from './words.ts';

export const words = {
	nav: { prices: 'Prices', list: 'My list', specials: 'Specials', basics: 'Basics', stores: 'Stores and cards', shrink: 'Shrinking packs', how: 'How it works', more: 'More', close: 'Close', allStores: (n: number) => `All ${n} stores`, myStores: (n: number) => plural(n, 'store') },
	home: {
		title: 'Who has the cheapest…', ask: 'What do you want the best price for?', placeholder: 'milk, bread, nappies',
		what: (n: number) => `We compare ${n} stores by the price per litre, kilogram or item. Free, no adverts, no account.`,
		best: (what: string) => `${what}, cheapest today`, everyday: 'Everyday things today', pick: 'Pick my stores', done: 'Done', change: 'Change',
		pickWhy: 'Tell us which stores you can get to and which loyalty cards you have. Then every price is one you can pay.',
		only: (n: number) => `Only prices from your ${plural(n, 'store')}.`, all: (n: number) => `Prices from all ${n} stores.`,
		traps: 'On special, but not the best price', trapsMore: 'Check another special', often: 'You often buy',
		list: (n: number) => `${plural(n, 'thing')} on your list`, listGo: 'See where it is cheapest', real: 'Specials that are real', drops: 'Biggest price drops'
	},
	wait: { first: (mb: string | null) => `Getting today’s prices${mb ? ` (${mb} MB)` : ''}. After this it is quick, and it works without signal.`, slow: 'Still coming in. Your connection is slow, but it will get there.' },
	answer: {
		at: 'at', each: 'each', perKg: 'per kg', seen: (day: string) => `seen ${day}`, rest: 'At the other stores', more: (r: string) => `${r} more`, same: 'about the same',
		none: (stores: string) => `Nothing to compare at ${stores}.`, small: 'For one small pack:'
	},
	results: {
		rest: (n: number) => `${n} more`, shelf: 'lowest shelf price first', unit: (u: string) => `cheapest ${u} first`, kind: 'sorted by kind', noSize: 'sizes not known', only: 'That is the only one we found.',
		withWords: (q: string) => `Products with “${q}”`, showMore: (n: number) => `Show more (${n} left)`, otherSize: (s: string) => `Nobody has ${s} right now. This is the best price in other sizes.`,
		none: (q: string) => `Nothing found for “${q}”`, narrow: 'Your filters may be too narrow.', clear: 'Clear filters', spell: 'Check the spelling, or use a plainer word: “milk” instead of a brand name.', onlyIn: (n: number) => `You are only looking in ${plural(n, 'store')}.`,
		allStores: 'Look in all stores', broken: 'That search did not work', brokenText: 'Please try other words. If it keeps happening, tell us on GitHub.', at: (n: number) => `and ${n} more`
	},
	list: {
		title: 'My list', view: 'View', views: { list: 'List', where: 'Where to shop', shop: 'In the store' }, emptyTitle: 'Write it the way you say it',
		emptyHow: [['milk 2l x3', 'three times 2 litres, any brand'], ['brown bread, eggs, sugar', 'all three at once'], ['clover butter', 'pick the exact one from the suggestions']],
		emptyThen: 'Then we add up the whole list at every store. It stays on this phone.', basics: 'Start with the basics', saved: 'Bring back a saved list',
		note: 'A note. We have no price for it.', nowhere: 'None of your stores has it now.', anyBrand: 'Any brand', prices: 'All prices', noVat: 'no VAT', options: (what: string) => `More about ${what}`,
		share: 'Share a link', shareTop: 'Share this list', whatsapp: 'Send on WhatsApp', again: 'Buy again', removed: (what: string) => `${what} removed`, undo: 'Undo', loading: 'Getting prices…',
		compare: 'Compare stores', best: (have: number, all: number) => (have === all ? `for all ${plural(all, 'thing')}` : `for ${have} of ${plural(all, 'thing')}`), working: 'Adding up your list at every store…',
		full: 'Your browser will not save this list (private window or full storage). Share it to yourself before you close the page.', noPrices: 'We need prices for this, and they could not be loaded. Your list is safe.'
	},
	shared: { title: 'Someone shared a list with you', more: (n: number) => `and ${n} more`, add: 'Add to my list', use: 'Use this list', replace: 'Replace my list', no: 'No thanks', replaced: 'Your old list is replaced', damaged: 'That list link is damaged. Ask for it again.' },
	plan: {
		one: 'Cheapest in one stop', at: (s: string) => `Your list at ${s}`, everything: 'Has everything', missing: (n: number) => `${n} missing`, stores: 'All your stores', few: (n: number) => `${plural(n, 'store')} with less than half of your list`,
		some: (have: number, all: number) => `for ${have} of your ${plural(all, 'item')}`, full: (all: number) => `for all ${plural(all, 'item')}`, priced: (n: number) => `for the ${plural(n, 'item')} we have prices for`, shop: (s: string) => `Shop this list at ${s}`,
		notHere: 'Not here:', closest: (name: string, price: string) => `Closest: ${name}, ${price} (not in the total)`, nowhere: 'None of your stores has', closestAt: (name: string, store: string) => `closest is ${name} at ${store}`,
		fair: 'When we rank the stores, a missing item counts at its highest price elsewhere. So a store never looks cheap because it lacks things.', less: (r: string, s: string) => `${r} less than ${s}`
	},
	shop: { here: 'I am at', trolley: (n: number, all: number) => `in the trolley, ${n} of ${all}.`, left: (r: string) => `${r} to go.`, done: 'Finish', kept: 'Shop done. What you did not tick is still on your list.', empty: 'Shop done. Your list is empty.' },
	standing: {
		firstDay: (day: string) => `We saw this price for the first time on ${day}. A price chart comes here as we keep watching.`,
		title: 'Is it a good price today?', best: (of: number, what: string) => `Yes. Of ${of} kinds of ${what} at your stores, none costs less.`, good: (n: number, of: number, what: string) => `Yes. Of ${of} kinds of ${what} at your stores, only ${n} cost${n === 1 ? 's' : ''} less.`,
		mid: (n: number, of: number, what: string) => `Of ${of} kinds of ${what} at your stores, ${n} cost less.`, poor: (n: number, of: number, what: string) => `Not really. Of ${of} kinds of ${what} at your stores, ${n} cost less.`, cheapest: (unit: string) => `Cheapest ${unit}:`
	},
	specials: {
		title: 'Is that special any good?', find: 'Find a special', lead: 'We compare each special with the other stores, and with the price before it started.', none: 'No specials like that today', noneText: 'It may be sold without a special. Search all prices to see who is cheapest.', search: 'Search all prices',
		on: 'On special today', alsoOn: 'Also on special', open: 'Open one to see whether it is a good price, with and without a card.',
		all: 'Show all specials', count: (n: number) => `${plural(n, 'special')} on this page, the biggest ones`, young: (day: string) => `The second part needs 21 days of prices, and we started on ${day}.`,
		off: (n: number) => `${n}% off`, says: (n: number) => `${n}% off, says the store`, was: (r: string) => `sign says was ${r}`, ends: (d: string) => `ends ${d}`, need: (c: string) => `You need the ${c}`, showMore: (n: number) => `Show more (${n} left)`
	}
};
export const t = (): typeof words => words;
