import type { Page } from '@playwright/test';
import { cents, expect, setUp, test } from './help.ts';

/** Reasons to come back: what the list costs since last time, a tin that is almost the same size, and a way to report a mistake without an account. */
const LIST = [
	{ want: { text: 'Full cream fresh milk, 2 l', type: 'milk-fresh', attrs: { fat: 'full-cream' }, qty: 2000, unit: 'ml' }, count: 2, label: 'Full cream fresh milk, 2 l' },
	{ want: { text: 'Eggs, 18', type: 'eggs', attrs: {}, qty: 18, unit: 'each' }, count: 1, label: 'Eggs, 18' }
];
type Visit = { day: string; of: string; shops: Record<string, { seen: string; lines: number[][] }> };
const visits = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('tt.visits') ?? '[]') as unknown) as Promise<Visit[]>;
const card = (page: Page) => page.locator('a[href="/list?view=where"]').first();
/** Looks at the front page today and then makes that the visit of three days ago, when everything cost R1 more. */
async function before(page: Page) {
	await setUp(page, {}, LIST);
	await page.goto('/');
	await expect.poll(async () => (await visits(page)).length).toBe(1);
	await expect(card(page)).toContainText('2 things on your list');
	await page.evaluate(() => {
		const v = JSON.parse(localStorage.getItem('tt.visits')!) as Visit[];
		for (const s of Object.values(v[0]!.shops)) { s.seen = '2026-12-10'; for (const l of s.lines) { l[3]! += 100; l[4] = 0; } }
		localStorage.setItem('tt.visits', JSON.stringify([{ ...v[0], day: '2026-12-20' }]));
	});
}

test('the front page says what the list costs now and since the last visit, and the list says the same', async ({ page }) => {
	await before(page);
	await page.reload();
	await expect(card(page)).toContainText('R2.00 less than on 20 Dec');
	const said = /Your list: (R[\d.]+) at (.+?)R2\.00/.exec((await card(page).textContent())!)!;
	expect((await card(page).boundingBox())!.height).toBeGreaterThanOrEqual(44);
	expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
	await card(page).click();
	const best = page.locator('.first');
	await expect(best.locator('.best-total')).toBeVisible();
	expect(cents((await best.locator('.best-total').textContent())!)).toBe(cents(said[1]!));
	await expect(best).toContainText(said[2]!.trim());
	expect((await visits(page)).map((v) => v.day)).toEqual(['2026-12-23', '2026-12-20']);
});

test('after a change of the list the front page compares nothing', async ({ page }) => {
	await before(page);
	await page.evaluate(() => { const l = JSON.parse(localStorage.getItem('tt.list')!); l[1].count = 2; localStorage.setItem('tt.list', JSON.stringify(l)); });
	await page.reload();
	await expect.poll(async () => (await visits(page)).length).toBe(2);
	await expect(card(page)).toContainText('2 things on your list');
	await expect(card(page)).not.toContainText('20 Dec');
});

test('beans of 410 g: the winner stays, and a 400 g tin that costs less gets a line', async ({ page }) => {
	await setUp(page);
	// The made-up stores have tins of 400 g only: one of them becomes the dearer tin of 410 g, in every file the search reads.
	type Row = [id: number, name: string, brand: string, kind: number, attrs: string, variant: string, qty: number, unit: number, packs: number, prices: number[][]];
	await page.route(/\/data\/(?:index[^/]*|k\/baked-beans)\.json/, async (r) => {
		const file = (await (await r.fetch()).json()) as { products: Row[] }, first = Math.min(...file.products.filter((p) => p[1].includes('Baked beans')).map((p) => p[0]));
		const products = file.products.map((p) => (p[0] === first ? [p[0], p[1].replace('400g', '410g'), p[2], p[3], p[4], p[5], 410, ...p.slice(7, 9), [[1, 2499, 0, 0, 0, 0]], ...p.slice(10)] : p));
		await r.fulfill({ json: { ...file, products } });
	});
	await page.goto('/?q=baked+beans+410g');
	await expect(page.getByRole('article').first().locator('.what')).toContainText(/410g/);
	const near = page.getByRole('link', { name: /^Almost the same size, and cheaper:/ });
	await expect(near).toContainText(/Baked beans 400g, R\d+\.\d\d for 400 g at .+, R\d+\.\d\d per kg\.$/);
	expect((await near.boundingBox())!.height).toBeGreaterThanOrEqual(44);
	await near.click();
	await expect(page.getByRole('heading', { level: 1 })).toContainText('Baked beans');
	await page.goto('/?q=baked+beans');
	await expect(page.getByRole('article').first()).toContainText('Best price per kg');
	await expect(near).toHaveCount(0);
});
