import { expect, setUp, test } from './help.ts';

/** A tin that is almost the same size, and a way to report a mistake without an account. */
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

test('a mistake can be reported without an account: copy the report, also when the browser refuses to copy', async ({ page }) => {
	await setUp(page);
	await page.addInitScript(() => { const w = window as { got?: string; refuse?: boolean }; Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (s: string) => { if (w.refuse) throw new Error('no'); w.got = s; } } }); });
	await page.goto('/product?id=1');
	const button = page.getByRole('button', { name: 'Copy the report' });
	await expect(page.getByRole('main')).toContainText('The form is on GitHub, where you need a free account.');
	await button.click();
	await expect(page.getByText('Report copied. Add what is wrong before you send it.')).toBeVisible();
	const text = (await page.evaluate(() => (window as { got?: string }).got))!;
	expect(text).toContain('Mistake: ');
	expect(text).toContain('/product?id=1\n');
	expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(44);
	await page.evaluate(() => { (window as { refuse?: boolean }).refuse = true; });
	await button.click();
	const box = page.getByLabel('Your browser would not copy it. Select the text here and copy it yourself.');
	await expect(box).toHaveValue(text);
	expect(await box.evaluate((t: HTMLTextAreaElement) => t.value.slice(t.selectionStart, t.selectionEnd))).toBe(text);
	expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});
