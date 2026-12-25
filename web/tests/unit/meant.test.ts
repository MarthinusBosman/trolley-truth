/** Searches as people say and write them: the store at the end, words as they sound, two words in one. Run with: bun test web/tests/unit */
import { expect, test } from 'bun:test';
import { TAXONOMY } from '@tt/shared/taxonomy';
import type { IndexFile, Meta, TypesFile } from '@tt/shared/types';
import { Engine } from '../../src/lib/engine.ts';

const meta = { builtAt: 'x', day: '2026-12-25', historyFrom: '2026-12-23', counts: { items: 0, products: 0, specials: 0 },
	stores: [['checkers', 'Checkers'], ['shoprite', 'Shoprite']].map(([id, name]) => ({ id, name, colour: '#000', items: 1, lastDay: '2026-12-25', ok: true, note: '', cards: [] })) } as Meta;
let id = 0;
/** Sold at Checkers, and a rand dearer at Shoprite. */
const row = (name: string, kind: string, price: number, qty = 1000, unit = 1, attrs = '', out = 0) => [++id, name, '', TAXONOMY.findIndex((t) => t.slug === kind), attrs, '', qty, unit, 1, [[0, price, 0, 0, 0, out], [1, price + 100, 0, 0, 0, out]]];
const e = new Engine({ v: 1, products: [
	row('White Bread 700g', 'bread', 1800, 700), row('Cake Flour 1kg', 'flour', 2000, 1000, 1, 'flour=cake'), row('Rump Steak 1kg', 'beef-steak', 20000), row('Cauliflower 1kg', 'cauliflower', 4000), row('Corn Flakes 1kg', 'cereal', 6000, 1000, 1, 'kind=corn-flakes'),
	row('Bananas 1kg', 'bananas', 2500), row('Apples 1kg', 'apples', 3000), row('Cheese Sausage 1kg', 'sausages', 9000), row('Beef Sausage 1kg', 'sausages', 5000), Object.assign(row('Tommee Tippee Spoon', 'baby-gear', 3000, 1, 2), { 2: 'Tommee Tippee' }),
	row('Styler Gel 500ml', 'hair-styling', 9000, 500, 0), row('Orange Juice 1L', 'juice', 3000, 1000, 0, 'flavour=orange;juiceType=100%'), row('Fresh Orange Juice 1L', 'juice', 2000, 1000, 0, 'flavour=orange;juiceType=100%', 2),
] } as unknown as IndexFile, { v: 1, types: TAXONOMY } as TypesFile, meta);
const all = { stores: [], cards: [] }, ask = (q: string) => e.search(q, {}, all), wins = (q: string) => ask(q).winner?.name ?? null;

test('a store at the end is where, not what', () => {
	const a = ask('bread at shoprite');
	expect(a.missing).toEqual([]); expect(a.reading).toEndWith(', Shoprite'); expect(a.winner!.offers.map((o) => [o.store, o.each])).toEqual([['shoprite', 1900]]);
	expect(ask('bread').winner!.offers).toHaveLength(2);
	// The shopper chose other stores: then those count.
	expect(e.search('bread shoprite', {}, { stores: ['checkers'], cards: [] }).winner!.offers[0]!.store).toBe('checkers');
	expect(e.readWant('bread at shoprite')).toMatchObject({ want: { type: 'bread' }, label: 'Bread loaf' });
});
test('the buttons of a vague word keep the store', () => { for (const c of ask('fruit shoprite').ask) { expect(c.offer.store).toBe('shoprite'); expect(ask(c.q).winner!.offers[0]).toEqual(c.offer); } expect(ask('fruit shoprite').ask).toHaveLength(2); });
test('words as they sound', () => { expect(['stake', 'cake flower', 'serial', 'collyflower', 'kornflakes'].map(wins)).toEqual(['Rump Steak 1kg', 'Cake Flour 1kg', 'Corn Flakes 1kg', 'Cauliflower 1kg', 'Corn Flakes 1kg']); });
test('two words in one', () => expect(wins('kaaswors')).toBe('Cheese Sausage 1kg'));
test('a guess that names no kind gets no best price', () => { const a = ask('tippex'); expect(a.rows.map((r) => r.name)).toEqual(['Tommee Tippee Spoon']); expect(a.missing).toEqual(['tippex']); expect(a.winner).toBeNull(); });
test('fresh juice that is sold out gives way to juice', () => expect(wins('fresh orange juice')).toBe('Orange Juice 1L'));
