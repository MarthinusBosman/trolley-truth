import { readFileSync } from 'node:fs';
import { box, expect, setUp, test } from './help.ts';

const PAGES = ['/', '/?q=milk', '/?q=whole+milk', '/product?id=1', '/list', '/list?view=where', '/list?view=shop', '/specials', '/basket', '/shrink', '/about', '/settings', '/meals', '/meals?m=pap-mince-gravy', '/meals?view=plan&p=pap-mince-gravy,butternut-soup', '/scan', '/scan?view=type', '/scan?view=compare', '/scan?id=1'];
const LIST = [{ want: { text: 'Full cream fresh milk, 2 l', type: 'milk-fresh', attrs: { fat: 'full-cream' }, qty: 2000, unit: 'ml' }, count: 2, label: 'Full cream fresh milk, 2 l' }, { productId: 1, count: 1, label: 'A product with quite a long name to see how it wraps, 1 l' }];

test('no sideways scroll at 360 px, and controls are big enough to touch', async ({ page }) => {
	test.setTimeout(60_000);
	await setUp(page, {}, LIST);
	await page.setViewportSize({ width: 360, height: 740 });
	for (const url of PAGES) {
		await page.goto(url);
		await page.waitForFunction(() => !document.querySelector('main .skeleton'));
		expect(await page.evaluate(() => document.documentElement.scrollWidth), url).toBeLessThanOrEqual(360);
		const small = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('button:not(.sr-only), select, input:not([type=checkbox]):not([type=file]), nav a, .btn, .chip, label:has(input[type=checkbox])')]
			.filter((e) => e.offsetParent && e.getBoundingClientRect().height > 0).filter((e) => { const r = e.getBoundingClientRect(); return r.height < 43.5 || r.width < 40; })
			.map((e) => `${e.tagName} ${e.textContent?.trim().slice(0, 30)} ${Math.round(e.getBoundingClientRect().width)}x${Math.round(e.getBoundingClientRect().height)}`));
		expect(small, url).toEqual([]);
	}
});

test('every page has one h1, its own title, a description and a preview picture that exists', async ({ page, request }) => {
	await setUp(page);
	const titles = new Set<string>();
	for (const url of ['/', '/product', '/list', '/specials', '/basket', '/shrink', '/about', '/settings', '/meals', '/scan']) {
		const html = await (await request.get(url)).text();
		const pick = (re: RegExp) => re.exec(html)?.[1] ?? '';
		titles.add(pick(/<title>([^<]+)<\/title>/));
		expect(pick(/name="description" content="([^"]+)"/).length, url).toBeGreaterThan(60);
		const og = new URL(pick(/property="og:image" content="([^"]+)"/));
		expect((await request.get(og.pathname)).status(), og.pathname).toBe(200);
		await page.goto(url);
		await expect(page.locator('h1')).toHaveCount(1);
	}
	expect(titles.size).toBe(10);
});

test('works without signal after one visit: search, list and in the store', async ({ page, context }) => {
	await setUp(page, {}, LIST);
	await page.goto('/');
	await page.evaluate(() => navigator.serviceWorker.ready);
	await expect.poll(() => page.evaluate(async () => (await (await caches.open('tt-index-v1')).keys()).length)).toBe(4);
	await context.setOffline(true);
	await page.goto('/list?view=shop');
	await expect(page.getByText('Full cream fresh milk, 2 l')).toBeVisible();
	await expect(page.getByText(/You are offline\. These are the prices of 23 Dec/)).toBeVisible();
	await page.getByRole('checkbox').first().check({ force: true });
	await expect(page.locator('.total')).toContainText(/R[1-9]/);
	await page.goto('/?q=whole+milk');
	await expect(page.getByRole('article').first()).toContainText('Best price per litre');
	await page.goto('/basket'); // never opened before, so not on the phone
	await expect(page.getByRole('heading', { name: 'We could not load the basket' })).toBeVisible();
	await context.setOffline(false);
});

test('old prices are never shown without a warning', async ({ page }) => {
	await setUp(page);
	await page.clock.setFixedTime(new Date('2027-01-02T10:00:00+02:00'));
	await page.goto('/?q=whole+milk');
	await expect(page.getByText(/These prices are 10 days old/)).toBeVisible();
});

test('when nothing loads we say so, and trying again works', async ({ page }) => {
	await setUp(page);
	await page.route('**/data/**', (r) => r.abort());
	await page.goto('/?q=whole+milk');
	await expect(page.getByRole('alert')).toContainText('We could not load the prices');
	await page.unroute('**/data/**');
	await page.getByRole('button', { name: 'Try again' }).click();
	await expect(page.getByRole('article').first()).toContainText('Best price per litre');
});

test('new prices replace the saved ones in the background', async ({ page }) => {
	await setUp(page);
	await page.goto('/?q=whole+milk');
	await expect(page.getByRole('article').first()).toBeVisible();
	await expect.poll(() => page.evaluate(async () => (await (await caches.open('tt-index-v1')).keys()).length)).toBe(4);
	await page.route('**/data/meta.json', async (r) => {
		const meta = await (await r.fetch()).json();
		await r.fulfill({ json: { ...meta, builtAt: '2026-12-24T06:05:00+02:00', day: '2026-12-24', stores: meta.stores.map((s: object) => ({ ...s, lastDay: '2026-12-24' })) } });
	});
	// Every file says which build it belongs to; one that belongs to another is not used.
	await page.route(/\/data\/(index|start)\.json/, async (r) => r.fulfill({ json: { ...(await (await r.fetch()).json()), built: '2026-12-24T06:05:00+02:00' } }));
	await page.clock.setFixedTime(new Date('2026-12-24T10:00:00+02:00'));
	await page.reload();
	await expect(page.locator('footer')).toContainText('Prices seen today, 24 Dec');
	await expect.poll(() => page.evaluate(async () => (await (await caches.open('tt-index-v1')).keys()).every((k) => !k.url.includes('2026-12-23')))).toBe(true);
});

test('strict headers, and an unknown page is a real 404', async ({ page, request }) => {
	const h = (await request.get('/')).headers();
	const csp = h['content-security-policy']!;
	expect(csp).toContain("default-src 'none'");
	expect(/script-src ([^;]*)/.exec(csp)![1]).not.toContain('unsafe');
	expect(csp).not.toContain('https:');
	expect(h['x-content-type-options']).toBe('nosniff');
	const r = await page.goto('/no-such-page');
	expect(r!.status()).toBe(404);
	await expect(page.getByRole('heading', { name: 'That shelf is empty' })).toBeVisible();
});

test('keyboard: skip link, visible focus, search from the first Tab', async ({ page }) => {
	await setUp(page);
	await page.goto('/about');
	await page.waitForFunction(() => !!document.querySelector('footer p'));
	await page.keyboard.press('Tab');
	await expect(page.getByRole('link', { name: 'Skip to the page' })).toBeFocused();
	await page.keyboard.press('Enter');
	await expect(page.locator('#main')).toBeFocused();
	await page.goto('/?q=eggs');
	await expect(page.getByRole('article').first()).toBeVisible();
	await box(page).focus();
	expect(await box(page).evaluate((e) => getComputedStyle(e).outlineStyle)).not.toBe('none');
});

test('text colours pass AA in light and dark', () => {
	const css = readFileSync(new URL('../../src/app.css', import.meta.url), 'utf8');
	const block = (start: string) => Object.fromEntries([...css.slice(css.indexOf(start), css.indexOf('}', css.indexOf(start))).matchAll(/--([\w-]+): (#[0-9a-f]{6})/g)].map((m) => [m[1]!, m[2]!]));
	const light = block(':root {'), dark = { ...light, ...block(":root[data-theme='dark'] {") };
	const lum = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i]!, 0);
	const ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x! + 0.05) / (y! + 0.05); };
	for (const t of [light, dark]) {
		for (const bg of ['rail', 'paper', 'sunk']) for (const fg of ['ink', 'muted']) expect(ratio(t[fg]!, t[bg]!), `${fg} on ${bg}`).toBeGreaterThan(4.5);
		for (const c of ['good', 'bad', 'warn', 'info']) for (const bg of [`${c}-bg`, 'paper']) expect(ratio(t[c]!, t[bg]!), `${c} on ${bg}`).toBeGreaterThan(4.5);
		expect(ratio(t['label-ink']!, t.label!)).toBeGreaterThan(7);
		expect(ratio(t.edge!, t.paper!), 'borders of controls').toBeGreaterThan(3);
	}
});
