/** What a shopper saved: nothing may get lost, whatever the browser or another tab does. Run with: bun test web/tests/unit */
import { beforeEach, expect, test } from 'bun:test';
import { refuse, storage, tell } from './runes.ts';

const { mine, storageFailed, packList, unpackList, cleanItem, nowId } = await import('../../src/lib/store.svelte.ts'), { watch } = await import('./watch.svelte.ts');
const thing = (n: number) => ({ productId: n, count: 1, done: false, label: `Thing ${n}` });
const onPhone = () => JSON.parse(storage.getItem('tt.list') ?? '[]').map((i: { productId: number }) => i.productId);

beforeEach(() => { refuse.clear(); mine.wipe(); });

test('a screen that asked for an old number asks again when the new numbers come in, as on a first visit', async () => {
	const seen: number[] = [], stop = watch(() => void seen.push(nowId(900001)));
	await Bun.sleep(5); expect(seen).toEqual([900001]);
	mine.follow([[900001, 1]]); await Bun.sleep(5); expect(seen).toEqual([900001, 1]);
	mine.follow([]); stop();
});

test('"not saved" stays until the list itself is saved, whatever else is saved in between', () => {
	refuse.add('tt.list');
	mine.add(thing(1));
	expect(storageFailed()).toBe(true);
	mine.setPrefs({ tripCost: 2000 });
	expect(storageFailed()).toBe(true);
	refuse.clear();
	mine.add(thing(2));
	expect(storageFailed()).toBe(false);
	expect(onPhone()).toEqual([1, 2]);
});

test('a page that comes back with the Back button has what was added on the pages after it', () => {
	mine.add(thing(1));
	storage.setItem('tt.list', JSON.stringify([...JSON.parse(storage.getItem('tt.list')!), { key: 'p2', ...thing(2) }])); // on a later page, while this one was asleep
	tell('pageshow', { persisted: true });
	mine.add(thing(3));
	expect(onPhone()).toEqual([1, 2, 3]);
});

test('after a file is brought back, "undo" can not put the list and the habits of before over it', () => {
	const file = JSON.stringify({ app: 'trolley-truth', v: 1, prefs: {}, list: [{ key: 'p9', ...thing(9) }], alerts: [], regulars: [{ item: thing(9), label: 'Thing 9', times: 4, last: '2026-12-01' }] });
	mine.add(thing(1));
	mine.tick('p1', true);
	mine.finishShop('2026-12-24');
	mine.setAt('checkers');
	expect(mine.restore(file)).toEqual({ items: 1, alerts: 0 });
	expect([mine.before, mine.at]).toEqual([null, null]);
	mine.takeBack();
	expect(mine.items.map((i) => i.productId)).toEqual([9]);
	expect(mine.regulars.map((r) => r.times)).toEqual([4]);
});

test('a list in a link comes out as it went in, and nonsense does no harm', () => {
	const want = cleanItem({ count: 2, want: { text: 'Melk, 2 ℓ', type: 'milk-fresh', attrs: { fat: 'full-cream' }, qty: 2000, unit: 'ml', words: ['vars'] } })!;
	const list = [cleanItem(thing(5))!, want];
	expect(unpackList(packList(list))).toEqual(list);
	const link = (v: unknown) => btoa(JSON.stringify(v));
	for (const bad of ['', '%', 'e30', link({}), link(null), link('x')]) expect(unpackList(bad)).toBeNull();
	expect(unpackList(link([null, 1, [], [{}], [-1, 1], ['', 1]]))).toEqual([]);
	expect(unpackList(link([['x'.repeat(999), 1e9, 'constructor', { ['__proto__']: 'a', b: { c: 1 } }, -5, 'tons']]))![0]).toEqual({ key: expect.any(String), want: { text: 'x'.repeat(80), type: 'constructor', attrs: {} }, count: 1, done: false, label: 'x'.repeat(200) });
	expect(unpackList(link(Array.from({ length: 5000 }, (_, i) => [i + 1, 1, 'x'])))!.length).toBe(2000);
});
