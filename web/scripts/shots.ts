/** Screenshots of every page, phone and desktop, light and dark: `bun scripts/shots.ts <folder> [base address] [only]`. */
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { installedChromium } from './browser.ts';

const out = process.argv[2] ?? 'shots', base = process.argv[3] ?? 'http://127.0.0.1:8862', only = process.argv[4]?.split(',');
mkdirSync(out, { recursive: true });
const want = (text: string, type: string, attrs = {}, qty?: number, unit?: string) => ({ text, type, attrs, ...(qty ? { qty, unit } : {}) });
const LIST = [
	{ key: 'a', want: want('Full cream milk, 2 l', 'milk-fresh', { fat: 'full-cream' }, 2000, 'ml'), count: 2, label: 'Full cream milk, 2 l' },
	{ key: 'b', want: want('Brown bread', 'bread', { breadColour: 'brown' }), count: 1, label: 'Brown bread' },
	{ key: 'c', want: want('Eggs, 18', 'eggs', {}, 18, 'each'), count: 1, label: 'Eggs, 18' },
	{ key: 'd', productId: 4, count: 1, label: 'Karoo Gold Full Cream Fresh milk 2L' },
	{ key: 'e', want: want('Birthday candles', ''), count: 1, label: 'Birthday candles' }
];
const PAGES: Record<string, string> = {
	welcome: '/', home: '/', search: '/?q=whole+milk', words: '/?q=milk', none: '/?q=zzqx', product: '/product?id=99', list: '/list', where: '/list?view=where', shop: '/list?view=shop',
	specials: '/specials', basket: '/basket', shrink: '/shrink', meals: '/meals', meal: '/meals?m=pap-mince-gravy', week: '/meals?view=plan&p=pap-mince-gravy,butternut-soup', about: '/about', settings: '/settings', missing: '/nope'
};
const browser = await chromium.launch({ executablePath: installedChromium() });
for (const [size, width, height] of [['phone', 390, 844], ['desk', 1280, 900]] as const) for (const colorScheme of ['light', 'dark'] as const) {
	const ctx = await browser.newContext({ viewport: { width, height }, colorScheme, serviceWorkers: 'block', reducedMotion: 'reduce' });
	for (const [name, url] of Object.entries(PAGES)) {
		if (only && !only.includes(name)) continue;
		const page = await ctx.newPage();
		page.on('console', (m) => { if (m.type() === 'error' && name !== 'missing') console.log(name, size, m.text().slice(0, 200)); });
		page.on('pageerror', (e) => console.log(name, size, 'PAGE ERROR', e.message));
		await page.addInitScript(([list, first]) => {
			if (!first) localStorage.setItem('tt.prefs', JSON.stringify({ welcomed: true, cards: ['xtra-savings'], stores: [] }));
			else localStorage.removeItem('tt.prefs');
			localStorage.setItem('tt.list', list as string);
		}, [JSON.stringify(LIST), name === 'welcome'] as const);
		await page.goto(base + url);
		await page.waitForTimeout(Number(process.env.WAIT ?? 900));
		const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
		if (wide > 0) console.log(name, size, `scrolls sideways by ${wide}px`);
		// A fixed bar would sit in the middle of a full-page picture.
		if (size === 'phone' && !['home', 'shop', 'specials'].includes(name)) await page.evaluate(() => document.querySelector<HTMLElement>('nav.tabs')?.style.setProperty('display', 'none'));
		await page.screenshot({ path: `${out}/${name}-${size}-${colorScheme}.png`, fullPage: name !== 'specials' });
		await page.close();
	}
	await ctx.close();
}
await browser.close();
