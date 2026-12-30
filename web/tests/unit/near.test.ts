/** "Baked beans 410g": the winner stays, and a 400 g tin of the same thing that costs clearly less gets a line. Never another product. Run with: bun test ./web/tests/unit */
import { describe, expect, test } from 'bun:test';
import type { Shopper } from '../../src/lib/model.ts';
import { Engine } from '../../src/lib/engine.ts';
import { restOf } from '../../src/lib/near.ts';

const type = (slug: string, name: string, aisle = 'Food cupboard', unit = 'g', attrs = {}) => ({ slug, name, aisle, synonyms: [name.toLowerCase()], unit, attrs, keyAttrs: Object.keys(attrs) });
const TYPES = { v: 1, types: [type('baked-beans', 'Baked beans'), type('energy-drink', 'Energy drink', 'Cold drinks', 'ml'), type('eggs', 'Eggs', 'Dairy & eggs', 'each'), type('rice', 'Rice', 'Food cupboard', 'g', { grain: { values: ['white', 'brown'] } })] } as never;
const META = { v: 1, day: '2026-12-28', builtAt: 'x', historyFrom: '2026-12-01', counts: {}, stores: [{ id: 'a', name: 'A', lastDay: '2026-12-28', cards: [{ id: 'card', name: 'Card' }] }, { id: 'b', name: 'B', lastDay: '2026-12-28', cards: [] }] } as never;
type Pack = { name: string; brand?: string; kind?: number; attrs?: string; variant?: string; qty?: number; unit?: 0 | 1 | 2; packs?: number; price?: [store: number, price: number, card: number, n: number, total: number, flags: number] };
const pack = (p: Pack, i: number) => [i + 1, p.name, p.brand ?? '', p.kind ?? 0, p.attrs ?? '', p.variant ?? '', p.qty ?? 400, p.unit ?? 1, p.packs ?? 1, [p.price ?? [1, 999, 0, 0, 0, 0]]];
const all: Shopper = { stores: [], cards: [] };
const ask = (q: string, packs: Pack[], who = all) => new Engine({ v: 1, products: packs.map(pack) } as never, TYPES, META).search(q, {}, who);
const asked: Pack = { name: 'Homegrown Baked Beans in Tomato Sauce 410g', brand: 'Homegrown', qty: 410, price: [0, 1199, 0, 0, 0, 0] }, tin: Pack = { name: 'Pantry Pride Baked Beans In Tomato Sauce 400g', brand: 'Pantry Pride', variant: 'tomato' };
/** What the line says for the tin asked for, next to this other one. */
const line = (other: Partial<Pack>, who = all) => { const a = ask('baked beans 410g', [asked, { ...tin, ...other }], who); expect(a.winner!.name).toBe(asked.name); return a.near && `${a.near.size} R${a.near.offers[0]!.each / 100} ${a.near.offers[0]!.store}`; };

test('410 g asked: the winner stays, the 400 g tin is the line', () => expect(line({})).toBe('400 g R9.99 b'));
test('of two such tins the one that costs least', () => expect(ask('baked beans 410g', [asked, { ...tin, price: [1, 1050, 0, 0, 0, 0] }, { ...tin, name: 'Umfula Baked Beans in Tomato Sauce 400g', brand: 'Umfula' }]).near!.brand).toBe('Umfula'));
describe('no line', () => {
	test('when it saves less than 5% at the till, or per kilogram', () => {
		expect(line({ price: [1, 1150, 0, 0, 0, 0] })).toBeNull();
		expect(line({ qty: 390, name: 'Pantry Pride Baked Beans in Tomato Sauce 390g', price: [1, 1135, 0, 0, 0, 0] })).toBeNull(); // 5.3% less money, for 4.9% less beans
		expect(line({ qty: 430, name: 'Pantry Pride Baked Beans in Tomato Sauce 430g', price: [1, 1150, 0, 0, 0, 0] })).toBeNull(); // 8.5% less per kilogram, but only 49c less to pay
	});
	test('for less than half the price: that is another thing', () => expect(line({ price: [1, 580, 0, 0, 0, 0] })).toBeNull());
	test('for a size more than 5% away', () => expect(line({ qty: 385, name: 'Pantry Pride Baked Beans in Tomato Sauce 385g', price: [1, 800, 0, 0, 0, 0] })).toBeNull());
	test('for several packs, or a price for two', () => { expect(line({ packs: 2 })).toBeNull(); expect(line({ price: [1, 1190, 0, 2, 1800, 0] })).toBeNull(); });
	test('when it is sold out, or the price is old', () => { for (const f of [2, 8]) expect(line({ price: [1, 999, 0, 0, 0, f] })).toBeNull(); });
	test('for another product: other words, or another variant behind the same words', () => {
		expect(line({ name: 'Pantry Pride Baked Beans in Curry Sauce 400g' })).toBeNull(); expect(line({ name: 'Pantry Pride Lite Baked Beans in Tomato Sauce 400g' })).toBeNull(); expect(line({ variant: 'chilli' })).toBeNull();
	});
	test('for another attribute, also when only one of the two says it', () => {
		const rice = (attrs: string) => ask('rice 1kg', [{ name: 'Umfula Rice 1kg', brand: 'Umfula', kind: 3, attrs: 'grain=white', qty: 1000, price: [0, 3000, 0, 0, 0, 0] }, { name: 'Karoo Rice 980g', brand: 'Karoo', kind: 3, attrs, qty: 980, price: [0, 2000, 0, 0, 0, 0] }]).near?.brand;
		expect([rice('grain=white'), rice('grain=brown'), rice('')]).toEqual(['Karoo', undefined, undefined]);
	});
	test('where the brand is what people choose: an energy drink is not another one', () => {
		const a = ask('energy drink 355ml', [{ name: 'Red Umfula Energy Drink 355ml', brand: 'Red Umfula', kind: 1, qty: 355, unit: 0, price: [0, 2799, 0, 0, 0, 0] }, { name: 'Karoo Energy Drink 360ml', brand: 'Karoo', kind: 1, qty: 360, unit: 0, price: [0, 1799, 0, 0, 0, 0] }]);
		expect([a.winner!.brand, a.near]).toEqual(['Red Umfula', null]);
	});
	test('without a size, for a number of things, or when nobody has the size asked', () => {
		expect(ask('baked beans', [asked, tin]).near).toBeNull();
		expect(ask('eggs 30', [{ name: 'Eggs 30', kind: 2, qty: 30, unit: 2, price: [0, 9000, 0, 0, 0, 0] }, { name: 'Eggs 29', kind: 2, qty: 29, unit: 2, price: [0, 5000, 0, 0, 0, 0] }]).near).toBeNull();
		expect(ask('baked beans 405g', [asked, tin]).near).toBeNull();
	});
});
test('a card price only for who has the card, and only at the chosen stores', () => {
	const card: Partial<Pack> = { price: [0, 1199, 999, 0, 0, 1] };
	expect(line(card)).toBeNull(); expect(line(card, { stores: [], cards: ['card'] })).toBe('400 g R9.99 a'); expect(line({}, { stores: ['a'], cards: [] })).toBeNull();
});
test('the words that are left of a title', () => {
	expect(restOf({ name: 'Pesto Princess Basil Pesto 130g', brand: 'Pesto Princess' })).toBe(restOf({ name: 'PnP Basil Pesto 125g', brand: 'Pick n Pay' }));
	expect(restOf({ name: 'Rhodes Chakalaka Hot & Spicy 400g', brand: 'Rhodes' })).toBe('chakalaka hot spicy');
});
