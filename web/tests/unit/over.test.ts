/**
 * No page made in advance and no first screen shows a special that is over. The measure is the same as in ends.test.ts: on a later day a page must say
 * what a page would say that was made on that day without another visit to a store. Run with: bun test web/tests/unit
 */
import { afterAll, describe, expect, test } from 'bun:test';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { addDays } from '@tt/shared/format';
import { RECIPES } from '@tt/shared/meals/recipes/index';
import { rankBasket } from '@tt/shared/optimise';
import type { BasketFile, IndexFile, Meta, TypesFile } from '@tt/shared/types';
import { buildBasket, type Staple } from '../../../pipeline/basket.ts';
import { DEMO_DAY } from '../../../pipeline/demo.ts';
import { build } from '../../../pipeline/export/build.ts';
import { mealsAhead } from '../../../pipeline/export/meals.ts';
import type { Source, SrcItem, SrcProduct, SrcRow } from '../../../pipeline/export/source.ts';
import { buildMeals } from '../../../pipeline/meals/build.ts';
import { Engine } from '../../src/lib/engine.ts';
import { frontStaples } from '../../src/lib/front-made.ts';
import { af } from '../../src/lib/i18n/af.ts';
import { en as enWords } from '../../src/lib/i18n/en.ts';
import { ahead, basketOn, mealsOn, onDay, running, staplesOn } from '../../src/lib/later.ts';
import { recipesAhead, recipesMade } from '../../src/lib/meals/made.ts';
import { GROCERIES } from '../../src/lib/pages/groceries.ts';
import { groceryMade, groceryPage, NOBODY, pairsMade } from '../../src/lib/pages/make.ts';
import type { GroceryMade } from '../../src/lib/pages/types.ts';
import { engineOf, stores } from './ending.ts';

const DAYS = [DEMO_DAY, '2026-12-31'], NEXT = [0, 1, 2, 3, 4], folder = mkdtempSync(path.join(tmpdir(), 'tt-over-'));
afterAll(() => rmSync(folder, { recursive: true, force: true }));

test('looking ahead: only the days on which something changes, up to the limit', () => {
	const ends: Record<string, string> = { '2026-12-31': '2026-12-31', '2027-01-01': '2027-01-02', '2027-01-03': '2027-01-04' }, seen: string[] = [];
	const made = ahead('2026-12-31', (d) => { seen.push(d); return { ends: ends[d] ?? null, n: d < '2027-01-03' ? 1 : 2 }; }, (m) => m.ends);
	expect(seen).toEqual(['2026-12-31', '2027-01-01', '2027-01-03', '2027-01-05']);
	expect(made.later.map((l) => l.from)).toEqual(['2027-01-01', '2027-01-03', '2027-01-05']);
	expect(ahead('2026-12-31', () => 1, () => '2026-12-31').later).toEqual([]); // something ends, and the page stays the same
	expect(ahead('2026-12-31', (d) => d, () => '2027-01-20').later).toEqual([]); // too far away
	expect(onDay('a', [{ from: '2027-01-01', is: null }], '2026-12-31')).toBe('a'); expect(onDay<string | null>('a', [{ from: '2027-01-01', is: null }], '2027-01-02')).toBeNull();
});

describe.each(DAYS)('made on %s', (day) => {
	const phone = engineOf(stores(day)), later = NEXT.map((n) => ({ today: addDays(day, n), fresh: engineOf({ ...stores(day), day: addDays(day, n) }) }));
	test('a grocery page has the prices of a page made that day', () => {
		let turned = 0, pages = 0;
		for (const g of GROCERIES) {
			const p = groceryMade(g, phone); if (!p) continue;
			pages++;
			for (const { today, fresh } of later) {
				const is = onDay<typeof p | null>(p, p.later as never, today), want = groceryPage(g, fresh);
				expect([g.slug, today, is && [is.stores, is.top, is.sizes, is.unitLabel]]).toEqual([g.slug, today, want && [want.stores, want.top, want.sizes, want.unitLabel]]);
				for (const l of is ? [...is.stores, ...is.top, ...is.sizes] : []) expect(!l.until || l.until >= today).toBe(true);
				if (is !== p) turned++;
			}
		}
		expect(pages).toBeGreaterThan(3); expect(turned).toBeGreaterThan(3);
	});
	test('the front page has the prices that the search then gives', () => {
		const tags = frontStaples(phone), of = (l: { q: string; unitPrice: number; stores: { id: number; offer: { store: string } }[] }[]) => l.map((x) => [x.q, x.unitPrice, x.stores.map((s) => [s.id, s.offer.store])]);
		for (const { today, fresh } of later) expect(of(staplesOn(tags, today))).toEqual(of(fresh.staples(NOBODY)));
		expect(tags.some((t) => t.stores.some((s) => s.from))).toBe(true);
	});
	test('a recipe costs what it would cost on a page made that day', () => {
		const file = mealsAhead(build(stores(day))), at = file.ingredients.length ? build(stores(day)).meta.stores.filter((s) => s.ok).map((s) => s.id) : [], made = recipesAhead(RECIPES, file, at);
		const pay = (p: { store: string; serving: number; till: number; stores: object[] } | null) => p && [p.store, p.serving, p.till, p.stores];
		for (const n of NEXT) {
			const today = addDays(day, n), want = recipesMade(RECIPES, buildMeals(build({ ...stores(day), day: today })), at);
			expect(made.map((m) => [m.id, pay(onDay(m.price, m.later, today))])).toEqual(want.map((m) => [m.id, pay(m.price)]));
		}
		expect(made.some((m) => m.later)).toBe(true);
	});
	test('the basket file knows the days ahead, and the phone uses them', () => {
		const b = buildBasket(stores(day));
		for (const n of NEXT) { const today = addDays(day, n), had = basketOn(b, today); expect(had.days.at(-1)!.stores).toEqual(buildBasket({ ...stores(day), day: today }).days.at(-1)!.stores); expect(had.days.at(-1)!.day).toBe(day); }
		expect(b.later!.length).toBeGreaterThan(0);
	});
});

test('specials on the front page go when they end; one without an end date stays', () => expect(running([{ ends: '2026-12-31' }, { ends: '2027-01-01' }, { ends: null }], '2027-01-01')).toEqual([{ ends: '2027-01-01' }, { ends: null }]));

const D = '2026-12-31', on = (n: number) => addDays(D, n);
const row = (x: Partial<SrcRow> = {}): SrcRow => ({ day: D, price: 3000, was: null, cardPrice: null, promo: null, inStock: true, ...x });
const product = (id: number): SrcProduct => ({ id, slug: `p${id}`, name: `Umfula White Rice ${id} 1kg`, brand: 'Umfula', type: 'rice', variant: null, attrs: { rice: 'white' }, qty: 1000, unit: 'g', packs: 1 });
const item = (id: number, productId: number, store: string, r: SrcRow, promoEnds: string | null = null): SrcItem => ({ id, store, name: `Umfula Rice ${productId} 1kg`, url: 'https://example.com/x', perKg: false, firstSeen: D, lastSeen: D, productId, card: null, promoEnds, rows: [r] });
const small = (items: SrcItem[], day = D): Source => { const s = stores(D); return { ...s, day, historyFrom: D, items, products: [...new Set(items.map((i) => i.productId!))].map(product), stores: s.stores.map((x) => ({ ...x, lastDay: D })) }; };

describe('a product that one store lists twice', () => {
	// The cheaper one ends today, the next in two days, the last has no end.
	const items = [item(1, 1, 'pnp', row({ price: 2000, was: 4000 }), D), item(2, 1, 'pnp', row({ price: 2500, was: 4000 }), on(2)), item(3, 1, 'pnp', row({ price: 3000 })), item(4, 1, 'checkers', row({ price: 2800 }))];
	test('the other price takes over, one after the other, as new files would have it', () => {
		const phone = engineOf(small(items)), at = (e: Engine, today: string) => e.rowsById([1], { ...NOBODY, today })[0]!.offers.map((o) => [o.store, o.each, o.stale]);
		expect([0, 1, 2, 3].map((n) => at(phone, on(n)).find((o) => o[0] === 'pnp')![1])).toEqual([2000, 2500, 2500, 3000]);
		for (const n of [3, 1, 0, 2]) expect(at(phone, on(n))).toEqual(at(engineOf(small(items, on(n))), on(n))); // back in time too: a clock put right
	});
	test('two that end together leave nothing, and an older file format still reads', () => {
		const phone = engineOf(small([item(1, 1, 'pnp', row({ price: 2000, was: 4000 }), D), item(2, 1, 'pnp', row({ price: 2500, was: 4000 }), D)]));
		expect(phone.rowsById([1], { ...NOBODY, today: on(1) })[0]!.offers).toMatchObject([{ each: 2000, stale: true, ended: D }]);
		expect(build(small(items.slice(0, 1))).index.products[0]![9][0]).toHaveLength(7);
	});
	test('meals use the other price too', () => {
		const b = build(small(items)), f = mealsAhead(b), prices = (n: number) => mealsOn(f, on(n)).ingredients.flatMap((i) => (i.packs.pnp ?? []).map((p) => p.price));
		expect([0, 1, 3].map((n) => [...new Set(prices(n))])).toEqual([[2000], [2500], [3000]]);
	});
});

describe('the basket', () => {
	const staples: Staple[] = [{ key: 'rice', name: 'Rice', type: 'rice', attrs: {}, qty: 1000, unit: 'g' }], last = (b: BasketFile) => Object.fromEntries(Object.entries(b.days.at(-1)!.stores).map(([s, x]) => [s, x.items[0]]));
	const items = [item(1, 1, 'pnp', row({ price: 2000, was: 4000 }), D), item(2, 2, 'pnp', row({ price: 3500 })), item(3, 3, 'checkers', row({ price: 3000, cardPrice: 1500 }), D)];
	test('a special that is over does not count, the next price at that store does; the normal price next to a card price stays', () => {
		const b = buildBasket(small(items), staples);
		expect(last(b)).toEqual({ pnp: 2000, checkers: 3000 }); expect(last(basketOn(b, on(1)))).toEqual({ pnp: 3500, checkers: 3000 });
		expect(last(buildBasket(small(items, on(1)), staples))).toEqual({ pnp: 3500, checkers: 3000 });
		expect(rankBasket(b)!.stores[0]!.store).toBe('pnp'); expect(rankBasket(basketOn(b, on(1)))!.stores[0]!.store).toBe('checkers');
	});
	test('nothing ends: no extra days in the file, and the file stays the same object', () => { const b = buildBasket(small(items.slice(1, 2)), staples); expect(b.later).toBeUndefined(); expect(basketOn(b, on(5))).toBe(b); });
});

describe('two stores', () => {
	const meta = { builtAt: 'x', day: D, historyFrom: D, counts: {}, stores: ['Ay', 'Bee'].map((name) => ({ id: name.toLowerCase(), name, lastDay: D, ok: true, note: '', cards: [], items: 1, colour: '#000' })) } as unknown as Meta;
	const types = { v: 1, types: [{ slug: 'rice', name: 'Rice', aisle: 'Food cupboard', synonyms: ['rice'], unit: 'g', attrs: {}, keyAttrs: [] }] } as unknown as TypesFile;
	// Ay is cheaper for 400 of 600, until its specials end today; of the rest 150 are cheaper at Bee.
	const index = (ending: number) => ({ v: 1, products: Array.from({ length: 600 }, (_, i) => [i + 1, `Rice ${i} 1kg`, 'X', 0, '', '', 1000, 1, 1, [i < ending ? [0, 1000, 0, 0, 0, 1, 0] : [0, i < 400 ? 1000 : 2000, 0, 0, 0, 0], [1, i < 550 && i >= 400 ? 1500 : 2000, 0, 0, 0, 0]]]) }) as unknown as IndexFile;
	const groceries = Array.from({ length: 10 }, (_, i) => ({ slug: `g${i}`, unitLabel: 'per kg', stores: [{ store: 'ay', unitPrice: 1 }, { store: 'bee', unitPrice: 2 }] })) as unknown as GroceryMade[];
	test('the winner is counted again without the prices that are over, and the page stays', () => {
		const [p] = pairsMade(new Engine(index(390), types, meta), groceries, null);
		expect(p).toMatchObject({ slug: 'ay-vs-bee', shared: 600, aCheaper: 400, bCheaper: 150, later: [{ from: '2027-01-01', is: { shared: 210, aCheaper: 10, bCheaper: 150 } }] });
		expect(pairsMade(new Engine(index(390), types, { ...meta, day: '2027-01-01' }), groceries, null)).toHaveLength(1);
	});
	test('a handful of ended specials changes nothing on the page', () => expect(pairsMade(new Engine(index(5), types, meta), groceries, null)[0]!.later).toBeUndefined());
	test('another best price in the everyday list does', () => {
		const g = [{ ...groceries[0]!, later: [{ from: '2027-01-01', is: { ...groceries[0]!, stores: [{ store: 'ay', unitPrice: 3 }, { store: 'bee', unitPrice: 2 }] } }] } as GroceryMade, ...groceries.slice(1)];
		expect(pairsMade(new Engine(index(5), types, meta), g, null)[0]!.later).toMatchObject([{ from: '2027-01-01', is: { groceries: [{ a: 3, b: 2 }, ...groceries.slice(1).map(() => ({ a: 1, b: 2 }))] } }]);
	});
});

// ---------------------------------------------------------------- what is on the pages
const line = (id: number, store: string, unitPrice: number, x: object = {}) => ({ id, name: `Milk ${id}`, store, each: unitPrice, buy: null, unitPrice, qty: 1000, unit: 'ml', packs: 1, perKg: false, special: false, seen: '2026-12-30', ...x });
const page = (first: object[], products: number) => ({ slug: 'full-cream-milk', aisle: 'Dairy & eggs', unitLabel: 'per litre', products, stores: first, top: first, sizes: [], middle: 2000, vat0: true });
const over = line(1, 'pnp', 1234, { special: true, until: '2027-01-02' }), stays = [line(2, 'checkers', 1567), line(3, 'shoprite', 1789)];
const price = (serving: number) => ({ store: 'pnp', serving, used: serving * 4, till: serving * 5, cupboard: 0, home: [], parts: {}, lines: [], stores: [{ store: 'pnp', till: serving * 5 }], from: '2026-12-30', to: '2026-12-30' });
const pair = (aCheaper: number, bCheaper: number) => ({ slug: 'checkers-vs-pick-n-pay', a: 'checkers', b: 'pnp', shared: 600, aCheaper, bCheaper, same: 0, gap: 0.1, aisles: [], groceries: [], basket: null });
const files = {
	'pages.json': { day: '2026-12-30', built: '2026-12-31', historyFrom: '2026-12-01', groceries: [{ ...page([over, ...stays], 40), later: [{ from: '2027-01-03', is: page(stays, 39) }, { from: '2027-01-06', is: null }] }], pairs: [{ ...pair(100, 500), later: [{ from: '2027-01-03', is: pair(500, 100) }] }] },
	'recipes.json': [{ id: 'pap-mince-gravy', price: price(1111), food: null, later: [{ from: '2027-01-03', is: price(2222) }] }, { id: 'umngqusho', price: price(3333), food: null }],
	'front.json': { day: '2026-12-31', builtAt: 'x', historyFrom: '2026-12-01', mb: 1, traps: [], stores: [['pnp', 'Pick n Pay'], ['checkers', 'Checkers'], ['shoprite', 'Shoprite']].map(([id, name]) => ({ id, name, colour: '#000', items: 1, lastDay: '2026-12-30', ok: true, note: '', cards: [] })), staples: [] }
};
for (const [f, v] of Object.entries(files)) writeFileSync(path.join(folder, f), JSON.stringify(v));
/** One list line whose special ended at Pick n Pay, one that nobody sells. */
writeFileSync(path.join(folder, 'plan.json'), JSON.stringify({
	items: [{ key: 'a', productId: 1, count: 1, label: 'Umfula rice' }, { key: 'b', productId: 2, count: 1, label: 'Moon cheese' }, { key: 'c', productId: 3, count: 1, label: 'Salt' }, { key: 'd', want: { text: 'Tastic rice', type: 'rice', attrs: {} }, count: 1, label: 'Tastic rice' }],
	lines: [{ key: 'a', ended: { store: 'pnp', day: '2026-12-31' }, over: [{ store: 'pnp', day: '2026-12-31' }] }, { key: 'b' }, { key: 'c', pick: {} }, { key: 'd' }],
	best: { stores: ['pnp'], total: 100, ranked: 100, picks: [{ key: 'c', name: 'Salt', packs: 1, cost: 100, store: 'pnp', needs: { card: null, buy: null } }], missing: [{ key: 'a', text: 'Umfula rice' }, { key: 'b', text: 'Moon cheese' }, { key: 'd', text: 'Tastic rice', unseen: ['pnp'] }] }, nowhere: [{ key: 'a', text: 'Umfula rice' }, { key: 'b', text: 'Moon cheese' }, { key: 'd', text: 'Tastic rice', unseen: ['pnp', 'checkers'] }]
}));
const best = (store: string, seen: string) => ({ id: 1, name: 'Umfula Milk 1L', size: '1 l', offer: { store, each: 1500, shelf: 1500, unitPrice: 1.5, needs: { card: null, buy: null }, special: false, onSpecial: false, stale: false, inStock: true, perKg: false, seen } });
writeFileSync(path.join(folder, 'answer.json'), JSON.stringify({ title: 'Milk', stores: [best('pnp', '2025-12-30'), best('checkers', '2025-12-29'), best('shoprite', '2026-12-30')], factor: 1000, unitLabel: 'per litre', day: '2026-12-31' }));
const EN = '/prices/full-cream-milk', AF = '/af/pryse/volroommelk', RECIPE = '/recipes/pap-mince-gravy';
const run = Bun.spawnSync([process.execPath, path.join(import.meta.dir, 'render.ts'), folder, EN, AF, '/prices', '/compare', '/compare/checkers-vs-pick-n-pay', '/recipes', RECIPE, '/recipes/umngqusho', '/plan', '/answer', '/sitemap.xml']);
if (run.exitCode) throw new Error(run.stderr.toString());
const html = JSON.parse(run.stdout.toString()) as Record<string, { head: string; body: string }>;
const words = (s: string) => s.replace(/<!--.*?-->/gs, '').replace(/<[^>]+>/g, ' ').replace(/[\s\u00a0]+/g, ' ');
/** What a reader sees without a script. */
function see(at: string): string {
	return words(html[at]!.body.replace(/<template[\s\S]*?<\/template>/g, ''));
}
const turns = (at: string) => [...html[at]!.body.matchAll(/<template data-from="([^"]+)">([\s\S]*?)<\/template>/g)].map((m) => ({ from: m[1]!, text: words(m[2]!) }));

describe('the pages themselves', () => {
	test('without a script: the price with its last day, in both languages', () => {
		expect(see(EN)).toContain('R12 .34 per litre'); expect(see(EN)).toContain('special until 2 Jan 2027'); expect(see(EN)).not.toContain('ended on');
		expect(see(AF)).toContain('aanbieding tot 2 Jan 2027'); expect(see('/prices')).toContain('special until 2 Jan 2027');
		expect(see(RECIPE)).toContain('A special in these prices ends on 2 January 2027.'); expect(see('/compare/checkers-vs-pick-n-pay')).toContain('This count holds until 2 January 2027');
	});
	test('from the day after: another winner, the reason, and nothing of the old price', () => {
		for (const [at, said] of [[EN, 'ended on 2 January 2027'], [AF, 'op 2 Januarie 2027 geëindig']] as const) {
			const [first, none, one, two] = turns(at); // the heading, then the page
			expect([first!.text, none!.text].map((x) => x.trim())).toEqual(at === EN ? ['Cheapest full cream milk at 2 SA stores', 'Prices of full cream milk'] : ['Goedkoopste volroommelk by 2 winkels', 'Pryse van volroommelk']);
			expect(one!.from).toBe('2027-01-03'); expect(one!.text).toContain(said); expect(one!.text).toMatch(/R15 [.,]67/); expect(one!.text).not.toMatch(/12 [.,]34|12[.,]34/);
			expect(two!.from).toBe('2027-01-06'); expect(two!.text).not.toMatch(/R\d/);
		}
		expect(turns('/prices').map((t) => t.from)).toEqual(['2027-01-03', '2027-01-06']); expect(turns('/prices')[0]!.text).toContain('R15.67'); expect(turns('/prices')[1]!.text).toContain('Price not known');
		const pay = turns(RECIPE)[0]!; expect(pay.text).toContain('R22 .22'); expect(pay.text).toContain('A special ended on 2 January 2027');
		expect(see('/compare/checkers-vs-pick-n-pay')).toContain('Pick n Pay is cheaper more often'); expect(turns('/compare/checkers-vs-pick-n-pay')[0]!.text).toContain('Checkers is cheaper more often');
		expect(turns('/recipes')[0]!.text.trim()).toBe('');
	});
	test('link previews and structured data say until when, or leave the price out', () => {
		const about = (at: string, name: string) => new RegExp(`(?:name|property)="${name}" content="([^"]*)"`).exec(html[at]!.head)?.[1] ?? '', facts = (at: string) => JSON.parse(/<script type="application\/ld\+json">(.*?)<\/script>/.exec(html[at]!.head)![1]!)['@graph'] as Record<string, any>[];
		for (const name of ['description', 'og:description']) { expect(about(EN, name)).toStartWith('R12.34 per litre at Pick n Pay until 2 January 2027:'); expect(about(RECIPE, name)).toContain('at Pick n Pay, until 2 January 2027.'); }
		expect(about(AF, 'og:description')).toStartWith('R12,34 per liter by Pick n Pay tot 2 Januarie 2027:');
		expect(about(RECIPE, 'og:title')).not.toMatch(/R\d/); expect(about('/recipes/umngqusho', 'og:title')).toContain('R33.33 a serving');
		expect(facts(RECIPE).find((x) => x['@type'] === 'Recipe')!.estimatedCost).toMatchObject({ value: '44.44', validThrough: '2027-01-02' }); expect(facts('/recipes/umngqusho').find((x) => x['@type'] === 'Recipe')!.estimatedCost.validThrough).toBeUndefined();
		// The pages were worked out on the 31st, though no store was read after the 30th.
		expect(facts(EN)[0]!.dateModified).toBe('2026-12-31'); expect(facts(RECIPE)[0]!.dateModified).toBe('2026-12-31');
		const map = html['/sitemap.xml']!.body; expect(map).toContain(`${EN}</loc><lastmod>2026-12-31<`); expect(map).toContain(`${RECIPE}</loc><lastmod>2026-12-31<`);
	});
	test('the plan does not say that nobody sells what only has no price now', () => {
		const text = words(html['/plan']!.body), [known, nobody] = text.split('None of your stores has');
		expect(known).toContain('No price right now Umfula rice The special at Pick n Pay ended on 31 Dec.'); expect(nobody).toContain('Moon cheese'); expect(nobody).not.toContain('Umfula');
		expect(text).toContain('Special ended on 31 Dec, price not known: Umfula rice'); expect(text).toContain('Not here: Moon cheese');
		// A line without a product of its own, where the only thing that fits lost its price.
		expect(known).toContain('Tastic rice We have not seen a new price at Pick n Pay, Checkers yet.'); expect(nobody).not.toContain('Tastic'); expect(text).toContain('No new price here yet: Tastic rice');
	});
});

test('the day a price was seen has its year when that is another year', () => {
	const text = words(html['/answer']!.body); expect(text).toContain('seen 30 Dec 2025'); expect(text).toContain('seen 29 Dec 2025'); expect(text).toMatch(/seen 30 Dec(?! 20)/);
});
test('two stores: what costs the same is only named when there is something', () => {
	expect(see('/compare/checkers-vs-pick-n-pay')).toMatch(/Pick n Pay for 500 \./); expect(html['/compare/checkers-vs-pick-n-pay']!.body).not.toContain('cost the same.');
	expect([enWords, af].map((w) => [0, 1, 7].map((n) => w.pages.counted(n).split('{y}**')[1]))).toEqual([['.', ', and **{same}** costs the same.', ', and **{same}** cost the same.'], ['.', ', en **{same}** kos dieselfde.', ', en **{same}** kos dieselfde.']]);
});

describe('theme.js puts the later words in place', () => {
	type Node = { text?: string; from?: string; content?: Node[]; parent?: Node[]; previousSibling?: Node; remove?: () => void; replaceWith?: (c: Node[]) => void; getAttribute?: () => string };
	const code = readFileSync(path.resolve(import.meta.dir, '../../static/theme.js'), 'utf8');
	/** A page with one part that turns on 1 and on 3 January. `site`: the time our own site gives; null without signal. */
	async function open(clock: string, site: string | null, fixed = true) {
		const part: Node[] = [], asked: string[] = [], heard = new Map<string, (e: object) => void>(); let now = Date.parse(clock);
		const node = (n: Node): Node => Object.defineProperty({ ...n, remove() { part.splice(part.indexOf(this as Node), 1); }, replaceWith(c: Node[]) { part.splice(part.indexOf(this as Node), 1, ...c); }, getAttribute: () => n.from! }, 'previousSibling', { get() { return part[part.indexOf(this) - 1]; } });
		part.push(node({}), node({ text: 'old' }), ...['2027-01-01', '2027-01-03'].map((from) => node({ from, content: [node({ text: `from ${from}` })] })));
		const doc = { currentScript: { dataset: {} }, readyState: 'loading', visibilityState: 'visible', documentElement: { dataset: {}, setAttribute() {}, hasAttribute: (a: string) => fixed && a === 'data-static' }, addEventListener: (t: string, f: (e: object) => void) => heard.set(t, f), querySelectorAll: () => part.filter((n) => n.from) };
		const get = async (url: string, o: { method: string }) => { asked.push(`${o.method} ${url}`); if (!site) throw new Error('offline'); return { ok: true, headers: new Headers({ date: new Date(site).toUTCString() }) }; };
		class Clock extends Date { static override now() { return now; } }
		new Function('document', 'fetch', 'Date', 'addEventListener', 'location', 'navigator', 'localStorage', 'window', code)(doc, get, Clock, () => {}, { pathname: '/prices', search: '' }, { language: 'en' }, { getItem: () => null, setItem() {} }, {});
		const text = async () => { await Bun.sleep(1); return part.filter((n) => n.text).map((n) => n.text); };
		heard.get('DOMContentLoaded')!({});
		return { text, asked, later: (t: string) => { now = Date.parse(t); heard.get('visibilitychange')!({}); } };
	}
	test('on the day itself nothing, and nothing is asked', async () => { const p = await open('2026-12-31T23:59:00+02:00', null); expect([await p.text(), p.asked]).toEqual([['old'], []]); });
	test('after midnight in South Africa the first, later the second, never two', async () => {
		const p = await open('2027-01-01T00:01:00+02:00', null); expect(await p.text()).toEqual(['from 2027-01-01']); expect(p.asked).toEqual(['HEAD /theme.js']);
		p.later('2027-01-04T08:00:00+02:00'); expect(await p.text()).toEqual(['from 2027-01-03']);
		expect(await (await open('2027-02-01T08:00:00+02:00', null)).text()).toEqual(['from 2027-01-03']);
	});
	test('a clock that runs ahead ends nothing: our own site knows the day', async () => expect(await (await open('2028-06-01T08:00:00+02:00', '2026-12-31T08:00:00+02:00')).text()).toEqual(['old']));
	test('pages of the app are left alone', async () => expect(await (await open('2027-01-04T08:00:00+02:00', null, false)).text()).toEqual(['old']));
});
