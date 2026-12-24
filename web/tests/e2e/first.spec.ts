/** The first visit: a search is answered from the start file and its own kinds, long before all prices are in. Never with a wrong best price. */
import type { Page } from '@playwright/test';
import { box, expect, setUp, test } from './help.ts';

const best = (page: Page) => page.getByRole('main').locator('.results article').first();
const saved = (page: Page) => page.evaluate(async () => (await (await caches.open('tt-index-v1')).keys()).map((k) => new URL(k.url).pathname).sort());
/** The whole index never comes, like on a very slow phone. */
const noIndex = (page: Page) => page.route('**/data/index*.json*', () => {});

test('answers before the whole index is in, with the same best price and the same list', async ({ page, context }) => {
	await setUp(page);
	await noIndex(page);
	await page.goto('/?q=whole+milk');
	await expect(best(page)).toContainText('Best price per litre');
	await expect(page.locator('ol > li').nth(3)).toBeVisible();
	const list = async (p: Page) => [await best(p).innerText(), ...(await p.locator('ol > li').allInnerTexts())];
	const early = await list(page);
	expect((await saved(page)).length).toBe(0); // nothing half on the phone
	await box(page).fill('eggs');
	await expect(best(page)).toContainText('per egg');
	const other = await context.newPage();
	await other.clock.setFixedTime(new Date('2026-12-23T10:00:00+02:00'));
	await other.goto('/?q=whole+milk');
	await expect.poll(async () => (await saved(other)).length).toBe(4);
	await other.reload(); // now from the whole index on the phone
	await expect(other.locator('ol > li').nth(3)).toBeVisible();
	expect(await list(other)).toEqual(early);
});

test('a brand alone, or words in a name, answer before the whole index is in, the same as after it', async ({ page, context }) => {
	await setUp(page);
	const list = async (p: Page, q: string) => { await p.goto(`/?q=${encodeURIComponent(q)}`); await expect(p.locator('ol > li').first()).toBeVisible(); await p.waitForTimeout(400); return p.locator('ol > li').allInnerTexts(); };
	const other = await context.newPage(), searches = ['bergview', 'bergview 2l', 'veld', 'umfula strawberry'];
	await other.clock.setFixedTime(new Date('2026-12-23T10:00:00+02:00'));
	await other.goto('/');
	await expect.poll(async () => (await saved(other)).length).toBe(4);
	const whole = []; for (const q of searches) whole.push(await list(other, q));
	await other.evaluate(async () => { for (const k of await caches.keys()) await caches.delete(k); for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister(); });
	await other.close();
	await noIndex(page);
	const early = []; for (const q of searches) early.push(await list(page, q));
	expect(early).toEqual(whole);
	expect((await saved(page)).length).toBe(0);
	await page.goto('/?q=zzqxv');
	await expect(page.getByRole('heading', { name: 'Nothing found for “zzqxv”' })).toBeVisible();
});

test('a search that needs all prices waits and shows no guess', async ({ page }) => {
	await setUp(page);
	await noIndex(page);
	await page.goto('/?q=3+x+2l+bergview');
	await expect(page.getByRole('status').filter({ hasText: 'Getting today’s prices' })).toBeVisible();
	await page.waitForTimeout(1000);
	await expect(page.locator('ol > li')).toHaveCount(0);
	await box(page).fill('whole milk'); // the next search does not wait for it
	await expect(best(page)).toContainText('Best price per litre');
});

test('a file of another build is not used: the whole index answers', async ({ page }) => {
	await setUp(page);
	await page.route('**/data/k/*.json*', async (r) => { const j = await (await r.fetch()).json(); await r.fulfill({ json: { ...j, built: 'yesterday', products: j.products.slice(-1) } }); });
	await page.goto('/?q=whole+milk');
	await expect(best(page)).toContainText('Best price per litre');
	expect(await page.locator('ol > li').count()).toBeGreaterThan(3);
});

test('an older set of files, without the small ones, still works', async ({ page }) => {
	await setUp(page);
	await page.route(/\/data\/(start\.json|[kbw]\/)/, (r) => r.fulfill({ status: 404, body: 'no' }));
	await page.goto('/?q=whole+milk');
	await expect(best(page)).toContainText('Best price per litre');
	await expect.poll(() => saved(page)).toContain('/data/index.json');
});

test('a brand file that is missing or of another build is not used', async ({ page }) => {
	await setUp(page);
	await page.route('**/data/b/*.json*', async (r) => { const j = await (await r.fetch()).json(); await r.fulfill({ json: { ...j, built: 'yesterday' } }); });
	await page.goto('/?q=bergview');
	await expect(page.locator('ol > li').first()).toContainText('Bergview');
	expect(await page.locator('ol > li').count()).toBeGreaterThan(3);
});

test('prices saved by the app of before (no start file) still open without signal', async ({ page, context }) => {
	await setUp(page);
	await page.goto('/?q=whole+milk');
	await page.evaluate(() => navigator.serviceWorker.ready);
	await expect.poll(async () => (await saved(page)).length).toBe(4);
	await page.evaluate(async () => { const c = await caches.open('tt-index-v1'); for (const k of await c.keys()) if (k.url.includes('/start.json')) await c.delete(k); });
	await context.setOffline(true);
	await page.reload();
	await expect(best(page)).toContainText('Best price per litre');
	await box(page).fill('bergview');
	await expect(page.locator('ol > li').first()).toContainText('Bergview');
	await context.setOffline(false);
});

test('losing the signal after the first answer keeps it, and other things can be tried again', async ({ page }) => {
	await setUp(page);
	await page.route(/\/data\/(index|b\/)/, (r) => r.abort());
	await page.goto('/?q=whole+milk');
	await expect(best(page)).toContainText('Best price per litre');
	await expect(page.getByText(/You are offline/).first()).toBeVisible();
	await expect(best(page)).toBeVisible();
	await box(page).fill('bergview');
	await expect(page.getByRole('alert')).toContainText('We could not load the prices');
	await page.unroute(/\/data\/(index|b\/)/);
	await page.getByRole('button', { name: 'Try again' }).click();
	await expect(page.locator('ol > li').first()).toContainText('Bergview');
});

test('a list with an exact product, from a link, has its prices before all prices are in', async ({ page }) => {
	await setUp(page, {}, [{ want: { text: 'Full cream fresh milk, 2 l', type: 'milk-fresh', attrs: { fat: 'full-cream' }, qty: 2000, unit: 'ml' }, count: 2, label: 'Full cream fresh milk, 2 l' }, { productId: 1, count: 1, label: 'One product' }]);
	await noIndex(page);
	await page.goto('/list');
	await expect(page.locator('.slip .leader + .fig')).toContainText(/R[1-9]/);
	await expect(page.getByText('One product')).toHaveCount(0); // it has its real name now
	await page.goto('/scan?id=1');
	await expect(page.locator('main h1, main h2').first()).toBeVisible();
	await expect(page.locator('main .fig').first()).toContainText(/R\d/);
});

test('a product page has its place among others and cheaper ones before all prices are in', async ({ page }) => {
	await setUp(page);
	await page.goto('/?q=whole+milk');
	await expect.poll(async () => (await saved(page)).length).toBe(4);
	const href = (await page.locator('ol > li a[href^="/product"]').last().getAttribute('href'))!;
	await page.goto(href);
	const whole = page.getByRole('main');
	await page.waitForTimeout(800);
	const want = await whole.innerText();
	await page.evaluate(async () => { for (const k of await caches.keys()) await caches.delete(k); for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister(); });
	await noIndex(page);
	await page.goto(href);
	await expect.poll(() => whole.innerText()).toBe(want);
});

test('what a page is about is fetched once, and before the app asks for it', async ({ page }) => {
	await setUp(page);
	const asked: string[] = [];
	page.on('request', (r) => { const u = new URL(r.url()); if (/^\/data\/(p\/|specials|basket|meals)/.test(u.pathname)) asked.push(u.pathname); });
	// The app itself never arrives: what is asked now comes from the page.
	await page.route('**/_app/immutable/entry/**', () => {});
	for (const [path, file] of [['/product?id=600', 'p/88.json'], ['/specials', 'specials.json'], ['/basket', 'basket.json'], ['/meals', 'meals.json'], ['/scan?id=1', 'p/1.json']] as const) {
		asked.length = 0;
		await page.goto(path, { waitUntil: 'commit' });
		await expect.poll(() => asked).toEqual([`/data/${file}`]);
	}
	await page.unroute('**/_app/immutable/entry/**');
	asked.length = 0;
	await page.goto('/product?id=1');
	await expect(page.locator('.offer').first()).toBeVisible();
	expect(asked).toEqual(['/data/p/1.json']);
});
