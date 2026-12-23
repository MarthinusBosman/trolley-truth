import { expect, setUp, test } from './help.ts';

test('a product shows a price per store, its history and the proof for a special', async ({ page }) => {
	await setUp(page);
	await page.goto('/specials?verdict=genuine');
	const first = page.locator('ol > li').first();
	const why = (await first.locator('p.text-muted').last().textContent())!;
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
	await page.getByRole('button', { name: /Fake special/ }).click();
	await page.getByLabel('Store').selectOption('checkers');
	await expect(page).toHaveURL(/verdict=fake&store=checkers/);
	const rows = page.locator('ol > li');
	expect(await rows.count()).toBeGreaterThan(0);
	for (const t of await rows.allTextContents()) { expect(t).toContain('Fake special'); expect(t).toContain('Checkers'); }
});

test('basket and shrinking packs have real content', async ({ page }) => {
	await setUp(page);
	await page.goto('/basket');
	await expect(page.getByRole('img', { name: /Basket total per store/ })).toBeVisible();
	await expect(page.getByRole('table')).toContainText('Maize meal');
	await page.goto('/shrink');
	await expect(page.getByRole('main')).toContainText(/\+\d+%/);
});
