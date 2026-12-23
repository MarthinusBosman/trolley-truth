/** Draws the link-preview pictures in static/og, one per page: `bun scripts/og.ts [names]`. */
import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { installedChromium } from './browser.ts';

const root = path.resolve(import.meta.dir, '../static');
const font = readFileSync(path.join(root, 'fonts/archivo.woff2')).toString('base64');
const PAGES: Record<string, { say: string; big: string; small: string; strip: string }> = {
	home: { say: 'What groceries really cost', big: 'R/litre', small: 'not R per pack', strip: 'Compare South African stores by the price that matters' },
	product: { say: 'One product, every store', big: 'R/kg', small: 'at each store', strip: 'Today’s price, the price history, and whether the special is real' },
	list: { say: 'Your list, the cheapest way', big: 'milk x3', small: 'any brand', strip: 'See which store is cheapest for the whole trolley' },
	specials: { say: 'Which specials are real?', big: 'Was?', small: 'We kept the slips', strip: 'Every special checked against the prices we saw before it' },
	basket: { say: 'Which store is cheapest?', big: 'The basics', small: 'same basket, every store', strip: 'Maize meal, bread, milk, eggs, oil and more, every day' },
	meals: { say: 'What can we cook tonight?', big: 'R/meal', small: 'and at the till', strip: 'Weekday recipes with prices, and a plan for the week' },
	scan: { say: 'Is this price good?', big: 'Scan', small: 'and see at once', strip: 'Point your phone at the barcode, or type the shelf price' },
	shrink: { say: 'Packs that got smaller', big: '1 kg', small: 'is now 900 g', strip: 'Less inside, same price. Named here.' },
	about: { say: 'How Trolley Truth works', big: 'R0.00', small: 'no ads, no account', strip: 'Free and open source. It knows nothing about you.' },
	prices: { say: 'What is the lowest price?', big: 'R/litre', small: 'at every store', strip: 'Everyday groceries: the best price at each South African store' },
	compare: { say: 'Which store is cheaper?', big: 'A or B?', small: 'same brand, same size', strip: 'The same products at two stores, counted aisle by aisle' },
	'af-prices': { say: 'Wat is die laagste prys?', big: 'R/liter', small: 'by elke winkel', strip: 'Alledaagse kruideniersware: die beste prys by elke winkel' },
	'af-compare': { say: 'Watter winkel is goedkoper?', big: 'A of B?', small: 'selfde merk, selfde grootte', strip: 'Dieselfde produkte by twee winkels, afdeling vir afdeling getel' }
};
const logo = '<svg width="76" height="76" viewBox="0 0 32 32"><path d="M3 5h22l4 5v12H3z" fill="#ffd21f"/><path d="m9 13 4.5 4.5L22 9" fill="none" stroke="#16191a" stroke-width="3.6" stroke-linecap="square"/><circle cx="9" cy="27" r="2.8" fill="#ffd21f"/><circle cx="23" cy="27" r="2.8" fill="#ffd21f"/></svg>';
const browser = await chromium.launch({ executablePath: installedChromium() });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
/** `bun scripts/og.ts prices compare` draws only those. */
const only = process.argv.slice(2);
for (const [name, p] of Object.entries(PAGES)) {
	if (only.length && !only.includes(name)) continue;
	await page.setContent(`<style>
		@font-face{font-family:A;src:url(data:font/woff2;base64,${font});font-weight:400 800;font-stretch:62% 100%}
		*{margin:0;box-sizing:border-box}body{width:1200px;height:630px;background:#16191a;color:#f3f5f1;font-family:A;word-spacing:.07em;padding:52px 64px;display:flex;flex-direction:column}
		header{display:flex;align-items:center;gap:22px;font-size:46px;font-weight:800;font-stretch:80%}
		h1{font-size:62px;font-weight:750;font-stretch:84%;margin:34px 0 26px;line-height:1}
		.l{flex:1;background:#ffd21f;color:#16191a;border-radius:12px;display:flex;flex-direction:column;overflow:hidden}
		.t{flex:1;display:flex;align-items:center;gap:34px;padding:0 36px}
		.b{font-size:190px;font-weight:800;font-stretch:66%;line-height:.9;letter-spacing:-.015em;white-space:nowrap}.s{font-size:50px;font-weight:700;font-stretch:80%;line-height:1.05}
		.p{margin:0 8px 8px;background:#fff;border-radius:7px;padding:20px 28px;font-size:34px;font-weight:600}
	</style><header>${logo}Trolley Truth</header><h1>${p.say}</h1><div class="l"><div class="t"><span class="b">${p.big}</span><span class="s">${p.small}</span></div><div class="p">${p.strip}</div></div>`);
	await page.evaluate(() => document.fonts.ready);
	await page.screenshot({ path: path.join(root, 'og', `${name}.png`) });
}
await browser.close();
