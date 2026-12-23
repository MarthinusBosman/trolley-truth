/** Draws the app icons from static/icon.svg with the installed Chromium: `bun scripts/icons.ts`. */
import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { installedChromium } from './browser.ts';

const out = path.resolve(import.meta.dir, '../static');
const svg = readFileSync(path.join(out, 'icon.svg'), 'utf8');
const browser = await chromium.launch({ executablePath: installedChromium() });
const page = await browser.newPage();
async function draw(file: string, size: number, full: boolean) {
	await page.setViewportSize({ width: size, height: size });
	// Maskable and Apple icons are cut by the phone, so they get square corners and more room around the drawing.
	const art = full ? svg.replace('rx="6"', '').replace(/translate\([^)]*\) scale\([^)]*\)/, 'translate(6.4 6.2) scale(.62)') : svg;
	await page.setContent(`<style>*{margin:0}svg{display:block;width:100vw;height:100vh}</style>${art}`);
	await page.screenshot({ path: path.join(out, file), omitBackground: true });
}
await draw('icon-192.png', 192, false);
await draw('icon-512.png', 512, false);
await draw('icon-maskable-512.png', 512, true);
await draw('apple-touch-icon.png', 180, true);
await browser.close();
