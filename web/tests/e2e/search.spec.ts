import { box, cents, expect, setUp, test } from './help.ts';

test('“whole milk” answers with the best price per litre, then a list from cheap to dear', async ({ page }) => {
	await setUp(page);
	await page.goto('/');
	await box(page).fill('whole milk');
	const label = page.getByRole('article').first();
	await expect(label).toContainText('Best price per litre');
	await expect(label).toContainText(/R\d+\.\d\d per litre/);
	await expect(label).toContainText(/seen 2\d Dec/);
	await expect(page).toHaveURL(/\?q=whole\+milk$/);
	const rows = page.getByRole('main').locator('ol > li');
	expect(await rows.count()).toBeGreaterThan(3);
	const prices = (await rows.filter({ hasNotText: 'Older price' }).locator('.unit .fig').allTextContents()).map(cents);
	expect(prices).toEqual([...prices].sort((a, b) => a - b));
	expect(cents((await label.locator('.figure .fig').textContent())!)).toBe(prices[0]);
	for (const name of await rows.locator('.name').allTextContents()) expect(name).toMatch(/full cream/i);
});

test('filters narrow the list, live in the address and survive a reload', async ({ page }) => {
	await setUp(page);
	await page.goto('/?q=whole+milk');
	const filters = page.getByRole('group', { name: 'Filters' });
	await filters.getByRole('button', { name: 'Size' }).click();
	await filters.getByRole('button', { name: /^2 l/ }).click();
	await expect(page).toHaveURL(/size=2000ml/);
	const shelf = page.locator('ol > li .shelf');
	await expect(shelf.first()).toContainText('2 l');
	for (const t of await shelf.allTextContents()) expect(t).toContain('2 l');
	await page.reload();
	await expect(shelf.first()).toContainText('2 l');
	await page.getByRole('button', { name: 'Clear filters' }).click();
	await expect(page).not.toHaveURL(/size=/);
});

test('Back returns to the search after looking at a product', async ({ page }) => {
	await setUp(page);
	await page.goto('/?q=eggs');
	await page.locator('ol > li .name').first().click();
	await expect(page).toHaveURL(/\/product\?id=\d+/);
	await expect(page.getByRole('heading', { level: 1 })).toContainText(/egg/i);
	await page.goBack();
	await expect(box(page)).toHaveValue('eggs');
	await expect(page.getByRole('article').first()).toContainText('per egg');
});

test('nothing found gives a way on', async ({ page }) => {
	await setUp(page);
	await page.goto('/?q=zzqxv');
	await expect(page.getByRole('heading', { name: /Nothing found/ })).toBeVisible();
	await page.locator('main .chip').first().click();
	await expect(page.getByRole('article').first()).toContainText('Best price');
});

test('a card price only counts once the card is ticked', async ({ page }) => {
	await setUp(page, { welcomed: false });
	await page.goto('/');
	await page.getByRole('button', { name: 'Pick my stores' }).click();
	await page.getByText('Xtra Savings card').click();
	await page.getByText('Clicks', { exact: true }).first().click();
	await page.getByRole('button', { name: 'Done' }).click();
	const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('tt.prefs')!));
	expect(saved.cards).toEqual(['xtra-savings']);
	expect(saved.stores).not.toContain('clicks');
	expect(saved.stores.length).toBeGreaterThan(3);
	await page.goto('/settings');
	await expect(page.getByRole('checkbox', { name: 'Xtra Savings card' })).toBeChecked();
	await expect(page.getByRole('checkbox', { name: 'Clicks' })).not.toBeChecked();
});

test('typing mistakes, half words, Afrikaans and a size nobody has', async ({ page }) => {
	await setUp(page);
	await page.goto('/');
	const label = page.getByRole('article').first();
	for (const [text, want] of [['melk', /milk/i], ['toiletpaper', /toilet paper/i], ['mil', /milk/i], ['yogurt', /yoghurt/i]] as const) {
		await box(page).fill(text);
		await expect(label.getByRole('link'), text).toContainText(want);
	}
	await box(page).fill('full cream milk 3l');
	await expect(page.getByText('Nobody has 3 l right now')).toBeVisible();
	await expect(label).toContainText('Best price per litre');
});

test('a brand alone lists its things but does not crown a “cheapest”', async ({ page }) => {
	await setUp(page);
	await page.goto('/?q=bergview');
	await expect(page.locator('ol > li').first()).toContainText('Bergview');
	await expect(page.getByRole('article')).toHaveCount(0);
});

test('says so when nobody has the word, and shows the closest', async ({ page }) => {
	await setUp(page);
	await page.goto('/?q=inkomazi+maas');
	await expect(page.getByText('Nothing here matches “inkomazi”')).toBeVisible();
});

test('two things in one search are offered one by one', async ({ page }) => {
	await setUp(page);
	await page.goto('/?q=milk+and+eggs');
	await expect(page.getByRole('heading', { name: 'One thing at a time, please' })).toBeVisible();
	await page.getByRole('button', { name: 'eggs' }).click();
	await expect(page.getByRole('article').first()).toContainText('per egg');
});

test('“2 x” puts two on the list', async ({ page }) => {
	await setUp(page);
	await page.goto('/?q=2+x+whole+milk');
	const label = page.getByRole('article').first();
	const each = cents((await label.locator('.strip .fig').first().textContent())!);
	await expect(label).toContainText(`R${((each * 2) / 100).toFixed(2)} for 2`);
	await label.getByRole('button', { name: /to my list/ }).click();
	await expect(label.getByRole('button', { name: /2 on your list/ })).toBeVisible();
});
