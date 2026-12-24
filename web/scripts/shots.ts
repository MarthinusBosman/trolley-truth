/**
 * Screenshots of every page and state, phone and desktop, light and dark:
 *   bun scripts/shots.ts <folder> [base address] [only,these]
 * The list is typed into the real list page first, so it always fits the data that is being served.
 */
import { chromium, type BrowserContext, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { installedChromium } from './browser.ts';

const out = process.argv[2] ?? 'shots', base = process.argv[3] ?? 'http://127.0.0.1:8862', only = process.argv[4]?.split(',');
const PRODUCT = process.env.PRODUCT ?? '99';
/** SHOT_LANG=af takes them in Afrikaans. */
const LANG = process.env.SHOT_LANG ?? '';
mkdirSync(out, { recursive: true });
const ITEMS = 'full cream milk 2l x2, brown bread, eggs 18, maize meal, white sugar, sunflower oil, chicken breasts, potatoes, toilet paper, rooibos tea, peanut butter, birthday candles';

interface Shot { url: string; /** first visit: nothing saved */ fresh?: true; list?: true; /** only what fits on the screen */ fold?: true; mode?: 'offline' | 'failed'; act?: (p: Page) => Promise<unknown> }
const SHOTS: Record<string, Shot> = {
	first: { url: '/', fresh: true, fold: true }, 'first-full': { url: '/', fresh: true }, home: { url: '/', list: true },
	search: { url: '/?q=whole+milk', fold: true }, 'search-full': { url: '/?q=whole+milk' }, words: { url: '/?q=milk', fold: true }, none: { url: '/?q=zzqx' },
	product: { url: `/product?id=${PRODUCT}` }, gone: { url: '/product?id=99999999' },
	empty: { url: '/list' }, list: { url: '/list', list: true }, where: { url: '/list?view=where', list: true }, shop: { url: '/list?view=shop', list: true, fold: true },
	typing: { url: '/list', list: true, fold: true, act: (p) => p.getByRole('combobox').pressSequentially('butter') },
	specials: { url: '/specials', fold: true }, basket: { url: '/basket' }, scan: { url: '/scan' }, 'scan-found': { url: `/scan?id=${PRODUCT}` }, 'scan-compare': { url: '/scan?view=compare' }, meals: { url: '/meals', fold: true }, meal: { url: '/meals?m=pap-mince-gravy' }, week: { url: '/meals?view=plan&p=pap-mince-gravy,butternut-soup' }, shrink: { url: '/shrink' }, about: { url: '/about' }, settings: { url: '/settings' }, missing: { url: '/nope' }, prices: { url: '/prices/full-cream-milk' }, compare: { url: '/compare' }, recipe: { url: '/recipes/pap-mince-gravy' }, 'recipe-af': { url: '/af/resepte/umngqusho' }, recipes: { url: '/recipes' }, 'recipes-af': { url: '/af/resepte', fold: true },
	offline: { url: '/list?view=shop', list: true, fold: true, mode: 'offline' }, 'offline-basket': { url: '/basket', mode: 'offline' }, failed: { url: '/?q=whole+milk', mode: 'failed' }
};

const browser = await chromium.launch({ executablePath: installedChromium() });
const settle = async (p: Page) => {
	await p.waitForFunction(() => !document.querySelector('main .skeleton'), null, { timeout: 15_000 }).catch(() => {});
	await p.waitForTimeout(Number(process.env.SHOT_WAIT ?? 400));
};
/** Types the list once and hands back what the app saved. */
async function makeList(): Promise<string> {
	const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } }), p = await ctx.newPage();
	await p.goto(`${base}/list`);
	await p.getByRole('combobox').fill(ITEMS);
	await p.getByRole('combobox').press('Enter');
	await p.waitForFunction(() => JSON.parse(localStorage.getItem('tt.list') ?? '[]').length === 12, null, { timeout: 30_000 });
	const list = await p.evaluate(() => localStorage.getItem('tt.list')!);
	await ctx.close();
	return list;
}
const saved = await makeList();

async function shoot(ctx: BrowserContext, name: string, s: Shot, tag: string, phone: boolean) {
	const page = await ctx.newPage();
	if (!s.mode && name !== 'missing') page.on('console', (m) => { if (m.type() === 'error') console.log(name, tag, m.text().slice(0, 200)); });
	page.on('pageerror', (e) => console.log(name, tag, 'PAGE ERROR', e.message));
	await page.addInitScript(([list, prefs, lang]) => {
		if (lang) localStorage.setItem('tt.lang', lang);
		localStorage.setItem('tt.list', list!);
		if (prefs) localStorage.setItem('tt.prefs', prefs);
		else localStorage.removeItem('tt.prefs');
	}, [s.list ? saved : '[]', s.fresh ? '' : JSON.stringify({ welcomed: true, cards: ['xtra-savings'], stores: [] }), LANG] as const);
	if (s.mode === 'failed') await page.route('**/data/**', (r) => r.abort());
	if (s.mode === 'offline') {
		await page.goto(`${base}/`);
		await page.evaluate(() => navigator.serviceWorker.ready);
		await page.waitForFunction(async () => (await (await caches.open('tt-index-v1')).keys()).length >= 3, null, { timeout: 30_000 });
		await ctx.setOffline(true);
	}
	await page.goto(base + s.url);
	await settle(page);
	if (s.act) { await s.act(page); await page.waitForTimeout(500); }
	const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
	if (wide > 0) console.log(name, tag, `scrolls sideways by ${wide}px`);
	// A fixed bar would sit in the middle of a full-page picture.
	if (phone && !s.fold) await page.evaluate(() => document.querySelector<HTMLElement>('nav.tabs')?.style.setProperty('display', 'none'));
	await page.screenshot({ path: `${out}/${name}-${tag}.png`, fullPage: !s.fold });
	await page.close();
	await ctx.setOffline(false);
}
for (const [size, width, height] of [['phone', 390, 844], ['desk', 1280, 900]] as const) for (const colorScheme of ['light', 'dark'] as const) {
	const look = { viewport: { width, height }, colorScheme, reducedMotion: 'reduce' as const };
	const ctx = await browser.newContext({ ...look, serviceWorkers: 'block' });
	for (const [name, s] of Object.entries(SHOTS)) {
		if (only && !only.includes(name)) continue;
		const own = s.mode ? await browser.newContext({ ...look, serviceWorkers: s.mode === 'offline' ? 'allow' : 'block' }) : null;
		await shoot(own ?? ctx, name, s, `${size}-${colorScheme}`, size === 'phone').catch((e: Error) => console.log(name, size, colorScheme, 'FAILED', e.message.slice(0, 200)));
		await own?.close();
	}
	await ctx.close();
}
await browser.close();
