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
	const best = cents((await label.locator('.figure .fig').textContent())!);
	// Then the best buy at every other store, dearer as you go down.
	const others = (await label.locator('.other .fig').allTextContents()).map(cents);
	expect(others.length).toBeGreaterThan(1);
	expect([best, ...others]).toEqual([best, ...others].sort((a, b) => a - b));
	const rows = page.getByRole('main').locator('ol > li');
	expect(await rows.count()).toBeGreaterThan(3);
	const prices = (await rows.filter({ hasNotText: 'Older price' }).locator('.unit .fig').allTextContents()).map(cents);
	expect(prices).toEqual([...prices].sort((a, b) => a - b));
	expect(best).toBeLessThanOrEqual(prices[0]!);
	// The winner is on the ticket and is not said again.
	const winner = (await label.locator('.what a').textContent())!;
	const names = await rows.locator('.name').allTextContents();
	expect(names).not.toContain(winner);
	for (const name of names) expect(name).toMatch(/full cream/i);
});

test('the front page shows real prices without waiting for the price file', async ({ page }) => {
	await setUp(page, { welcomed: false });
	await page.route('**/data/**', () => {}); // never answers, like a very slow phone
	await page.goto('/');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Who has the cheapest…');
	const label = page.getByRole('article').first();
	await expect(label).toContainText(/Full cream milk, cheapest today/);
	await expect(label).toContainText(/R\d+\.\d\d per litre/);
	await expect(label.locator('.other').first()).toContainText(/R\d+\.\d\d more|about the same/);
	expect(await page.locator('.thing').count()).toBeGreaterThan(5);
	await page.getByRole('link', { name: /^Eggs/ }).click();
	await expect(page.getByRole('status').filter({ hasText: /Getting today’s prices \(\d+\.\d MB\)/ })).toBeVisible();
});

test('the front page never says something else than the search', async ({ page }) => {
	await setUp(page);
	await page.goto('/');
	await expect(page.locator('footer')).toContainText('Prices seen');
	const eggs = page.getByRole('link', { name: /^Eggs/ });
	const said = await eggs.locator('.fig').textContent();
	await eggs.click();
	await expect(page.getByRole('article').first().locator('.figure .fig')).toHaveText(said!);
});

test('the menu: four pages on the phone bar, the rest behind “More”', async ({ page, isMobile }) => {
	test.skip(!isMobile, 'the wide header has no “More”');
	await setUp(page);
	await page.goto('/');
	const more = page.getByRole('button', { name: 'More' });
	await more.click();
	await expect(page.getByRole('navigation', { name: 'More' }).getByRole('link', { name: 'Stores and cards' })).toBeVisible();
	await page.keyboard.press('Escape');
	await expect(page.locator('#more')).toHaveCount(0);
	await more.click();
	await page.locator('#more').getByRole('link', { name: 'Shrinking packs' }).click();
	await expect(page).toHaveURL(/\/shrink$/);
	await expect(page.locator('#more')).toHaveCount(0);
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
		await expect(label.locator('.what a'), text).toContainText(want);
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
	const each = cents((await label.locator('.what b').first().textContent())!);
	await expect(label).toContainText(`R${((each * 2) / 100).toFixed(2)} for 2`);
	await label.getByRole('button', { name: /to my list/ }).click();
	await expect(label.getByRole('button', { name: /2 on your list/ })).toBeVisible();
});
