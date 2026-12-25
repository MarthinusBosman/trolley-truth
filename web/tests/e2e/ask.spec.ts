import { box, cents, expect, setUp, test } from './help.ts';

/** "Fruit" in the search box. The demo data has bananas and apples. */
test('a word for many things asks which one, each with the price its button leads to', async ({ page }) => {
	await setUp(page);
	await page.goto('/?q=fruit');
	const which = page.getByRole('region', { name: 'Which one?' });
	await expect(which.getByRole('button')).toHaveCount(2);
	await expect(page.getByRole('article')).toHaveCount(0); // no yellow ticket: no single best price
	expect(await page.locator('ol > li').count()).toBeGreaterThan(1);
	const bananas = which.getByRole('button', { name: /^Bananas/ }), price = /R[\d ]+\.\d\d/.exec((await bananas.textContent())!)![0];
	await bananas.click();
	await expect(page).toHaveURL(/\?q=Bananas$/);
	await expect(which).toHaveCount(0);
	expect(cents((await page.getByRole('article').first().locator('.figure .fig').textContent())!)).toBe(cents(price));
	await page.goBack();
	await expect(box(page)).toHaveValue('fruit');
	await expect(which.getByRole('button')).toHaveCount(2);
});

test('Back returns to a question that was typed, also when a button is tapped at once', async ({ page }) => {
	await setUp(page);
	await page.goto('/');
	const which = page.getByRole('region', { name: 'Which one?' });
	for (const kind of [/^Bananas/, /^Apples/]) {
		await box(page).fill('vrugte');
		await which.getByRole('button', { name: kind }).click();
		await expect(page.getByRole('article').first()).toContainText('Best price');
		await expect(which).toHaveCount(0);
		await page.goBack();
		await expect(box(page)).toHaveValue('vrugte');
		await expect(which.getByRole('button')).toHaveCount(2);
	}
});

test('it fits on the screen and is announced', async ({ page }) => {
	await setUp(page);
	await page.goto('/?q=vrugte');
	await expect(page.getByRole('status').filter({ hasText: /^Which one\? Bananas, Apples/ })).toHaveCount(1);
	expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
	await page.screenshot({ path: `../work/ask-${page.viewportSize()!.width}.png` });
});

test('Back returns to the question on a slow phone too', async ({ page }) => {
	await setUp(page);
	await page.goto('/?q=fruit');
	const which = page.getByRole('region', { name: 'Which one?' });
	await expect(which.getByRole('button')).toHaveCount(2);
	const cdp = await page.context().newCDPSession(page);
	await cdp.send('Emulation.setCPUThrottlingRate', { rate: 12 });
	await which.getByRole('button', { name: /^Bananas/ }).click();
	await expect(page).toHaveURL(/q=Bananas/i);
	await expect(which).toHaveCount(0);
	await page.goBack();
	await expect(box(page)).toHaveValue('fruit', { timeout: 15_000 });
	await expect(page).toHaveURL(/q=fruit$/);
	await expect(which.getByRole('button')).toHaveCount(2, { timeout: 15_000 });
});
