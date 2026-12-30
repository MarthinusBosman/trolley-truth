/** Run with: bun test web/tests/unit */
import { describe, expect, test } from 'bun:test';
import type { IndexFile, Meta, SpecialRow, TypesFile } from '@tt/shared/types';
import { Engine } from '../../src/lib/engine.ts';
import { oncePerStore } from '../../src/lib/offers.ts';
import { gap, onlyClaimed, pickTraps } from '../../src/lib/traps.ts';

const meta = { builtAt: 'x', day: '2026-12-23', historyFrom: '2026-12-23', counts: { items: 0, products: 0, specials: 0 },
	stores: ['a', 'b', 'c'].map((id) => ({ id, name: id.toUpperCase(), colour: '#000', items: 1, lastDay: '2026-12-23', ok: true, note: '', cards: [] })) } as Meta;
const types: TypesFile = { v: 1, types: [{ slug: 'rice', name: 'Rice', aisle: 'Food cupboard', synonyms: ['rice'], unit: 'g', attrs: {}, keyAttrs: [] }] };
/** Rice of 1 kg at the given price per store. */
const rice = (id: number, name: string, prices: [number, number][]) => [id, `${name} Rice 1kg`, name, 0, '', '', 1000, 1, 1, prices.map(([s, p]) => [s, p, 0, 0, 0, 0])];
const engine = (rows: unknown[]) => new Engine({ v: 1, products: rows } as IndexFile, types, meta);
const all = { stores: [], cards: [] };

test('"30% off" is only our word when we know the usual price; also when another store is cheaper', () => {
	const s = (verdict: string, usual: number | null) => ({ truth: { verdict, why: '', daysWatched: 7, usual } }) as SpecialRow;
	expect([s('beaten', null), s('watching', null), s('beaten', 3000), s('genuine', 3000), s('weak', 3000)].map(onlyClaimed)).toEqual([true, true, false, false, false]);
});

describe('the best price at each store', () => {
	test('is the cheapest product there, cheapest store first, and starts with the winner', () => {
		const a = engine([rice(1, 'Dear', [[0, 3000], [1, 2500]]), rice(2, 'Cheap', [[0, 2000]]), rice(3, 'Other', [[2, 3900]])]).search('rice', {}, all);
		expect(a.stores.map((s) => [s.offer.store, s.id, s.offer.each])).toEqual([['a', 2, 2000], ['b', 1, 2500], ['c', 3, 3900]]);
		expect(a.winner!.id).toBe(a.stores[0]!.id);
	});
	test('leaves out a store that only has something over twice as dear', () => {
		const a = engine([rice(1, 'Plain', [[0, 2000]]), rice(2, 'Puffed', [[2, 4001]])]).search('rice', {}, all);
		expect(a.stores.map((s) => s.offer.store)).toEqual(['a']);
	});
});

describe('a word on the list', () => {
	const t = (slug: string, name: string, synonyms: string[]) => ({ slug, name, aisle: 'Food cupboard', synonyms, unit: 'g', attrs: {}, keyAttrs: [] });
	const kinds = { v: 1, types: [t('beans-tinned', 'Tinned beans', ['sugar beans']), t('beans-dried', 'Dried beans', ['sugar beans']), t('pears', 'Pears', ['pears']), t('lentils', 'Lentils', ['lentils'])] } as unknown as TypesFile;
	const row = (id: number, name: string, type: number, price: number) => [id, name, 'X', type, '', '', 1000, 1, 1, [[0, price, 0, 0, 0, 0]]];
	const e = new Engine({ v: 1, products: [row(1, 'X Sugar Beans Tin 1kg', 0, 6000), row(2, 'X Sugar Beans 1kg', 1, 5000), row(3, 'X Pears 1kg', 2, 3000), ...[4, 5, 6].map((n) => row(n, `X${n} Split Peas 1kg`, 3, 4000 + n))] } as unknown as IndexFile, kinds, meta);
	test('means the kind that wins the search', () => {
		expect(e.search('sugar beans', {}, all).winner!.id).toBe(2);
		expect(e.readWant('sugar beans')!.want!.type).toBe('beans-dried');
	});
	test('is never the start of another word: peas are not pears', () => {
		expect(e.readWant('pears')!.want!.type).toBe('pears');
		expect(e.readWant('peas')?.want?.type).not.toBe('pears');
	});
});

describe('what people call a thing, on the list', () => {
	const said: TypesFile = { v: 1, types: [
		{ slug: 'maize-meal', name: 'Maize meal', aisle: 'Food cupboard', synonyms: ['maize meal', 'mealie meal', 'mielie meal'], unit: 'g', attrs: {}, keyAttrs: [] },
		{ slug: 'crackers', name: 'Crackers', aisle: 'Snacks & sweets', synonyms: ['crackers', 'crisp bread'], unit: 'g', attrs: {}, keyAttrs: [] }
	] };
	const e = new Engine({ v: 1, products: [[1, 'White Star Super Maize Meal 5kg', 'White Star', 0, '', '', 5000, 1, 1, [[0, 7499, 0, 0, 0, 0]]], [2, 'Ritebrand Super Maize Meal 5kg', 'Ritebrand', 0, '', '', 5000, 1, 1, [[0, 4799, 0, 0, 0, 0]]], [3, 'Pro-Vita Wholewheat Crispbread 250g', 'Pro-Vita', 1, '', '', 250, 1, 1, [[0, 3000, 0, 0, 0, 0]]]] } as unknown as IndexFile, said, meta);
	test('"mealie meal" is any maize meal, and not the first one we find', () => {
		for (const text of ['mealie meal 5kg', 'mielie meal 5kg']) {
			const w = e.readWant(text)!;
			expect(w).toMatchObject({ label: 'Maize meal, 5 kg', want: { type: 'maize-meal', qty: 5000 } });
			expect(e.plan([{ key: 'x', count: 1, ...w } as never], all, 0).best!.total).toBe(4799);
		}
		expect(e.search('mealie meal', {}, all).reading).toBe('Maize meal');
	});
	test('the list keeps the words that were typed, without the numbers', () => {
		expect(e.readWant('white star maize meal 5kg')!.label).toBe('White Star maize meal, 5 kg');
		for (const text of ['crisp bread', 'crisp bread x3', '3 x crisp bread', '2x crisp bread']) expect(e.readWant(text)!.label).toBe('Crisp bread');
		expect(e.readWant('crisp bread 250g')!.label).toBe('Crisp bread, 250 g');
	});
	test('a name that shops write as one word', () => expect(e.readWant('crisp bread')).toMatchObject({ want: { type: 'crackers', words: ['crispbread'] } }));
});

describe('is it a good price today', () => {
	const rows = [2000, 2100, 2200, 2300, 2400, 2500].map((p, i) => rice(i + 1, `R${i}`, [[i % 3, p]]));
	test('counts how many of the same kind cost less', () => {
		const e = engine(rows);
		expect(e.standing(1, all)).toMatchObject({ cheaper: 0, of: 6 });
		expect(e.standing(4, all)).toMatchObject({ cheaper: 3, of: 6, what: 'rice', best: { id: 1 } });
	});
	test('only looks at the shopper’s own stores, and says nothing when there is too little to compare', () => {
		expect(engine(rows).standing(1, { stores: ['a'], cards: [] })).toBeNull();
		expect(engine(rows).standing(99, all)).toBeNull();
	});
	test('a title that leaves out what the others say gets no answer; what nobody says does not matter', () => {
		const milk: TypesFile = { v: 1, types: [{ slug: 'milk', name: 'Milk', aisle: 'Dairy', synonyms: ['milk'], unit: 'ml', attrs: { fat: { values: ['full-cream'] }, lactose: { values: ['free'] } }, keyAttrs: ['fat', 'lactose'] }] };
		const row = (id: number, attrs: string) => [id, `M${id} Milk 1l`, `M${id}`, 0, attrs, '', 1000, 0, 1, [[0, 1000 + id, 0, 0, 0, 0]]];
		const e = new Engine({ v: 1, products: [...[1, 2, 3, 4, 5].map((n) => row(n, 'fat=full-cream')), row(6, '')] } as unknown as IndexFile, milk, meta);
		expect(e.standing(3, all)).toMatchObject({ cheaper: 2, of: 5, what: 'full cream milk' });
		expect(e.standing(6, all)).toBeNull();
	});
});

describe('specials on the front page', () => {
	const s = (id: number, type: string, there: string, less: string, x: Partial<SpecialRow> = {}) => ({ id, store: 'a', name: `P${id}`, type, price: 1, was: null, card: null, deal: null, savePct: 0, ends: null, unitPrice: null, unit: null,
		truth: { verdict: 'beaten', why: `B sells the same product for R${there} without a special, R${less} less.`, daysWatched: 1 }, ...x }) as SpecialRow;
	const aisles = { honey: 'Breakfast & spreads', milk: 'Dairy & eggs', perfume: 'Toiletries' };
	test('reads the gap from the evidence', () => {
		expect(gap(s(1, 'milk', '15.00', '5.00'))).toBeCloseTo(0.25);
		expect(gap(s(1, 'milk', '1 200.00', '300.00'))).toBeCloseTo(0.2);
	});
	test('one per kind, groceries only, and no gap that is too big to believe', () => {
		const got = pickTraps([s(1, 'milk', '18.00', '2.00'), s(2, 'milk', '15.00', '5.00'), s(3, 'honey', '20.00', '30.00'), s(4, 'perfume', '15.00', '5.00'), s(5, 'honey', '90.00', '10.00'), s(6, 'honey', '80.00', '20.00', { card: 'x' })], aisles);
		expect(got.map((x) => x.id)).toEqual([2, 5]);
	});
});

test('a store that lists one product twice is shown once, with its best line', () => {
	const l = (store: string, price: number) => ({ o: { store }, price });
	expect(oncePerStore([l('a', 1), l('b', 2), l('a', 3)])).toEqual([l('a', 1), l('b', 2)]);
});
