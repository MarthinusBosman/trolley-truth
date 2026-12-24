/**
 * Specials that end while the files on the phone are of an earlier day. The measure for all of it: a phone with yesterday's files must answer exactly
 * what new files would have made it answer, had they been made today without another visit to a store. Run with: bun test web/tests/unit
 */
import { afterEach, beforeEach, describe, expect, setSystemTime, test } from 'bun:test';
import { addDays } from '@tt/shared/format';
import { needsOf, Till, usualCupboard } from '@tt/shared/meals/price';
import type { MealsFile } from '@tt/shared/meals/types';
import { brandFiles, kindFiles, startFile, wordFiles } from '@tt/shared/start';
import type { BrandFile, KindFile, ListItem, WordFile } from '@tt/shared/types';
import { DEMO_DAY, demoSource } from '../../../pipeline/demo.ts';
import { build } from '../../../pipeline/export/build.ts';
import { mealsAhead } from '../../../pipeline/export/meals.ts';
import type { Source } from '../../../pipeline/export/source.ts';
import { buildMeals } from '../../../pipeline/meals/build.ts';
import { Engine, Needs } from '../../src/lib/engine.ts';
import { mealsOn } from '../../src/lib/later.ts';
import type { Row, Shopper } from '../../src/lib/model.ts';
import './runes.ts';

const { data, meals, search, setClock, start, toMidnight } = await import('../../src/lib/data.svelte.ts');

/** The demo stores moved to another day, with specials that end on that day and on each of the three after it. */
function stores(day = DEMO_DAY): Source {
	const s = demoSource(), by = (Date.parse(day) - Date.parse(DEMO_DAY)) / 86_400_000, at = (d: string) => addDays(d, by);
	return {
		...s, day, historyFrom: at(s.historyFrom), gaps: {}, stores: s.stores.map((x) => ({ ...x, lastDay: x.lastDay && at(x.lastDay) })),
		items: s.items.map((i) => ({ ...i, firstSeen: at(i.firstSeen), lastSeen: at(i.lastSeen), promoEnds: i.promoEnds && addDays(day, i.id % 4), rows: i.rows.map((r) => ({ ...r, day: at(r.day) })) }))
	};
}
const engineOf = (s: Source) => { const b = build(s); return new Engine(b.index, b.types, b.meta); };
const who: Shopper = { stores: [], cards: [] }, SEARCHES = ['full cream milk', 'bread', 'rice', 'maize meal', 'sugar 2kg', 'cooking oil', 'eggs', 'chicken', 'coffee', 'umfula', 'toothpaste', 'nappies', 'fruit', 'meat'];
const list = (e: Engine): ListItem[] => [...SEARCHES.slice(0, 8).flatMap((q, i) => { const w = e.readWant(q); return w?.want ? [{ key: `w${i}`, want: w.want, count: 1 + (i % 3) }] : []; }), ...e.items.filter((_, i) => i % 40 === 0).map((c) => ({ key: `p${c.id}`, productId: c.id, count: 1 }))];
/** Everything the phone can be asked; how long it took is no part of the answer. */
function answers(e: Engine, me: Shopper): string {
	const all = [SEARCHES.map((q) => e.search(q, {}, me, 5000)), SEARCHES.map((q) => e.suggest(q, me)), e.staples(me), e.listLines(list(e), me), e.plan(list(e), me, 3000), e.items.filter((_, i) => i % 15 === 0).map((c) => [e.swaps(c.id, me), e.standing(c.id, me), e.rowsById([c.id], me)])];
	return JSON.stringify(all, (k, v) => (k === 'ms' ? 0 : v instanceof Map ? [...v] : v));
}

describe('search, list, swaps', () => {
	test('yesterday’s files on the days after give the answers that new files would give', () => {
		const phone = engineOf(stores()), first = answers(phone, { ...who, today: DEMO_DAY });
		expect(first).toBe(answers(engineOf(stores()), who)); // on the day itself nothing is different
		for (const n of [1, 2, 3]) {
			const today = addDays(DEMO_DAY, n), have = answers(phone, { ...who, today });
			expect(have === answers(engineOf({ ...stores(), day: today }), who)).toBe(true);
			expect(have).not.toBe(first);
		}
		// The clock was a few days ahead and is put right: the specials are back.
		expect(answers(phone, { ...who, today: DEMO_DAY }) === first).toBe(true);
	});
	test('the buttons of a vague word lose an ended special too', () => {
		const phone = engineOf(stores()), prices = (e: Engine, today?: string) => JSON.stringify(['fruit', 'meat', 'chicken'].map((q) => e.search(q, {}, { ...who, today }).ask.map((c) => [c.label, c.offer.store, c.offer.unitPrice, c.q])));
		expect(JSON.parse(prices(phone)).flat().length).toBeGreaterThan(2); // the demo stores do have something to ask about
		for (const n of [0, 1, 2, 3]) { const today = addDays(DEMO_DAY, n); expect(prices(phone, today)).toBe(prices(engineOf({ ...stores(), day: today }))); }
	});
	test('a first visit, with only the small files, gives the same answers after midnight', () => {
		const b = build(stores()), parts = [b.index.products], start = startFile(parts, b.types.types, 'x'), files = new Map<string, KindFile | BrandFile | WordFile>([...[...kindFiles(parts, b.types.types, 'x')].map(([k, f]) => [`k/${k}`, f] as const), ...[...brandFiles(parts, 'x')].map(([k, f]) => [`b/${k}`, f] as const), ...[...wordFiles(parts, 'x')].map(([k, f]) => [`w/${k}`, f] as const)]);
		const whole = new Engine(b.index, b.types, b.meta), phone = new Engine(null, b.types, b.meta, start), clean = (x: unknown) => JSON.stringify(x, (k, v) => (k === 'ms' ? 0 : v));
		// One phone for all days: files that came in before midnight count too.
		for (const n of [0, 1, 3]) for (const q of SEARCHES) {
			const me = { ...who, today: addDays(DEMO_DAY, n) };
			for (;;) try { expect(clean(phone.search(q, {}, me)) === clean(whole.search(q, {}, me))).toBe(true); break; } catch (e) { if (!(e instanceof Needs) || !e.files) throw e; for (const f of e.files) phone.take(f, files.get(f)!); }
		}
		expect(phone.whole).toBe(false);
	});
	test('over the new year', () => {
		const day = '2026-12-31', today = '2027-01-01', phone = engineOf(stores(day)), first = answers(phone, { ...who, today: day }), have = answers(phone, { ...who, today });
		expect(have === answers(engineOf({ ...stores(day), day: today }), who)).toBe(true);
		expect(have === first).toBe(false);
	});
	test('a clock that is behind the files changes nothing, and nonsense neither', () => {
		const phone = engineOf(stores()), first = answers(phone, who);
		for (const today of ['2020-01-01', addDays(DEMO_DAY, -1), 'nonsense', '']) expect(answers(phone, { ...who, today }) === first).toBe(true);
		// Files with specials that were over when they were made: an old clock does not bring those back.
		const later = { ...stores(), day: addDays(DEMO_DAY, 2) }, over = engineOf(later), then = answers(over, who);
		expect(answers(over, { ...who, today: DEMO_DAY }) === then).toBe(true);
	});

	const meta = { v: 1, day: DEMO_DAY, builtAt: 'x', historyFrom: DEMO_DAY, counts: {}, stores: [{ id: 'a', name: 'A', lastDay: DEMO_DAY, cards: [{ id: 'card', name: 'Card' }] }, { id: 'b', name: 'B', lastDay: DEMO_DAY, cards: [] }] } as never;
	const types = { v: 1, types: [{ slug: 'rice', name: 'Rice', aisle: 'Food cupboard', synonyms: ['rice'], unit: 'g', attrs: {}, keyAttrs: [] }] } as never;
	// 1: R20 instead of R30 for everyone. 2: R40, R22 with the card. 3: at R35, no special. 4: R31 instead of R50 for everyone, R29 with the card.
	const small = () => new Engine({ v: 1, products: [[1, 'Umfula Rice 1kg', 'Umfula', 0, '', '', 1000, 1, 1, [[0, 2000, 0, 0, 0, 1, 0]]], [2, 'Bergview Rice 1kg', 'Bergview', 0, '', '', 1000, 1, 1, [[0, 4000, 2200, 0, 0, 1 | 32, 0]]], [3, 'Karoo Rice 1kg', 'Karoo', 0, '', '', 1000, 1, 1, [[1, 3500, 0, 0, 0, 0]]], [4, 'Sunny Rice 1kg', 'Sunny', 0, '', '', 1000, 1, 1, [[0, 3100, 2900, 0, 0, 1, 0]]]] } as never, types, meta);
	const me = (n: number): Shopper => ({ stores: [], cards: ['card'], today: addDays(DEMO_DAY, n) }), offer = (rows: Row[], id: number) => rows.find((r) => r.id === id)!.offers[0]!;
	test('an ended special does not win, does not vanish, and shows the normal price only when we saw it', () => {
		const e = small(), before = e.search('rice', {}, me(0)), after = e.search('rice', {}, me(1));
		expect([before.winner!.id, after.winner!.id, before.total, after.total]).toEqual([1, 3, 4, 4]);
		expect(offer(before.rows, 1).ended).toBeUndefined();
		expect(offer(after.rows, 1)).toMatchObject({ ended: DEMO_DAY, stale: true, special: false, onSpecial: false }); expect(offer(after.rows, 1).normal).toBeUndefined();
		expect(offer(after.rows, 2)).toMatchObject({ ended: DEMO_DAY, normal: true, each: 4000, needs: { card: null, buy: null } });
		expect(offer(after.rows, 4).each).toBe(2900); expect(offer(after.rows, 4).normal).toBeUndefined(); // R31 was no normal price
		expect(after.stores.map((s) => s.offer.store)).toEqual(['b']);
	});
	test('the list says which special ended, instead of that no store has it', () => {
		const e = small(), items: ListItem[] = [{ key: 'k', productId: 1, count: 1 }];
		expect(e.listLines(items, me(0))[0]).toMatchObject({ pick: { cost: 2000 } }); expect(e.listLines(items, me(0))[0]!.ended).toBeUndefined();
		expect(e.listLines(items, me(1))[0]).toMatchObject({ pick: null, ended: { store: 'a', day: DEMO_DAY } });
	});
	test('a suggestion names no price that is over', () => {
		const note = (n: number) => small().suggest('umfula rice', me(n)).find((s) => s.kind === 'product')!.note;
		expect(note(0)).toContain('R20.00'); expect(note(1)).toBe('');
	});
});

describe('meals', () => {
	/** What every recipe costs at every store. */
	const bills = (f: MealsFile, cards: string[]) => { const t = new Till(f.ingredients, { stores: ['pnp', 'checkers', 'shoprite', 'woolworths'], cards, have: usualCupboard(f.ingredients) }); return JSON.stringify(f.recipes.map((r) => [r.id, [2, 4, 9].map((n) => t.bills(needsOf(r, n)).map((b) => [b.store, b.till, Math.round(b.used), b.missing]))])); };
	test('yesterday’s file gives today’s prices, with and without cards', () => {
		const file = mealsAhead(build(stores())), first = bills(file, []); let moved = 0;
		expect(first).toBe(bills(buildMeals(build(stores())), []));
		const ids = (f: MealsFile) => f.ingredients.map((i) => [i.key, Object.entries(i.packs).map(([s, l]) => [s, l.map((p) => p.id)])]);
		expect(file.ingredients.some((i) => i.later)).toBe(true); expect(ids(mealsOn(file, DEMO_DAY))).toEqual(ids(buildMeals(build(stores()))));
		for (const n of [1, 2, 3]) {
			const today = addDays(DEMO_DAY, n), have = mealsOn(file, today), want = buildMeals(build({ ...stores(), day: today }));
			for (const cards of [[], ['smart-shopper', 'xtra-savings', 'wrewards']]) {
				const both = [have, want].map((f) => bills({ ...f, recipes: want.recipes.filter((r) => file.recipes.some((x) => x.id === r.id)) }, cards));
				expect(both[0] === both[1]).toBe(true);
			}
			if (bills(have, []) !== first) moved++;
		}
		expect(moved).toBeGreaterThan(0);
	});
	test('a file without end days stays the same object', () => { const f = buildMeals(build(stores())); expect(mealsOn(f, '2027-05-05')).toBe(f); });
});

describe('the clock of the phone', () => {
	const real = globalThis.fetch, asked: string[] = [];
	/** The time our own site gives; null: no signal. */
	const site = (time: string | null) => { globalThis.fetch = (async (url: string, init?: RequestInit) => { asked.push(`${init?.method ?? 'GET'} ${url}`); if (!time) throw new Error('offline'); return new Response(null, { headers: { date: new Date(time).toUTCString() } }); }) as never; };
	beforeEach(() => { asked.length = 0; data.meta = { builtAt: '2026-12-28T07:00:00+02:00', day: '2026-12-28', historyFrom: '2026-12-01', stores: [], counts: {} } as never; });
	afterEach(() => { globalThis.fetch = real; setSystemTime(); });

	test('the same day as the files: nothing is asked', async () => { setSystemTime(new Date('2026-12-28T12:00:00+02:00')); site(null); await setClock(); expect([data.now, asked]).toEqual(['2026-12-28', []]); });
	test('the day after, before the new files: the site agrees and yesterday is over', async () => { setSystemTime(new Date('2026-12-29T00:10:00+02:00')); site('2026-12-29T00:10:02+02:00'); await setClock(); expect([data.now, asked]).toEqual(['2026-12-29', ['HEAD /theme.js']]); });
	test('a clock that runs days or years ahead ends no special', async () => { for (const t of ['2026-12-31T12:00:00+02:00', '2031-01-01T12:00:00+02:00']) { setSystemTime(new Date(t)); site('2026-12-28T12:00:00+02:00'); await setClock(); expect([data.today, data.now]).toEqual(['2026-12-28', '2026-12-28']); } });
	test('a clock that is behind: the site knows, and without signal the day of the files is the least it can be', async () => {
		setSystemTime(new Date('2026-12-20T12:00:00+02:00')); site('2026-12-29T12:00:00+02:00'); await setClock(); expect(data.now).toBe('2026-12-29');
		setSystemTime(new Date('2026-12-28T12:00:00+02:00')); await setClock(); // put right
		setSystemTime(new Date('2026-12-20T12:00:00+02:00')); site(null); await setClock(); expect([data.today, data.now]).toEqual(['2026-12-20', '2026-12-28']);
	});
	test('an answer from before the files were made is not believed', async () => { setSystemTime(new Date('2026-12-29T12:00:00+02:00')); site('2026-12-02T12:00:00+02:00'); await setClock(); expect(data.now).toBe('2026-12-29'); });
	test('midnight is that of South Africa, also on new year’s eve', () => {
		for (const [at, day] of [['2026-12-31T21:59:30Z', '2027-01-01'], ['2026-12-31T22:00:00Z', '2027-01-02'], ['2027-01-01T05:00:00Z', '2027-01-02']] as const) {
			const t = Date.parse(at) + toMidnight(Date.parse(at)); expect(new Date(t).toISOString()).toBe(`${addDays(day, -1)}T22:00:01.000Z`);
		}
	});
	test('every question says which day it is, and so does the meals file', async () => {
		setSystemTime(new Date('2026-12-29T00:10:00+02:00')); site('2026-12-29T00:10:00+02:00'); await setClock();
		const sent: { fn: string; args?: unknown[] }[] = [];
		(globalThis as { ttWorker?: unknown }).ttWorker = { postMessage: (m: { fn: string }) => sent.push(m) };
		Object.defineProperty(globalThis.navigator, 'onLine', { value: true, configurable: true });
		start(); void search('milk', {}, who);
		expect(sent.find((m) => m.fn === 'search')!.args![2]).toEqual({ stores: [], cards: [], today: '2026-12-29' });
		const pack = { id: 1, name: 'x', size: 1, price: 1, cardPrice: null, card: null, deal: null, seen: '2026-12-28' }, file = { v: 1, day: '2026-12-28', recipes: [], ingredients: [{ key: 'rice', packs: { a: [{ ...pack, ends: '2026-12-28' }] }, later: { a: [{ ...pack, id: 2, from: '2026-12-29' }] } }] };
		globalThis.fetch = (async () => Response.json(file)) as never;
		expect((await meals()).ingredients[0]!.packs.a!.map((p) => p.id)).toEqual([2]); expect(await meals()).toBe(await meals());
	});
});
