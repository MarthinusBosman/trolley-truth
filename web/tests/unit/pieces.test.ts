import { describe, expect, test } from 'bun:test';
import type { IndexFile, Meta, TypesFile } from '@tt/shared/types';
import { Engine } from '../../src/lib/engine.ts';
import { packsFor } from '../../src/lib/pieces.ts';

const none = { qty: null, unit: null };
describe('how many packs a number on the list means', () => {
	test('fruit and vegetables that come in a bag are counted by the piece', () => {
		expect(packsFor('bananas', '6 bananas', { count: 6, ...none }).count).toBe(1);
		expect(packsFor('onions', '4 uie', { count: 4, ...none }).count).toBe(1);
		expect(packsFor('apples', '12 apples', { count: 12, ...none }).count).toBe(2); // 1.8 kg
	});
	test('bags, "x", a size, and what is sold one by one stay as they are', () => {
		for (const text of ['2 bags onions', '2 sakke uie', '2 x onions', '2x onions', 'onions x2', 'onions x 2']) expect(packsFor('onions', text, { count: 2, ...none }).count).toBe(2);
		expect(packsFor('potatoes', '2 potatoes 2kg', { count: 2, qty: 2000, unit: 'g' }).count).toBe(2);
		expect(packsFor('butternut', '2 butternuts', { count: 2, ...none }).count).toBe(2);
		expect(packsFor('milk-fresh', '6 milk', { count: 6, ...none }).count).toBe(6);
	});
	test('eggs: x30 is a tray, x2 is two packs, and two eggs is any pack', () => {
		expect(packsFor('eggs', 'eggs x30', { count: 30, ...none })).toEqual({ count: 1, qty: 30, unit: 'each' });
		expect(packsFor('eggs', 'eggs x2', { count: 2, ...none }).count).toBe(2);
		expect(packsFor('eggs', '2 eggs', { count: 1, qty: 2, unit: 'each' })).toEqual({ count: 1, qty: null, unit: null });
		expect(packsFor('eggs', '30 eggs', { count: 1, qty: 30, unit: 'each' }).qty).toBe(30);
	});
	test('the list and its suggestions use it', () => {
		const types: TypesFile = { v: 1, types: [{ slug: 'bananas', name: 'Bananas', aisle: 'Fruit & vegetables', synonyms: ['banana', 'bananas'], unit: 'g', attrs: {}, keyAttrs: [] }, { slug: 'eggs', name: 'Eggs', aisle: 'Dairy & eggs', synonyms: ['eggs'], unit: 'each', attrs: {}, keyAttrs: [] }] };
		const meta = { v: 1, builtAt: 'x', day: '2026-12-23', historyFrom: '2026-12-01', stores: [{ id: 'a', name: 'A', url: '', cards: [], lastDay: '2026-12-23', items: 1, note: '' }], counts: { products: 1, items: 1, specials: 0, verdicts: {} } } as unknown as Meta;
		const e = new Engine({ v: 1, products: [[1, 'Bananas 1.2kg', '', 0, '', '', 1200, 1, 1, [[0, 3999, 0, 0, 0, 0]]], [2, 'Eggs 30 Pack', '', 1, '', '', 30, 1, 1, [[0, 6999, 0, 0, 0, 0]]]] } as unknown as IndexFile, types, meta);
		const who = { stores: [], cards: [] };
		expect(e.readWant('6 bananas')).toEqual({ want: { text: 'Bananas', type: 'bananas', attrs: {} }, count: 1, label: 'Bananas' });
		expect(e.readWant('eggs x30')).toMatchObject({ count: 1, want: { qty: 30, unit: 'each' } });
		expect(e.suggest('6 bananas', who)[0]).toMatchObject({ kind: 'want', count: 1 });
	});
});
