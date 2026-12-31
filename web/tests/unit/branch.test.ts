/** Pick n Pay's prices come from one branch: every page with such a price says so once, and no page promises the cheapest of the whole country. Run with: bun test ./web/tests/unit */
import { afterAll, beforeAll, expect, test } from 'bun:test';
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { oneBranch } from '../../src/lib/branch.ts';
import { af } from '../../src/lib/i18n/af.ts';
import { en } from '../../src/lib/i18n/en.ts';
import type { GroceryPage, Line, Made, PairPage } from '../../src/lib/pages/types.ts';

const line = (store: string, unitPrice: number): Line => ({ id: 1, name: `Milk at ${store}`, store, each: unitPrice, buy: null, unitPrice, qty: 1000, unit: 'ml', packs: 1, perKg: false, special: false, seen: '2026-12-28' }) as unknown as Line;
const grocery = (slug: string, stores: string[]): GroceryPage => { const l = stores.map((s, i) => line(s, 1500 + i * 100)); return { slug, aisle: 'Dairy & eggs', unitLabel: 'per litre', products: 9, stores: l, top: l, sizes: [] } as unknown as GroceryPage; };
const pair = (a: string, b: string): PairPage => ({ slug: `${a}-vs-${b}`, a, b, shared: 600, aCheaper: 300, bCheaper: 200, same: 100, gap: 0.1, aisles: [], groceries: [] }) as unknown as PairPage;
const answer = (stores: string[]) => ({ title: 'Milk', factor: 1000, unitLabel: 'per litre', day: '2026-12-28', stores: stores.map((store, i) => ({ id: i + 1, name: `Milk at ${store}`, size: '1 l', offer: { store, each: 1500 + i, unitPrice: 1.5 + i, needs: { card: null, buy: null }, seen: '2026-12-28', perKg: false } })) });

let dir: string;
beforeAll(() => { dir = mkdtempSync(path.join(tmpdir(), 'tt-branch-')); });
afterAll(() => rmSync(dir, { recursive: true, force: true }));
function pages(made: Made, props: unknown, at: string[]): Record<string, { head: string; body: string }> {
	writeFileSync(path.join(dir, 'pages.json'), JSON.stringify(made)); writeFileSync(path.join(dir, 'answer.json'), JSON.stringify(props));
	const run = Bun.spawnSync([process.execPath, path.join(import.meta.dir, 'render.ts'), dir, ...at]); expect(run.stderr.toString()).toBe('');
	return JSON.parse(run.stdout.toString());
}
const count = (s: string, words: string) => s.split(words).length - 1;
const EN = en.fresh.oneBranch, AF = af.fresh.oneBranch;

test('a page with a Pick n Pay price says it once, also in Afrikaans', () => {
	const made = { day: '2026-12-28', historyFrom: '2026-12-23', groceries: [grocery('full-cream-milk', ['pnp', 'checkers', 'shoprite'])], pairs: [pair('checkers', 'pnp')] } as Made;
	const out = pages(made, answer(['checkers', 'pnp']), ['/prices', '/prices/full-cream-milk', '/compare', '/compare/checkers-vs-pnp', '/af/pryse/volroommelk', '/af/vergelyk/checkers-teenoor-pnp', '/answer']);
	for (const [at, p] of Object.entries(out)) expect([at, count(p.body, at.startsWith('/af') ? AF : EN)]).toEqual([at, 1]);
});
test('a page without one says nothing', () => {
	const made = { day: '2026-12-28', historyFrom: '2026-12-23', groceries: [grocery('full-cream-milk', ['woolworths', 'checkers', 'shoprite'])], pairs: [pair('checkers', 'shoprite')] } as Made;
	const out = pages(made, answer(['checkers', 'shoprite']), ['/prices', '/prices/full-cream-milk', '/compare', '/compare/checkers-vs-shoprite', '/answer']);
	for (const [at, p] of Object.entries(out)) expect([at, count(p.body, EN)]).toEqual([at, 0]);
	expect(oneBranch(['checkers', 'shoprite', 'woolworths', 'clicks', 'dischem'])).toBe(false);
});
test('recipes, the front page and "Where to shop" say it once when they have such a price, and only then', () => {
	const price = (...stores: string[]) => ({ store: stores[0], serving: 1111, used: 4444, till: 5555, cupboard: 0, home: [], parts: {}, lines: [], stores: stores.map((store) => ({ store, till: 5555 })), from: '2026-12-28', to: '2026-12-28' });
	const best = (store: string) => ({ id: 1, name: 'Milk 1L', size: '1 l', offer: { store, each: 1500, shelf: 1500, unitPrice: 1.5, needs: { card: null, buy: null }, special: false, onSpecial: false, stale: false, inStock: true, perKg: false, seen: '2026-12-28' } });
	const tag = (q: string, ...stores: string[]) => ({ q, name: q, factor: 1000, unitLabel: 'per litre', unitPrice: 1500, stores: stores.map(best) });
	const go = (a: string, b: string, hero: string[]) => {
		const put = (f: string, x: unknown) => writeFileSync(path.join(dir, f), JSON.stringify(x));
		put('recipes.json', [{ id: 'pap-mince-gravy', price: price('checkers', a), food: null }]);
		put('front.json', { day: '2026-12-28', builtAt: 'x', historyFrom: '2026-12-01', mb: 1, traps: [], stores: [], staples: [tag('milk', ...hero), tag('bread', b)] });
		put('plan.json', { items: [{ key: 'c', productId: 3, count: 1, label: 'Salt' }], lines: [{ key: 'c', pick: {} }], best: { stores: [a], total: 100, ranked: 100, picks: [{ key: 'c', name: 'Salt', packs: 1, cost: 100, store: a, needs: { card: null, buy: null } }], missing: [] }, nowhere: [] });
		const out = pages({ day: '2026-12-28', historyFrom: '2026-12-23', groceries: [], pairs: [] } as unknown as Made, answer(['checkers']), ['/recipes', '/recipes/pap-mince-gravy', '/plan', '/']);
		return Object.values(out).map((p) => count(p.body, EN));
	};
	expect(go('pnp', 'pnp', ['checkers', 'shoprite'])).toEqual([0, 1, 1, 1]); // the first recipe price is Checkers'
	expect(go('shoprite', 'pnp', ['checkers', 'pnp'])).toEqual([0, 0, 0, 1]); // the ticket says it, the list next to it not again
	expect(go('shoprite', 'shoprite', ['checkers', 'shoprite'])).toEqual([0, 0, 0, 0]);
});
/** Parts of a page: the page around them says it. */
const PARTS = new Set(['lib/ui/PriceRow.svelte', 'lib/ui/OtherPack.svelte', 'lib/ui/AskKind.svelte', 'lib/ui/ListRow.svelte', 'lib/ui/ListDock.svelte', 'lib/meals/Meal.svelte', 'lib/history/BasketWeeks.svelte', 'lib/ui/StepChart.svelte']);
test('every file that shows a store with a price knows about the branch', () => {
	const src = path.join(import.meta.dir, '../../src'), files = (readdirSync(src, { recursive: true }) as string[]).filter((f) => f.endsWith('.svelte'));
	const priced = files.filter((f) => { const s = readFileSync(path.join(src, f), 'utf8'); return /<Store |storeName\(/.test(s) && /<Price |\brand\(/.test(s); });
	expect(priced.length).toBeGreaterThan(12); expect(priced.filter((f) => !PARTS.has(f) && !readFileSync(path.join(src, f), 'utf8').includes('oneBranch('))).toEqual([]);
});
test('the heading names how many stores we compared, not the whole country, and is no longer than it was', () => {
	const made = { day: '2026-12-28', historyFrom: '2026-12-23', groceries: [grocery('full-cream-milk', ['pnp', 'checkers', 'shoprite'])], pairs: [] } as unknown as Made;
	const out = pages(made, answer(['pnp']), ['/prices/full-cream-milk', '/af/pryse/volroommelk']);
	expect(out['/prices/full-cream-milk']!.body).toContain('Cheapest full cream milk at 3 SA stores'); expect(out['/af/pryse/volroommelk']!.body).toContain('Goedkoopste volroommelk by 3 winkels');
	expect(en.pages.h1('milk', 6).length).toBeLessThanOrEqual('Cheapest milk in South Africa'.length); expect(af.pages.h1('melk', 6).length).toBeLessThanOrEqual('Goedkoopste melk in Suid-Afrika'.length);
	expect(en.pages.groceriesH1.length).toBeLessThanOrEqual('Cheapest groceries in South Africa'.length); expect(af.pages.groceriesH1.length).toBeLessThanOrEqual('Goedkoopste kruideniersware in Suid-Afrika'.length);
	for (const f of readdirSync(path.join(import.meta.dir, '../../src/lib/i18n')).filter((x) => /^(?:en|af)\.ts$/.test(x))) expect(readFileSync(path.join(import.meta.dir, '../../src/lib/i18n', f), 'utf8')).not.toMatch(/(?:cheapest|goedkoopste)[^'`]* in (?:South Africa|Suid-Afrika)/i);
});
test('the page about the shops says that it is one branch, and that others can differ both ways', () => {
	expect(en.about.online).toContain('At Pick n Pay we read the prices of one branch, and other branches can be cheaper or dearer.');
	expect(af.about.online).toContain('By Pick n Pay lees ons die pryse van een tak, en ander takke kan goedkoper of duurder wees.');
});
