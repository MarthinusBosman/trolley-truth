import type { Page } from '@playwright/test';
import { expect, setUp, test } from './help.ts';

test('a product shows a price per store, its history and the proof for a special', async ({ page }) => {
	await setUp(page);
	await page.goto('/specials?verdict=genuine');
	const first = page.locator('ol > li').first();
	const why = (await first.locator('.why').textContent())!.replace('Real saving', '');
	await first.getByRole('link').click();
	await expect(page.getByRole('heading', { name: 'Is the special real?' })).toBeVisible();
	await expect(page.getByRole('main')).toContainText(why.trim());
	await expect(page.getByRole('main')).toContainText('Real saving');
	await expect(page.getByRole('img', { name: /Price history\. .*now R/ })).toBeVisible();
	await expect(page.locator('.offer').first()).toContainText(/seen \d+ Dec/);
	const report = page.getByRole('link', { name: 'Report a mistake' });
	const href = new URL((await report.getAttribute('href'))!);
	expect(href.origin + href.pathname).toBe('https://github.com/MarthinusBosman/trolley-truth/issues/new');
	expect(href.searchParams.get('body')).toContain('Product: ');
});

test('a price alert shows on the front page when the price is there', async ({ page }) => {
	await setUp(page);
	await page.goto('/product?id=1');
	await page.getByLabel('Price, in rand').fill('R500');
	await page.getByRole('button', { name: 'Watch' }).click();
	await expect(page.getByRole('button', { name: 'Stop watching' })).toBeVisible();
	await page.goto('/');
	await expect(page.getByRole('link', { name: /You asked for R500\.00 or less/ })).toBeVisible();
});

test('a product that is gone says so', async ({ page }) => {
	await setUp(page);
	await page.goto('/product?id=99999999');
	await expect(page.getByRole('heading', { name: 'We can’t find this product' })).toBeVisible();
	await page.goto('/product');
	await expect(page.getByRole('heading', { name: 'We can’t find this product' })).toBeVisible();
});

test('specials filter by verdict and store, and the choice is in the address', async ({ page }) => {
	await setUp(page);
	await page.goto('/specials');
	await page.getByRole('button', { name: /No real saving/ }).click();
	await page.getByLabel('Store', { exact: true }).selectOption('checkers');
	await expect(page).toHaveURL(/verdict=fake&store=checkers/);
	const rows = page.locator('ol > li');
	expect(await rows.count()).toBeGreaterThan(0);
	for (const t of await rows.allTextContents()) { expect(t).toContain('No real saving'); expect(t).toContain('Checkers'); }
});

test('find a special by name; when there is none, the search goes on', async ({ page }) => {
	await setUp(page);
	await page.goto('/specials');
	const find = page.getByRole('searchbox', { name: 'Find a special' });
	await find.fill('milk');
	await expect(page).toHaveURL(/q=milk/);
	const rows = page.locator('ol > li');
	expect(await rows.count()).toBeGreaterThan(0);
	for (const x of await rows.locator('a').allTextContents()) expect(x).toMatch(/milk/i);
	await find.fill('milk zzqx');
	await expect(page.getByRole('heading', { name: 'No specials like that today' })).toBeVisible();
	await page.getByRole('link', { name: 'Search all prices' }).click();
	await expect(page).toHaveURL(/\/\?q=milk\+zzqx|\/\?q=milk%20zzqx/);
});

test('a special that is not in the short list of big ones is still found by name', async ({ page }) => {
	await setUp(page);
	await page.route('**/data/specials.json*', (r) => r.fulfill({ json: [] }));
	await page.goto('/specials');
	await page.getByRole('searchbox', { name: 'Find a special' }).fill('milk');
	await expect(page.getByRole('heading', { name: 'On special today' })).toBeVisible();
	await expect(page.getByRole('heading', { name: 'No specials like that today' })).toHaveCount(0);
	await page.locator('ol > li a').first().click();
	await expect(page.getByRole('heading', { name: 'Is the special real?' })).toBeVisible();
});

for (const [from, field] of [['/specials', 'Find a special'], ['/', 'What do you want the best price for?']] as const)
	test(`a tap right after typing on ${from} still opens the product, also on a slow line`, async ({ page }) => {
		await setUp(page);
		await page.goto(from);
		await page.getByRole('searchbox', { name: field }).fill('milk');
		await expect(page.locator('main a[href^="/product?id="]').first()).toBeVisible();
		// The product page takes a second to come. The address of this page is due to change before that.
		await page.route('**/_app/**', async (r) => { await new Promise((ok) => setTimeout(ok, 1000)); await r.continue(); });
		await page.getByRole('searchbox', { name: field }).fill('full cream milk');
		await page.locator('main a[href^="/product?id="]').first().click();
		await expect(page).toHaveURL(/\/product\?id=/);
		await expect(page.getByRole('heading', { name: 'Is it a good price today?' })).toBeVisible();
	});

test('a product says whether it is a good price today, and survives a store that lists it twice', async ({ page }) => {
	await setUp(page);
	await page.route('**/data/p/1.json*', async (r) => {
		const shard = await (await r.fetch()).json();
		shard[1].offers.push(shard[1].offers[0]);
		await r.fulfill({ json: shard });
	});
	await page.goto('/product?id=1');
	await expect(page.getByRole('heading', { name: 'Is it a good price today?' })).toBeVisible();
	await expect(page.getByRole('main')).toContainText(/Of \d+ packs of full cream fresh milk at your stores, .* per litre\./);
	const stores = await page.locator('.offer > div:first-child > p:first-child').allTextContents();
	expect(new Set(stores).size).toBe(stores.length);
});

test('basket and shrinking packs have real content', async ({ page }) => {
	await setUp(page);
	await page.goto('/basket');
	await expect(page.getByRole('img', { name: /Basket total per store/ })).toBeVisible();
	await expect(page.getByRole('table')).toContainText('Maize meal');
	await page.goto('/shrink');
	await expect(page.getByRole('main')).toContainText(/\+\d+%/);
});

/** What a store's own trouble looks like is made here from the demo data; in it OK Foods was last read five days ago and Shoprite's list came in short. */
type Offer = { store: string; seen: string; promoEnds: string | null; name: string };
/** Changes the summary and every product file on the way in. */
const change = async (page: Page, store: (s: { id: string; lastDay: string }) => object, offer: (o: Offer) => object = () => ({})) => {
	await page.route('**/data/meta.json', async (r) => { const m = await (await r.fetch()).json(); await r.fulfill({ json: { ...m, stores: m.stores.map((s: { id: string; lastDay: string }) => ({ ...s, ...store(s) })) } }); });
	await page.route('**/data/p/*.json*', async (r) => { const j = (await (await r.fetch()).json()) as Record<string, { offers: Offer[] }>; await r.fulfill({ json: Object.fromEntries(Object.entries(j).map(([k, d]) => [k, { ...d, offers: d.offers.map((o) => ({ ...o, ...offer(o) })) }])) }); });
};
const offerOf = (page: Page, store: string) => page.locator('.offer').filter({ hasText: store });

test('a store that was read on time says nothing, whatever day its turn was', async ({ page }) => {
	await setUp(page);
	await change(page, (s) => (s.id === 'okfoods' ? {} : { lastDay: '2026-12-20', missed: undefined }), (o) => (o.store === 'okfoods' ? {} : { seen: '2026-12-20', promoEnds: null }));
	await page.goto('/product?id=12');
	await expect(offerOf(page, 'Checkers')).toContainText('seen 20 Dec');
	await expect(offerOf(page, 'Checkers')).not.toContainText(/may have changed|could not|not in the list/);
	await page.goto('/about');
	await expect(page.getByRole('main').getByRole('listitem').filter({ hasText: 'Checkers' })).toContainText('seen 20 Dec');
	await expect(page.getByRole('main')).not.toContainText(/could not read/);
});

test('late, missed and short: said next to that store only', async ({ page }) => {
	await setUp(page);
	await change(page, (s) => (s.id === 'checkers' ? { lastDay: '2026-12-21', missed: { day: '2026-12-23', got: 'nothing' } } : s.id === 'pnp' ? { lastDay: '2026-12-10', ok: false } : {}),
		(o) => (o.store === 'checkers' ? { seen: '2026-12-21', promoEnds: null } : o.store === 'pnp' ? { seen: '2026-12-10', promoEnds: null } : o.store === 'shoprite' ? { seen: '2026-12-21', promoEnds: null } : {}));
	await page.goto('/product?id=12');
	await expect(offerOf(page, 'Checkers')).toContainText('We tried again on 23 Dec, but could not read this store. Its prices are from 21 Dec.');
	await expect(offerOf(page, 'Pick n Pay')).toContainText('We have not been able to read this store since 10 Dec, so its prices may have changed.');
	await expect(offerOf(page, 'Shoprite')).toContainText('seen 21 Dec, not in the list we got on 23 Dec');
	await expect(offerOf(page, 'Woolworths')).not.toContainText(/not/);
	// Not the cheapest, however low: we don't know that it still holds.
	await expect(page.locator('.offer.first')).not.toContainText(/Pick n Pay|Shoprite/);
	await page.goto('/about');
	const row = (s: string) => page.getByRole('main').getByRole('listitem').filter({ hasText: s });
	await expect(row('Shoprite')).toContainText('On 23 Dec we did not get its whole list.');
	await expect(row('OK Foods')).toContainText('since 18 Dec');
	await expect(page.locator('footer')).toContainText('Prices seen from 21 Dec to 23 Dec. Not read lately: Pick n Pay, OK Foods.');
	await page.goto('/?q=whole+milk');
	await expect(page.locator('.results article').first()).toContainText(/Not read lately, so left out: .*OK Foods \(18 Dec\)/);
});
