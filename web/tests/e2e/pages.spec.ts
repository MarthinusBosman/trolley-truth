import { readFileSync } from 'node:fs';
import { cents, expect, setUp, test } from './help.ts';

test('a grocery page answers without any script, and agrees with the search', async ({ page, browser, baseURL }) => {
	const plain = await (await browser.newContext({ javaScriptEnabled: false, baseURL })).newPage();
	await plain.goto('/prices/full-cream-milk');
	await expect(plain.getByRole('heading', { level: 1 })).toHaveText(/^Cheapest full cream milk at [3-6] SA stores$/);
	await expect(plain.getByRole('main')).toContainText('Prices seen up to 23 December 2026');
	const best = cents((await plain.locator('main section .fig').first().textContent())!);
	const units = (await plain.getByRole('table').first().locator('tbody td:last-child').allTextContents()).map(cents);
	expect(units.length).toBeGreaterThan(2);
	expect(units[0]).toBe(best);
	expect(units).toEqual([...units].sort((a, b) => a - b));
	await plain.context().close();
	await setUp(page);
	await page.goto('/?q=full+cream+milk');
	expect(cents((await page.getByRole('article').first().locator('.figure .fig').textContent())!)).toBe(best);
});

test('every page in the sitemap exists, is in it once, and points to itself and its twin', async ({ request }) => {
	test.setTimeout(240_000); // over 500 pages
	const xml = await (await request.get('/sitemap.xml')).text();
	const urls = [...xml.matchAll(/<loc>https:\/\/trolleytruth\.pages\.dev([^<]*)<\/loc>/g)].map((m) => m[1]!);
	expect(new Set(urls).size).toBe(urls.length);
	expect(urls.length).toBeGreaterThan(40);
	const titles = new Set<string>();
	for (const url of urls) {
		const r = await request.get(url), html = await r.text();
		expect(r.status(), url).toBe(200);
		expect(/rel="canonical" href="https:\/\/trolleytruth\.pages\.dev([^"]*)"/.exec(html)?.[1], url).toBe(url);
		expect(html, url).not.toContain('noindex');
		expect(/<html lang="(\w\w)-ZA"/.exec(html)?.[1], url).toBe(url.startsWith('/af/') ? 'af' : 'en');
		titles.add(/<title>([^<]+)</.exec(html)![1]!);
		for (const m of html.matchAll(/hreflang="[^"]+" href="https:\/\/trolleytruth\.pages\.dev([^"]*)"/g)) expect(urls, url).toContain(m[1]);
		for (const m of html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)) expect(() => JSON.parse(m[1]!), url).not.toThrow();
	}
	expect(titles.size).toBe(urls.length);
});

test('links on a page made in advance lead somewhere, and it has no script of its own', async ({ request }) => {
	for (const url of ['/prices', '/prices/full-cream-milk', '/af/pryse/volroommelk', '/recipes', '/recipes/pap-mince-gravy', '/af/resepte/pap-met-kerriemaalvleis', '/af/resepte/umngqusho']) {
		const html = await (await request.get(url)).text();
		expect([...html.matchAll(/<script(?![^>]*ld\+json)[^>]*>/g)].map((m) => m[0]), url).toEqual(['<script src="/theme.js">']);
		for (const [, href] of html.matchAll(/<a [^>]*href="(\/[^"#]*)/g)) expect((await request.get(href!.replace(/&amp;/g, '&'))).status(), `${url} -> ${href}`).toBe(200);
	}
});

test('axe finds nothing wrong, in both languages', async ({ browser, baseURL }, info) => {
	test.setTimeout(120_000);
	const ctx = await browser.newContext({ bypassCSP: true, baseURL, viewport: info.project.use.viewport, colorScheme: info.project.use.colorScheme, reducedMotion: 'reduce' });
	const axe = readFileSync(new URL('../../node_modules/axe-core/axe.min.js', import.meta.url), 'utf8');
	const page = await ctx.newPage();
	await page.clock.setFixedTime(new Date('2026-12-23T10:00:00+02:00'));
	for (const url of ['/', '/?q=milk', '/product?id=1', '/list', '/specials', '/basket', '/shrink', '/about', '/settings', '/prices', '/prices/full-cream-milk', '/compare', '/af/pryse/volroommelk', '/recipes', '/recipes/pap-mince-gravy', '/af/resepte/umngqusho', '/meals?m=pap-mince-gravy']) {
		await page.goto(url);
		await page.waitForFunction(() => !document.querySelector('main .skeleton'));
		await page.evaluate(axe);
		const bad = await page.evaluate(async () => (await (window as unknown as { axe: { run: (o: object) => Promise<{ violations: { id: string; nodes: { target: string[] }[] }[] }> } }).axe.run({ runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] })).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`));
		expect(bad, url).toEqual([]);
	}
	await ctx.close();
});
