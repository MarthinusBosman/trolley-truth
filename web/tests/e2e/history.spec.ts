import type { Page } from '@playwright/test';
import { expect, setUp, test } from './help.ts';

/** What shows by itself once there is enough history, and that it stays away before. The demo data has 120 days, up to 23 December. */
type Json = Record<string, unknown>;
const change = (page: Page, file: string, to: (j: never) => unknown) => page.route(`**/data/${file}*`, async (r) => { await r.fulfill({ json: to((await (await r.fetch()).json()) as never) }); });
const day = (back: number) => new Date(Date.UTC(2026, 11, 23 - back)).toISOString().slice(0, 10);

test('the basket has one line a week, in both languages, and says since when', async ({ page }) => {
	await setUp(page);
	await page.goto('/basket');
	const part = page.getByRole('region', { name: 'The basics, week by week' });
	await expect(part).toContainText(/In the week of 14 Dec the basics cost R[\d\s]+\.\d\d/);
	await expect(part.getByRole('listitem')).toHaveCount(8);
	await expect(part.getByRole('listitem').first()).toContainText(/Week of 14 Dec(R[\d\s.]+ (more|less) than|about the same as) the week before/);
	await expect(part).toContainText(/We have watched prices since \d+ Aug 2026 \(120 days\)\./);
	await page.evaluate(() => localStorage.setItem('tt.lang', 'af'));
	await page.reload();
	await expect(page.getByRole('region', { name: 'Die basiese goed, week vir week' })).toContainText(/In die week van 14 Des het die basiese goed R[\d\s]+,\d\d gekos/);
});
test('with twenty days of prices the basket has no weeks yet, with twenty-one it has', async ({ page }) => {
	await setUp(page);
	let n = 20;
	await change(page, 'basket.json', (j: { days: Json[] }) => ({ ...j, days: j.days.slice(-n) }));
	await page.goto('/basket');
	await expect(page.getByRole('table')).toBeVisible();
	await expect(page.getByRole('heading', { name: 'The basics, week by week' })).toHaveCount(0);
	n = 21;
	await page.reload();
	await expect(page.getByRole('heading', { name: 'The basics, week by week' })).toBeVisible();
});

test('a product says when it was never cheaper, but not before 21 days', async ({ page }) => {
	await setUp(page);
	let first = 20;
	await change(page, 'p/1.json', (j: Record<string, { offers: Json[] }>) => ({ ...j, 1: { ...j[1], offers: [{ ...j[1]!.offers[0], store: 'pnp', price: 2500, was: null, cardPrice: null, deal: null, truth: null, inStock: true, promoEnds: null, seen: day(0), history: [[day(first), 3000, 3000], [day(2), 2500, 2500]] }] } }));
	await page.goto('/product?id=1');
	await expect(page.getByRole('main')).toContainText('R25.00 at Pick n Pay is the lowest price for one that we have seen at your stores since 3 Dec 2026 (21 days).');
	first = 19;
	await page.reload();
	await expect(page.getByRole('heading', { name: 'Price history' })).toBeVisible();
	await expect(page.getByRole('main')).not.toContainText('the lowest price for one');
});

const typed = async (page: Page) => {
	await page.goto('/scan?view=type');
	await page.getByLabel('What is it?').fill('full cream milk');
	await page.getByLabel('Price', { exact: true }).fill('45');
	await page.getByLabel('Size of one pack').fill('2 l');
	await expect(page.getByRole('main')).toContainText('Middle price');
};
test('typing a price shows what that kind usually costs', async ({ page }) => {
	await setUp(page);
	await typed(page);
	await expect(page.getByRole('main')).toContainText(/Usual price\s*The middle of what \d+ of them usually cost\. Watched since \d+ Aug 2026/);
	expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});
test('without enough history there is no usual price, and no request for it', async ({ page }) => {
	await setUp(page);
	const asked: string[] = [];
	page.on('request', (r) => { if (r.url().includes('usual.json')) asked.push(r.url()); });
	await change(page, 'meta.json', ({ usual: _, ...m }: Json) => m);
	await typed(page);
	await expect(page.getByRole('main')).not.toContainText('Usual price');
	expect(asked).toEqual([]);
});

// Two tests, not one with a reload: the phone keeps its saved prices (with their first day) as long as the build has the same name.
const watchedFor = async (page: Page, days: number) => {
	await setUp(page);
	await change(page, 'meta.json', (m: Json) => ({ ...m, historyFrom: day(days) }));
	await page.goto('/specials');
	await expect(page.locator('ol > li').first()).toBeVisible();
};
test('after three weeks the specials page says why some have no verdict, and a tap shows them', async ({ page }) => {
	await watchedFor(page, 21);
	await expect(page.getByRole('main')).toContainText('Some specials say “No verdict”: they were already running when we started on 2 Dec 2026');
	await page.getByRole('button', { name: /^No verdict/ }).click();
	await expect(page).toHaveURL(/verdict=none/);
	await expect(page.locator('ol > li').first()).toContainText('No verdict');
});
test('after two months the specials page still says that, for as long as there are such specials', async ({ page }) => {
	const meta = page.waitForResponse('**/data/meta.json*');
	await watchedFor(page, 61);
	expect(((await (await meta).json()) as Json).historyFrom).toBe(day(61)); // or this would pass on any other first day
	await expect(page.getByRole('main')).toContainText('Some specials say “No verdict”');
});
test('without such specials the line is gone', async ({ page }) => {
	await change(page, 'specials.json', (s: Json[]) => s.filter((x) => (x.truth as Json).verdict !== 'watching'));
	await watchedFor(page, 61);
	await expect(page.getByRole('main')).not.toContainText('No verdict');
});
