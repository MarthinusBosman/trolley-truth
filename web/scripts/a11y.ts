/**
 * Checks pages with axe (WCAG 2.2 A and AA, plus good practice): `bun scripts/a11y.ts <base address> [language]`. Phone and desktop, light and dark.
 * Ends with 1 when anything is found.
 */
import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { installedChromium } from './browser.ts';

const base = process.argv[2] ?? 'http://127.0.0.1:8862', lang = process.argv[3] ?? 'en';
const axe = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const want = (text: string, type: string, attrs = {}, qty?: number, unit?: string) => ({ text, type, attrs, ...(qty ? { qty, unit } : {}) });
const LIST = [
	{ want: want('Full cream milk, 2 l', 'milk-fresh', { fat: 'full-cream' }, 2000, 'ml'), count: 2, label: 'Full cream milk, 2 l' },
	{ want: want('Brown bread', 'bread', { breadColour: 'brown' }), count: 1, label: 'Brown bread' },
	{ productId: 4, count: 1, label: 'A product' }, { want: want('Birthday candles', ''), count: 1, label: 'Birthday candles' }
];
export const PATHS = [
	'/', '/?q=full+cream+milk', '/?q=zzqx', '/product?id=1', '/product?id=99999999', '/list', '/list?view=where', '/list?view=shop', '/specials', '/basket', '/meals', '/meals?m=pap-mince-gravy', '/meals?view=plan&p=pap-mince-gravy,butternut-soup', '/scan', '/scan?view=type', '/scan?view=compare', '/scan?id=1', '/shrink', '/about', '/settings', '/nope',
	'/prices', '/prices/full-cream-milk', '/compare', '/compare/checkers-vs-pick-n-pay', '/af/pryse', '/af/pryse/volroommelk', '/af/vergelyk/checkers-teenoor-pick-n-pay',
	'/recipes', '/recipes/pap-mince-gravy', '/recipes/umngqusho', '/af/resepte', '/af/resepte/botterskorsiesop'
];
type Found = { id: string; impact: string; help: string; nodes: { target: string[]; failureSummary: string }[] };
const browser = await chromium.launch({ executablePath: installedChromium() });
const all = new Map<string, { help: string; where: Set<string>; sample: string }>();
let pages = 0;
for (const [width, height, colorScheme] of [[390, 844, 'light'], [1280, 900, 'dark'], [390, 844, 'dark'], [1280, 900, 'light']] as const) {
	const ctx = await browser.newContext({ viewport: { width, height }, colorScheme, serviceWorkers: 'block', reducedMotion: 'reduce', bypassCSP: true });
	await ctx.addInitScript(([list, l]) => {
		localStorage.setItem('tt.prefs', JSON.stringify({ welcomed: location.search !== '', cards: [], stores: [] }));
		localStorage.setItem('tt.list', list!);
		localStorage.setItem('tt.lang', l!);
	}, [JSON.stringify(LIST), lang]);
	for (const p of PATHS) {
		const page = await ctx.newPage();
		const r = await page.goto(base + p);
		if (r?.status() === 404 && p !== '/nope') { if (width === 390 && colorScheme === 'light') console.log(`${p}: no such page`); await page.close(); continue; }
		await page.waitForFunction(() => !document.querySelector('main .skeleton'), null, { timeout: 30_000 }).catch(() => console.log(`${p}: still loading`));
		await page.waitForTimeout(300);
		await page.evaluate(axe);
		const found = await page.evaluate(async () => (await (window as unknown as { axe: { run: (o: object) => Promise<{ violations: unknown[] }> } }).axe.run({ runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] })).violations) as Found[];
		pages++;
		for (const v of found) for (const n of v.nodes) {
			const key = `${v.impact} ${v.id} ${n.target.join(' ').replace(/svelte-\w+/g, '').replace(/nth-child\(\d+\)/g, 'nth-child(n)').replace(/#add-\d+/g, '#add')}`;
			const a = all.get(key) ?? all.set(key, { help: v.help, where: new Set(), sample: n.failureSummary.split('\n')[1]?.trim() ?? '' }).get(key)!;
			a.where.add(`${p} ${width} ${colorScheme}`);
		}
		await page.close();
	}
	await ctx.close();
}
await browser.close();
for (const [k, a] of all) console.log(`${k}\n    ${a.help}: ${a.sample}\n    ${[...a.where].slice(0, 4).join(', ')}${a.where.size > 4 ? ` and ${a.where.size - 4} more` : ''}`);
console.log(`${pages} pages looked at, ${all.size} kinds of problem`);
if (all.size) process.exit(1);
