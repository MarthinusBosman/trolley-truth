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
test('the heading names how many stores we compared, not the whole country, and is no longer than it was', () => {
	const made = { day: '2026-12-28', historyFrom: '2026-12-23', groceries: [grocery('full-cream-milk', ['pnp', 'checkers', 'shoprite'])], pairs: [] } as unknown as Made;
	const out = pages(made, answer(['pnp']), ['/prices/full-cream-milk', '/af/pryse/volroommelk']);
	expect(out['/prices/full-cream-milk']!.body).toContain('Cheapest full cream milk at 3 SA stores'); expect(out['/af/pryse/volroommelk']!.body).toContain('Goedkoopste volroommelk by 3 winkels');
	expect(en.pages.h1('milk', 6).length).toBeLessThanOrEqual('Cheapest milk in South Africa'.length); expect(af.pages.h1('melk', 6).length).toBeLessThanOrEqual('Goedkoopste melk in Suid-Afrika'.length);
	expect(en.pages.groceriesH1.length).toBeLessThanOrEqual('Cheapest groceries in South Africa'.length); expect(af.pages.groceriesH1.length).toBeLessThanOrEqual('Goedkoopste kruideniersware in Suid-Afrika'.length);
	for (const f of readdirSync(path.join(import.meta.dir, '../../src/lib/i18n')).filter((x) => /^(?:en|af)\.ts$/.test(x))) expect(readFileSync(path.join(import.meta.dir, '../../src/lib/i18n', f), 'utf8')).not.toMatch(/(?:cheapest|goedkoopste)[^'`]* in (?:South Africa|Suid-Afrika)/i);
});
test('the page about the shops: one branch is a fact, that others are cheaper is only suggested', () => {
	expect(en.about.online).toContain('At Pick n Pay we read the prices of one branch. One comparison'); expect(en.about.online).toContain('suggests');
	expect(af.about.online).toContain('By Pick n Pay lees ons die pryse van een tak. Een vergelyking'); expect(af.about.online).toContain('laat vermoed');
});
