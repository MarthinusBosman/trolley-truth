import { expect, setUp, test } from './help.ts';

/**
 * Pages made in advance and the front page before the prices load, on the day after a special has ended. The demo files are of 23 December, and every
 * special in them ends on the 27th. What the pages say is tested without a browser in tests/unit/over.test.ts; here it is whether a real one shows it.
 */
const LATER = new Date('2026-12-28T00:30:00+02:00');

test('a grocery page on the day after: the reason, another winner, no old price', async ({ page }) => {
	await page.goto('/prices/full-cream-milk');
	const best = page.locator('main section').first(), before = await best.innerText();
	await expect(best).toContainText('special until 27 Dec 2026');
	await expect(page.getByRole('main')).not.toContainText('ended on');
	await page.clock.setFixedTime(LATER);
	await page.reload();
	await expect(page.getByRole('main')).toContainText('A special on this page ended on 27 December 2026');
	await expect(page.getByRole('main')).not.toContainText('until 27 Dec');
	expect(await best.innerText()).not.toBe(before);
	// Nothing stands there twice, and the links still work.
	await expect(page.locator('#best')).toHaveCount(1);
	await expect(page.locator('template[data-from="2026-12-28"]')).toHaveCount(0);
	await page.getByRole('link', { name: /with your own stores and cards/ }).click();
	await expect(page).toHaveURL(/\?q=/);
});

test('in Afrikaans, for a recipe and in the lists', async ({ page }) => {
	await page.clock.setFixedTime(LATER);
	await page.goto('/af/pryse/volroommelk');
	await expect(page.getByRole('main')).toContainText('27 Desember 2026 geëindig');
	await page.goto('/recipes/pap-mince-gravy');
	await expect(page.getByRole('main')).toContainText('A special ended on 27 December 2026');
	await expect(page.getByRole('main')).not.toContainText('A special in these prices ends on 27 December');
	for (const list of ['/prices', '/recipes', '/compare']) {
		await page.goto(list);
		await expect(page.locator('template[data-from="2026-12-28"]')).toHaveCount(0);
		await expect(page.getByRole('main')).not.toContainText('until 27 Dec');
	}
});

test('without a script a special says how long it holds', async ({ browser, baseURL }) => {
	const plain = await (await browser.newContext({ javaScriptEnabled: false, baseURL })).newPage();
	await plain.goto('/prices/full-cream-milk');
	await expect(plain.locator('main section').first()).toContainText('special until 27 Dec 2026');
	await expect(plain.getByRole('main')).not.toContainText('ended on');
	await plain.context().close();
});

test('a phone whose clock runs ahead sees the page of today', async ({ page, context }) => {
	await context.route('**/theme.js', (r) => (r.request().method() === 'HEAD' ? r.fulfill({ status: 200, headers: { date: new Date('2026-12-23T12:00:00+02:00').toUTCString() } }) : r.fallback()));
	await page.clock.setFixedTime(new Date('2028-06-01T12:00:00+02:00'));
	const asked = page.waitForResponse((r) => r.url().endsWith('/theme.js') && r.request().method() === 'HEAD');
	await page.goto('/prices/full-cream-milk');
	await asked;
	await expect(page.locator('main section').first()).toContainText('special until 27 Dec 2026');
});

test('the front page when newer prices cannot be fetched shows nothing that is over', async ({ page }) => {
	await setUp(page);
	await page.route('**/data/**', () => {}); // never answers
	await page.goto('/');
	await expect(page.getByRole('main')).toContainText('special ends 27 Dec');
	await page.clock.setFixedTime(LATER);
	// Prices of five days ago are only shown when there is nothing else, so here the files fail instead of being slow.
	await page.unroute('**/data/**');
	await page.route('**/data/**', (r) => r.abort());
	await page.reload();
	await expect(page.getByRole('region', { name: 'Everyday things today' }).getByRole('listitem').first()).toBeVisible();
	await expect(page.getByRole('main')).not.toContainText('special ends 27 Dec');
});
