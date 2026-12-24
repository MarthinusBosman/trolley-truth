/** "Fruit" in the search box, a thing nobody sells, half words and several things at once. Run with: bun test web/tests/unit */
import { afterEach, describe, expect, test } from 'bun:test';
import { TAXONOMY } from '@tt/shared/taxonomy';
import type { IndexFile, Meta, TypesFile } from '@tt/shared/types';
import { Engine } from '../../src/lib/engine.ts';
import { af } from '../../src/lib/i18n/af.ts';
import { enWords } from '../../src/lib/i18n/en.ts';
import { kinds } from '../../src/lib/i18n/kinds.af.ts';
import { setSource } from '../../src/lib/i18n/now.ts';

const meta = { builtAt: 'x', day: '2026-12-24', historyFrom: '2026-12-23', counts: { items: 0, products: 0, specials: 0 },
	stores: ['a', 'b'].map((id) => ({ id, name: id.toUpperCase(), colour: '#000', items: 1, lastDay: '2026-12-24', ok: true, note: '', cards: [] })) } as Meta;
let id = 0;
/** Sold at store a, and a rand dearer at b. */
const row = (name: string, kind: string, price: number, qty = 1000, unit = 1, packs = 1, brand = '') => [++id, name, brand, TAXONOMY.findIndex((t) => t.slug === kind), '', '', qty, unit, packs, [[0, price, 0, 0, 0, 0], [1, price + 100, 0, 0, 0, 0]]];
const e = new Engine({ v: 1, products: [
	row('Bananas 1kg', 'bananas', 2500), row('Bananas 2kg', 'bananas', 4000, 2000), row('Apples 1kg', 'apples', 3000), row('Grapes 1kg', 'grapes', 7000), row('Guava Juice 1L', 'juice', 900, 1000, 0),
	row('Rhubarb 1kg', 'fruit-other', 3400), row('Coconut 1kg', 'fruit-other', 4000), row('Okra 1kg', 'fruit-other', 3500),
	row('White Bread 700g', 'bread', 1800, 700), row('Fresh Milk 1L', 'milk-fresh', 1700, 1000, 0), row('Large Eggs 6 Pack', 'eggs', 2500, 6, 2), row('Large Eggs 18 Pack', 'eggs', 6000, 18, 2),
	row('Still Water 500ml', 'water', 500, 500, 0), row('Still Water 24 x 500ml', 'water', 14000, 12000, 0, 24), row('Mozzarella Cheese 1kg', 'cheese-mozzarella', 15000), row('Anti Mozzie Spray 100ml', 'mosquito-repellent', 5000, 100, 0),
	row('Jelly Bar 100g', 'chocolate-bar', 500, 100), row('Milk Chocolate Slab 100g', 'chocolate-slab', 2000, 100), row('Smoked Viennas 1kg', 'viennas', 6000), row('Chicken Viennas 1kg', 'viennas', 5000),
] } as unknown as IndexFile, { v: 1, types: TAXONOMY } as TypesFile, meta);
const all = { stores: [], cards: [] }, ask = (q: string, f = {}) => e.search(q, f, all);
afterEach(() => setSource(() => ({ strings: enWords, kinds: null })));

describe('a word that covers quite different things', () => {
	test('names no single winner, but the best price of each kind', () => {
		const a = ask('fruit');
		expect(a.winner).toBeNull(); expect(a.stores).toEqual([]); expect(a.cardWinner).toBeNull();
		expect(a.ask.map((c) => [c.label, c.offer.unitPrice! * c.factor, c.unitLabel, c.offer.store])).toEqual([['Bananas', 2000, 'per kg', 'a'], ['Apples', 3000, 'per kg', 'a'], ['Grapes', 7000, 'per kg', 'a']]);
	});
	test('a button says what the search it opens answers', () => {
		for (const q of ['fruit', 'fruit 2kg', '3 x fruit', 'vrugte']) for (const c of ask(q).ask) { const w = ask(c.q); expect(w.ask, c.q).toEqual([]); expect(w.winner!.offers[0], c.q).toEqual(c.offer); }
	});
	test('the size and the number go along', () => { expect(ask('fruit 2kg').ask[0]).toMatchObject({ q: 'Bananas 2 kg' }); expect(ask(ask('3 x fruit').ask[0]!.q).count).toBe(3); });
	test('below it the products of those kinds, kind by kind, and no juice', () => expect(ask('vrugte').rows.map((r) => r.name)).toEqual(['Bananas 2kg', 'Bananas 1kg', 'Apples 1kg', 'Grapes 1kg']));
	test('one kind chosen in the filter is an answer', () => { const a = ask('fruit', { type: ['apples'] }); expect(a.ask).toEqual([]); expect(a.winner!.name).toBe('Apples 1kg'); });
	test('in Afrikaans', () => { setSource(() => ({ strings: af, kinds })); expect(ask('vrugte').ask.map((c) => c.label)).toEqual(['Piesangs', 'Appels', 'Druiwe']); });
	test('one everyday meaning keeps its answer', () => { expect(ask('bread')).toMatchObject({ ask: [], winner: { name: 'White Bread 700g' } }); expect(ask('chocolate')).toMatchObject({ ask: [], winner: { name: 'Milk Chocolate Slab 100g' } }); });
});

describe('a thing nobody sells', () => {
	test('says so and calls nothing the cheapest', () => {
		for (const q of ['persimmon', 'guava', 'koejawel']) { const a = ask(q); expect(a.winner, q).toBeNull(); expect(a.missing, q).toHaveLength(1); expect(a.rows.map((r) => r.type), q).toContain('fruit-other'); }
	});
	test('when somebody has it, it is an answer', () => expect(ask('okra')).toMatchObject({ missing: [], total: 1, winner: { name: 'Okra 1kg' } }));
	test('a translation still is one', () => { expect(ask('piesangs').winner!.name).toBe('Bananas 2kg'); expect(ask('brood')).toMatchObject({ missing: [], winner: { name: 'White Bread 700g' } }); });
});

describe('typed in a hurry', () => {
	test('half a word is the common thing it starts', () => expect(ask('mozz').winner!.type).toBe('cheese-mozzarella'));
	test('an Afrikaans word that only describes', () => expect(ask('gerookte viennas')).toMatchObject({ missing: [], total: 1, winner: { name: 'Smoked Viennas 1kg' } }));
	test('a word that says little is not reported as missing', () => expect(ask('vars brood')).toMatchObject({ missing: [], winner: { name: 'White Bread 700g' } }));
	test('things in a row are offered one by one', () => {
		expect(ask('milk bread eggs').parts).toEqual(['milk', 'bread', 'eggs']); expect(ask('brood en melk').parts).toEqual(['brood', 'melk']); expect(ask('bread/milk').parts).toEqual(['bread', 'milk']);
		expect(ask('milk chocolate').parts).toEqual([]);
	});
	test('a tray and a case are packs, not that many single ones', () => { expect(ask('eggs x 18')).toMatchObject({ count: 1, winner: { qty: 18 } }); expect(ask('water 500ml x 24')).toMatchObject({ count: 1, winner: { packs: 24 } }); expect(ask('bread x2').count).toBe(2); });
});
