import { expect, setUp, test } from './help.ts';

const LIST = [{ want: { text: 'Full cream fresh milk, 2 l', type: 'milk-fresh', attrs: { fat: 'full-cream' }, qty: 2000, unit: 'ml' }, count: 2, label: 'Full cream fresh milk, 2 l' }];
/** Words that only stand in English texts of ours, never in a product name of the demo data. */
const ENGLISH = /\b(the|and|your|you|we|price|prices|store|stores|cheapest|with|seen|not|days|per litre|special|specials|list|show|more)\b/i;

test('the switch changes every text, and is remembered', async ({ page }) => {
	await setUp(page);
	await page.goto('/?q=whole+milk');
	const label = page.getByRole('article').first();
	await expect(label).toContainText('Best price per litre');
	await page.getByRole('button', { name: 'Afrikaans' }).click();
	await expect(label).toContainText('Beste prys per liter');
	await expect(label).toContainText(/R\d+,\d\d/);
	await expect(page.locator('ol > li').first()).toContainText(/vir \d/);
	await expect(page.locator('html')).toHaveAttribute('lang', 'af-ZA');
	await page.reload();
	await expect(label).toContainText('Beste prys per liter');
	await expect(page.getByRole('heading', { name: /Volroom/ })).toBeVisible();
	await page.goto('/settings');
	await expect(page.getByRole('button', { name: 'Afrikaans', pressed: true })).toBeVisible();
	await page.getByRole('main').getByRole('button', { name: 'English' }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('My stores and cards');
	await page.reload();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('My stores and cards');
});

test('no English is left on any page in Afrikaans', async ({ page }) => {
	test.setTimeout(90_000);
	await setUp(page, {}, LIST);
	await page.addInitScript(() => localStorage.setItem('tt.lang', 'af'));
	for (const url of ['/', '/?q=whole+milk', '/?q=zzqx', '/product?id=1', '/product?id=99999999', '/list', '/list?view=where', '/list?view=shop', '/specials', '/basket', '/shrink', '/about', '/settings', '/meals', '/meals?m=pap-mince-gravy', '/meals?view=plan&p=pap-mince-gravy,butternut-soup', '/scan', '/scan?view=type', '/scan?view=compare', '/scan?id=1', '/af/pryse', '/af/pryse/volroommelk', '/af/vergelyk', '/af/resepte', '/af/resepte/pap-met-kerriemaalvleis', '/af/resepte/umngqusho']) {
		await page.goto(url);
		// Until the words are here the page is still English, but hidden (data-wait).
		await page.waitForFunction(() => !document.documentElement.hasAttribute('data-wait') && !document.querySelector('main .skeleton'));
		const left = await page.evaluate(() => {
			// Names of products, stores and what the shopper wrote stay as they are.
			const texts: string[] = [document.title], walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
			while (walk.nextNode()) { const e = walk.currentNode.parentElement!; if (!e.closest('script, style, a[href^="/product?"], h1, .leader, [lang="en"], .item, option, label:has(.big-tick), .name')) texts.push(walk.currentNode.nodeValue!.trim()); }
			for (const e of document.querySelectorAll('[aria-label], [placeholder]')) texts.push(e.getAttribute('aria-label') ?? '', e.getAttribute('placeholder') ?? '');
			return texts.filter(Boolean);
		});
		expect(left.filter((t) => ENGLISH.test(t.replace(/Trolley Truth|open source|Open Font License|DEMO data.*|by GitHub/gi, ''))), url).toEqual([]);
	}
});

test('while the Afrikaans words are on their way, the English page is not in sight', async ({ page }) => {
	await setUp(page);
	await page.addInitScript(() => localStorage.setItem('tt.lang', 'af'));
	await page.route(/\/_app\/.*\.js/, async (r) => { await new Promise((d) => setTimeout(d, 300)); await r.continue(); });
	await page.goto('/', { waitUntil: 'commit' });
	const h1 = page.locator('h1');
	await h1.waitFor({ state: 'attached' });
	const first = await h1.evaluate((e) => ({ text: e.textContent, seen: getComputedStyle(e).visibility }));
	expect(first.text).toMatch(/cheapest/i);
	expect(first.seen).toBe('hidden');
	await expect(h1).toHaveText('Wie het die goedkoopste…');
	await expect(h1).toBeVisible();
});

test.describe('a browser in Afrikaans', () => {
	test.use({ locale: 'af-ZA' });
	test('starts in Afrikaans without a choice', async ({ page }) => {
		await setUp(page);
		await page.goto('/');
		await expect(page.getByRole('heading', { level: 1 })).toHaveText('Wie het die goedkoopste…');
		await expect(page.locator('html')).not.toHaveAttribute('data-wait', '');
	});
});

test('someone who starts on an Afrikaans page goes on in Afrikaans', async ({ page }) => {
	await setUp(page);
	await page.goto('/af/pryse/volroommelk');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText(/^Goedkoopste volroommelk by [3-6] winkels$/);
	await page.getByRole('link', { name: /Vergelyk al \d+/ }).click();
	await expect(page.getByRole('article').first()).toContainText('Beste prys per liter');
	await page.goBack();
	await page.getByRole('link', { name: 'English' }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText(/^Cheapest full cream milk at [3-6] SA stores$/);
	await page.goto('/about');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('How Trolley Truth works');
});

test('in the shop in Afrikaans: decimal commas, "2 vir R90", and an answer in Afrikaans', async ({ page }) => {
	await setUp(page);
	await page.addInitScript(() => localStorage.setItem('tt.lang', 'af'));
	await page.goto('/scan?view=type');
	await page.getByLabel('Wat is dit?').fill('wit suiker');
	await page.getByLabel('Prys', { exact: true }).fill('2 vir R900,00');
	await page.getByLabel('Grootte van een pak').fill('1,5 kg');
	await expect(page.locator('[data-level]')).toContainText(/Daar is beter pryse.*bo die middelste prys van R\d+,\d\d per kg/s);
	await page.getByRole('button', { name: 'Vergelyk met die pak langsaan' }).click();
	await page.getByRole('group', { name: 'Pak 2' }).getByLabel('Prys').fill('54,99');
	await page.getByRole('group', { name: 'Pak 2' }).getByLabel('Grootte van een').fill('2 kg');
	await expect(page.getByText('Vat pak 2')).toBeVisible();
});

test('a recipe follows the switch: its name, steps and what to do the day before', async ({ page }) => {
	await setUp(page);
	await page.goto('/meals?m=pap-mince-gravy');
	await expect(page.locator('ol.steps')).toContainText('Taste for salt and serve over the pap.');
	await page.getByRole('button', { name: 'Afrikaans' }).first().click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Pap met kerriemaalvleis en aartappel');
	await expect(page.locator('ol.steps')).toContainText('Proe of dit sout nodig het en skep dit oor die pap.');
	await expect(page.locator('ol.steps')).not.toContainText(' the ');
	await expect(page.getByText('net in Engels')).toHaveCount(0);
});

test('ingredients of a meal are in Afrikaans, and so is the search for a meal', async ({ page }) => {
	await setUp(page);
	await page.addInitScript(() => localStorage.setItem('tt.lang', 'af'));
	await page.goto('/meals');
	await page.getByRole('searchbox', { name: /Soek ’n ete/ }).fill('maalvleis aartappels');
	await expect(page.locator('main li')).toHaveCount(1);
	await page.goto('/meals?m=pap-mince-gravy');
	await expect(page.getByText('400 g beesmaalvleis')).toBeVisible();
	await expect(page.getByRole('checkbox', { name: /kookolie/ })).toBeVisible();
	await expect(page.locator('main')).not.toContainText('beef mince');
});
