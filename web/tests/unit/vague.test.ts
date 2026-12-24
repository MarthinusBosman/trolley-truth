/** Run with: bun test web/tests/unit */
import { afterEach, describe, expect, test } from 'bun:test';
import { TAXONOMY } from '@tt/shared/taxonomy';
import { KEPT } from '@tt/shared/vague';
import type { IndexFile, ListItem, Meta, TypesFile } from '@tt/shared/types';
import { Engine } from '../../src/lib/engine.ts';
import { af } from '../../src/lib/i18n/af.ts';
import { enWords } from '../../src/lib/i18n/en.ts';
import { kinds } from '../../src/lib/i18n/kinds.af.ts';
import { setSource } from '../../src/lib/i18n/now.ts';

const meta = { builtAt: 'x', day: '2026-12-24', historyFrom: '2026-12-23', counts: { items: 0, products: 0, specials: 0 },
	stores: ['a', 'b', 'c'].map((id) => ({ id, name: id.toUpperCase(), colour: '#000', items: 1, lastDay: '2026-12-24', ok: true, note: '', cards: [] })) } as Meta;
const OUT = 2;
/** Every product at stores a and b, unless told otherwise. */
const row = (id: number, name: string, kind: string, price: number, prices: [number, number, number?][] = [[0, price], [1, price + 100]]) =>
	[id, name, '', TAXONOMY.findIndex((t) => t.slug === kind), '', '', 1000, kind.startsWith('milk') ? 0 : 1, 1, prices.map(([s, p, f = 0]) => [s, p, 0, 0, 0, f])];
const e = new Engine({ v: 1, products: [
	row(1, 'Full Cream Milk 1L', 'milk-fresh', 2000), row(2, 'Bananas 1kg', 'bananas', 2500), row(3, 'Apples 1kg', 'apples', 3000), row(4, 'Oranges 1kg', 'oranges', 0, [[0, 100, OUT]]),
	row(5, 'Dragon Fruit 1kg', 'fruit-other', 0, [[1, 100]]), row(6, 'Toothpaste 1kg', 'toothpaste', 0, [[2, 1000]])
] } as unknown as IndexFile, { v: 1, types: TAXONOMY } as TypesFile, meta);
const all = { stores: [], cards: [] }, line = (want: ListItem['want'], x: Partial<ListItem> = {}): ListItem => ({ key: want!.text, count: 1, want, ...x });
const milk = line({ text: 'Fresh milk', type: 'milk-fresh', attrs: {} }), fruit = line({ text: 'Fruit', type: '', attrs: {} });
afterEach(() => setSource(() => ({ strings: enWords, kinds: null })));

describe('"fruit" on the list', () => {
	test('goes on as typed, without a kind, and keeps how many', () => {
		expect(e.readWant('fruit')).toEqual({ want: { text: 'Fruit', type: '', attrs: {} }, count: 1, label: 'Fruit', ask: true });
		expect(e.readWant('fruit x3')).toMatchObject({ count: 3, label: 'Fruit' });
		expect(e.readWant('milk')).toMatchObject({ want: { type: 'milk-fresh' } });
		expect(e.readWant('milk')!.ask).toBeUndefined();
	});
	test('asks which one, from what is in stock, and stands in the aisle of its choices', () => {
		const [l] = e.listLines([fruit], all);
		expect(l!.ask!.map((c) => c.label)).toEqual(['Bananas', 'Apples']);
		expect(l).toMatchObject({ aisle: 'Fruit & vegetables', pick: null });
		expect(e.listLines([milk], all)[0]!.ask).toBeUndefined();
	});
	test('a size stays with what is chosen', () => {
		const w = e.readWant('fruit 2kg')!; expect(w.label).toBe('Fruit, 2 kg');
		expect(e.listLines([line(w.want)], all)[0]!.ask![0]).toEqual({ label: 'Bananas', want: { text: 'Bananas, 2 kg', type: 'bananas', attrs: {}, qty: 2000, unit: 'g' } });
	});
	test('a shopper whose stores have none of it still gets the choice', () => expect(e.listLines([fruit], { stores: ['c'], cards: [] })[0]!.ask).toHaveLength(2));
	test('the suggestions are the choices', () => expect(e.suggest('fruit', all)).toMatchObject([{ kind: 'want', text: 'Bananas' }, { kind: 'want', text: 'Apples' }]));
	test('in Afrikaans', () => {
		setSource(() => ({ strings: af, kinds }));
		expect(e.readWant('vrugte')).toMatchObject({ label: 'Vrugte', ask: true });
		expect(e.listLines([line({ text: 'Vrugte', type: '', attrs: {} })], all)[0]!.ask!.map((c) => c.label)).toEqual(['Piesangs', 'Appels']);
	});
});

describe('until one is chosen', () => {
	// Store b has the only "fruit" the old way of reading found, for R1: that must not help it.
	const old = line({ text: 'Fruit', type: 'fruit-other', attrs: {}, words: ['fruit'] });
	test('it counts nowhere: same totals and same order of stores as without it', () => {
		const without = e.plan([milk], all, 0);
		for (const f of [fruit, old]) {
			const p = e.plan([milk, f], all, 0);
			expect(p.singles).toEqual(without.singles); expect(p.two).toEqual(without.two);
			expect(p.nowhere).toEqual([]); expect(p.notes).toEqual(['Fruit']);
		}
	});
	test('alone on the list it makes no store the cheapest', () => expect(e.plan([old], all, 0)).toMatchObject({ best: null, singles: [], notes: ['Fruit'] }));
	test('a line saved by an earlier version asks as well', () => expect(e.listLines([old], all)[0]!.ask).toHaveLength(2));
	test('once chosen it has a price', () => {
		const want = e.listLines([fruit], all)[0]!.ask![0]!.want;
		expect(e.plan([milk, line(want)], all, 0).best).toMatchObject({ total: 4500, stores: ['a'] });
	});
	test('kept as a note it does not ask again, and still counts nowhere', () => {
		const kept = line({ text: 'Fruit', type: '', attrs: { ...KEPT } });
		expect(e.listLines([kept], all)[0]!.ask).toBeUndefined(); expect(e.plan([milk, kept], all, 0)).toMatchObject({ notes: ['Fruit'], nowhere: [] });
	});
});

test('a word nobody knows is a note, not the product it looks like', () => {
	const s = new Engine({ v: 1, products: [1, 2, 3].map((i) => row(i, `Super Greens ${i} 1kg`, 'veg-mix-fresh', 1000)) } as unknown as IndexFile, { v: 1, types: TAXONOMY } as TypesFile, meta);
	expect(s.readWant('supper')).toBeNull();
});
