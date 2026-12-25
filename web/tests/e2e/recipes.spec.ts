import { cents, expect, setUp, test } from './help.ts';

const SITE = 'https://trolleytruth.pages.dev';
interface Known { '@type': string; name?: string; totalTime?: string; recipeYield?: string; recipeIngredient?: string[]; recipeInstructions?: { text: string }[]; [k: string]: unknown }
const known = (html: string): Known => (JSON.parse(/<script type="application\/ld\+json">(.*?)<\/script>/.exec(html)![1]!)['@graph'] as Known[]).find((x) => x['@type'] === 'Recipe')!;

test('a recipe opens without any script, with its steps, its price and the day', async ({ browser, baseURL }) => {
	const page = await (await browser.newContext({ javaScriptEnabled: false, baseURL })).newPage();
	await page.goto('/recipes/pap-mince-gravy');
	const main = page.getByRole('main');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Pap with curried mince and potato');
	await expect(main).toContainText('400 g beef mince');
	await expect(main).toContainText('Simmer for 20 minutes until the potato is soft.');
	await expect(main).toContainText(/Prices seen (on|from) .*Dec 2026/);
	await expect(main).toContainText('Put leftovers in the fridge within two hours');
	const lines = (await page.locator('section.slip li .leader + span').allTextContents()).map(cents);
	expect(lines.length).toBeGreaterThan(2);
	expect(lines.reduce((a, b) => a + b, 0)).toBe(cents((await page.locator('section.slip .fig').textContent())!));
	await page.context().close();
});

test('the page and the app give the same price for the same meal', async ({ page }) => {
	await setUp(page);
	await page.goto('/recipes/pap-mince-gravy');
	const both = async () => [cents((await page.locator('main .bg-label .fig').innerText())), cents(await page.locator('section.slip .fig').innerText())];
	const plain = await both();
	await page.getByRole('link', { name: 'For more or fewer people' }).click();
	await expect(page.getByRole('checkbox', { name: /beef mince/ })).toBeVisible(); // 4 people, as in the recipe
	expect(await both()).toEqual(plain);
});

test('from a recipe to a week around it', async ({ page }) => {
	await setUp(page);
	await page.goto('/recipes/pap-mince-gravy');
	await page.getByRole('link', { name: 'Plan a week with this meal' }).click();
	const meals = page.locator('main ol li');
	await expect(meals).toHaveCount(5);
	await expect(page.getByRole('button', { name: 'Keep Pap with curried mince and potato' })).toHaveAttribute('aria-pressed', 'true');
	const names = async () => (await meals.getByRole('link').allInnerTexts()).sort();
	const other = (await names()).find((n) => !n.startsWith('Pap with curried'))!;
	await page.getByRole('button', { name: `Swap ${other}` }).click();
	await expect.poll(names).not.toContain(other);
	const now = await names();
	expect(now).toContain('Pap with curried mince and potato');
	await page.reload(); // the plan as it was, not a new one
	await expect(meals).toHaveCount(5);
	expect(await names()).toEqual(now);
});

test('share gives the address of the recipe, in the language of the page; old links still open', async ({ page }) => {
	await setUp(page);
	await page.addInitScript(() => { Object.defineProperty(navigator, 'share', { value: async (d: ShareData) => { (window as unknown as { sent: ShareData }).sent = d; } }); });
	await page.goto('/meals?m=pap-mince-gravy&n=6');
	await expect(page.getByText('600 g beef mince')).toBeVisible(); // a link from before: six people
	const sent = async () => { await page.getByRole('button', { name: /^(Share this meal|Deel hierdie ete)$/ }).click(); return page.evaluate(() => (window as unknown as { sent: ShareData }).sent); };
	expect(new URL((await sent()).url!).pathname).toBe('/recipes/pap-mince-gravy');
	await page.getByRole('button', { name: 'Afrikaans' }).first().click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Pap met kerriemaalvleis en aartappel');
	const af = await sent();
	expect(new URL(af.url!).pathname).toBe('/af/resepte/pap-met-kerriemaalvleis');
	expect(af.text).toContain('Pap met kerriemaalvleis en aartappel');
	await page.goto(new URL(af.url!).pathname);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Pap met kerriemaalvleis en aartappel');
	await page.getByRole('link', { name: 'English' }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Pap with curried mince and potato');
});

test('the preview for WhatsApp: name, price with its day, and a picture of its own', async ({ request }) => {
	for (const [url, title, costs, picture] of [['/recipes/pap-mince-gravy', /^Pap with curried mince and potato: recipe/, /^R\d+\.\d\d a serving, .*27 December 2026/, 'en-pap-mince-gravy'], ['/af/resepte/pap-met-kerriemaalvleis', /^Pap met kerriemaalvleis en aartappel: resep/, /^R\d+,\d\d per porsie, .*27 Desember 2026/, 'af-pap-mince-gravy']] as const) {
		const html = await (await request.get(url)).text(), og = (p: string) => new RegExp(`property="og:${p}" content="([^"]*)"`).exec(html)![1]!;
		expect(og('title')).toMatch(title);
		// A special in this one ends on the 27th: the title has no room to say that, so it gives no price; the text gives both.
		expect(og('title')).not.toMatch(/R\d/);
		expect(og('description')).toMatch(costs);
		expect(og('url')).toBe(SITE + url);
		expect(og('image')).toBe(`${SITE}/og/r/${picture}.png`);
		const png = await request.get(new URL(og('image')).pathname);
		expect(png.status()).toBe(200);
		expect((await png.body()).length).toBeLessThan(300_000);
		const send = /href="(https:\/\/wa\.me[^"]*)"/.exec(html)![1]!;
		expect(new URL(send).searchParams.get('text')).toContain(SITE + url);
	}
});

test('structured data says what the page says, and nothing we do not know', async ({ request }) => {
	const html = await (await request.get('/recipes/pap-mince-gravy')).text(), r = known(html), text = html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, ' ');
	expect(r.totalTime).toBe('PT45M');
	expect(r.recipeYield).toBe('4');
	expect(r.recipeIngredient).toContain('400 g beef mince');
	expect(r.recipeInstructions!.length).toBe(5);
	for (const s of r.recipeInstructions!) expect(text).toContain(s.text);
	for (const no of ['aggregateRating', 'review', 'image', 'offers', 'prepTime', 'cookTime', 'nutrition', 'datePublished']) expect(r, no).not.toHaveProperty(no);
	// Soaking overnight is not in our minutes, so there we give no time at all.
	const samp = known(await (await request.get('/recipes/umngqusho')).text());
	expect(samp).not.toHaveProperty('totalTime');
	expect(samp.recipeInstructions![0]!.text).toContain('Soak');
});

test('a recipe nobody can sell today keeps its page and says so', async ({ page, request }) => {
	const list = await (await request.get('/recipes')).text();
	const urls = [...list.matchAll(/<li[^>]*><a href="(\/recipes\/[^"]+)"[\s\S]*?<\/li>/g)];
	expect(urls.length).toBe(126);
	const bare = urls.find((m) => !/R\d/.test(m[0]));
	expect(bare, 'the demo data can price only some of them').toBeTruthy();
	await setUp(page);
	await page.goto(bare![1]!);
	await expect(page.getByText('No store we follow has everything for this today')).toBeVisible();
	await expect(page.locator('ol.steps li').first()).toBeVisible();
	await expect(page.locator('main')).not.toContainText(/R\d/);
});

test('the search for a meal knows both languages, whatever the page is in', async ({ page }) => {
	await setUp(page);
	await page.goto('/meals');
	const box = page.getByRole('searchbox', { name: 'Find a meal' }), meals = page.locator('main li');
	await box.fill('maalvleis aartappels');
	await expect(meals).toHaveCount(1);
	await expect(meals).toContainText('Pap with curried mince and potato');
	await box.fill('botterskorsiesop');
	await expect(meals).toContainText('Butternut soup');
	await page.getByRole('button', { name: 'Afrikaans' }).first().click();
	await expect(meals).toContainText('Botterskorsiesop');
	await page.getByRole('searchbox').first().fill('butternut soup');
	await expect(meals).toHaveCount(1);
	await expect(page.getByText('net in Engels')).toHaveCount(0);
});

test('no sideways scroll at 360 px, and links are big enough to touch', async ({ page }) => {
	await page.setViewportSize({ width: 360, height: 740 });
	for (const url of ['/recipes', '/recipes/pap-mince-gravy', '/af/resepte', '/af/resepte/pap-met-kerriemaalvleis', '/af/resepte/botterskorsie-en-kekerertjiebredie', '/recipes/mealie-meal-tart']) {
		await page.goto(url);
		expect(await page.evaluate(() => document.documentElement.scrollWidth), url).toBeLessThanOrEqual(360);
		const low = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('main .btn, main .chip, nav a')].filter((e) => e.offsetParent && e.getBoundingClientRect().height < 43.5).map((e) => e.textContent!.trim()));
		expect(low, url).toEqual([]);
	}
});
