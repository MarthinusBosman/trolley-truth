/**
 * Draws the link-preview picture of every recipe in both languages, in static/og/r: `bun scripts/og-recipes.ts [ids]`. Run it again when a name, a
 * time or the look of the cards (scripts/og.ts) changes; a test says which are old. Sixteen colours are enough for this, so a file is about a
 * quarter of a normal one, and the 252 of them stay small in the repository.
 */
import { chromium } from '@playwright/test';
import { RECIPES } from '@tt/shared/meals/recipes/index';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { deflateSync, inflateSync } from 'node:zlib';
import { recipePicture } from '../src/lib/meals/address.ts';
import { pictureNote, pictureText } from '../src/lib/meals/picture.ts';
import { installedChromium } from './browser.ts';

const WIDTH = 1200, HEIGHT = 630;
type Rgb = [number, number, number];
const INK: Rgb = [0x16, 0x19, 0x1a], YELLOW: Rgb = [0xff, 0xd2, 0x1f], WHITE: Rgb = [255, 255, 255];
const mix = (a: Rgb, b: Rgb, t: number): Rgb => [0, 1, 2].map((i) => Math.round(a[i]! + (b[i]! - a[i]!) * t)) as Rgb;
/** The three colours of the card and the steps between them, for the edges of letters. */
const PALETTE: Rgb[] = [INK, YELLOW, WHITE, ...[1, 2, 3, 4, 5, 6].map((n) => mix(INK, YELLOW, n / 7)), ...[1, 2, 3, 4, 5, 6].map((n) => mix(INK, WHITE, n / 7)), mix(YELLOW, WHITE, 0.5)];

/** The pixels of a PNG as the browser makes them: 8 bits, not interlaced. */
function pixels(png: Buffer): { step: number; rows: Uint8Array[] } {
	let at = 8;
	const parts: Buffer[] = [], step = png[25] === 6 ? 4 : 3;
	while (at < png.length) { const n = png.readUInt32BE(at), type = png.toString('latin1', at + 4, at + 8); if (type === 'IDAT') parts.push(png.subarray(at + 8, at + 8 + n)); at += 12 + n; }
	const raw = inflateSync(Buffer.concat(parts)), line = WIDTH * step, rows: Uint8Array[] = [];
	for (let y = 0; y < HEIGHT; y++) {
		const kind = raw[y * (line + 1)]!, row = new Uint8Array(raw.subarray(y * (line + 1) + 1, (y + 1) * (line + 1))), up = rows[y - 1];
		for (let x = 0; x < line; x++) {
			const a = x >= step ? row[x - step]! : 0, b = up ? up[x]! : 0, c = up && x >= step ? up[x - step]! : 0;
			if (kind === 1) row[x]! += a;
			else if (kind === 2) row[x]! += b;
			else if (kind === 3) row[x]! += (a + b) >> 1;
			else if (kind === 4) { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); row[x]! += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
		}
		rows.push(row);
	}
	return { step, rows };
}
function chunk(type: string, data: Uint8Array): Buffer {
	const body = Buffer.concat([Buffer.from(type, 'latin1'), data]), out = Buffer.alloc(body.length + 8);
	out.writeUInt32BE(data.length, 0); body.copy(out, 4); out.writeUInt32BE(Number(Bun.hash.crc32(body)), body.length + 4);
	return out;
}
function small(png: Buffer, note: string): Buffer {
	const { step, rows } = pixels(png), near = new Map<number, number>();
	const index = (r: number, g: number, b: number) => {
		const k = (r << 16) | (g << 8) | b;
		let best = near.get(k);
		if (best === undefined) { let low = Infinity; best = 0; PALETTE.forEach((p, i) => { const d = (p[0] - r) ** 2 + (p[1] - g) ** 2 + (p[2] - b) ** 2; if (d < low) { low = d; best = i; } }); near.set(k, best); }
		return best;
	};
	const packed = Buffer.alloc(HEIGHT * (WIDTH / 2 + 1));
	rows.forEach((row, y) => { for (let x = 0; x < WIDTH; x++) { const i = index(row[x * step]!, row[x * step + 1]!, row[x * step + 2]!); packed[y * (WIDTH / 2 + 1) + 1 + (x >> 1)]! |= x % 2 ? i : i << 4; } });
	const head = Buffer.alloc(13);
	head.writeUInt32BE(WIDTH, 0); head.writeUInt32BE(HEIGHT, 4); head.set([4, 3, 0, 0, 0], 8);
	return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10]), chunk('IHDR', head), chunk('PLTE', new Uint8Array(PALETTE.flat())), chunk('iTXt', Buffer.concat([Buffer.from('Title\0\0\0\0\0', 'latin1'), Buffer.from(note, 'utf8')])), chunk('IDAT', deflateSync(packed, { level: 9 })), chunk('IEND', new Uint8Array())]);
}

const root = path.resolve(import.meta.dir, '../static'), only = process.argv.slice(2);
mkdirSync(path.join(root, 'og/r'), { recursive: true });
const font = readFileSync(path.join(root, 'fonts/archivo.woff2')).toString('base64');
const logo = '<svg width="76" height="76" viewBox="0 0 32 32"><path d="M3 5h22l4 5v12H3z" fill="#ffd21f"/><path d="m9 13 4.5 4.5L22 9" fill="none" stroke="#16191a" stroke-width="3.6" stroke-linecap="square"/><circle cx="9" cy="27" r="2.8" fill="#ffd21f"/><circle cx="23" cy="27" r="2.8" fill="#ffd21f"/></svg>';
const browser = await chromium.launch({ executablePath: installedChromium() });
const page = await browser.newPage({ viewport: { width: WIDTH, height: HEIGHT } });
await page.setContent(`<style>
	@font-face{font-family:A;src:url(data:font/woff2;base64,${font});font-weight:400 800;font-stretch:62% 100%}
	*{margin:0;box-sizing:border-box}body{width:1200px;height:630px;background:#16191a;color:#fff;font-family:A;word-spacing:.07em;padding:48px 64px;display:flex;flex-direction:column}
	header{display:flex;align-items:center;gap:22px;font-size:46px;font-weight:800;font-stretch:80%}
	#top{margin-left:auto;font-size:38px;font-weight:600}
	.l{margin-top:34px;flex:1;background:#ffd21f;color:#16191a;border-radius:12px;display:flex;flex-direction:column;overflow:hidden}
	#box{flex:1;display:flex;align-items:center;padding:0 36px;min-height:0}
	#name{font-weight:800;font-stretch:72%;line-height:1;letter-spacing:-.01em;text-wrap:balance}
	#strip{margin:0 8px 8px;background:#fff;border-radius:7px;padding:20px 28px;font-size:36px;font-weight:600}
</style><header>${logo}Trolley Truth<span id="top"></span></header><div class="l"><div id="box"><div id="name"></div></div><div id="strip"></div></div>`);
await page.evaluate(() => document.fonts.ready);
let bytes = 0, count = 0;
for (const r of RECIPES) for (const lang of ['en', 'af'] as const) {
	if (only.length && !only.includes(r.id)) continue;
	const t = pictureText(r, lang);
	const fits = await page.evaluate((t) => {
		const at = (id: string) => document.getElementById(id)!;
		for (const k of ['top', 'name', 'strip'] as const) at(k).textContent = t[k];
		// As big as it can be: readable on a phone, where the picture is as wide as a thumb is long.
		for (let size = 170; size >= 70; size -= 4) { at('name').style.fontSize = `${size}px`; if (at('name').offsetHeight <= at('box').clientHeight - 24 && at('name').scrollWidth <= at('box').clientWidth - 72) return true; }
		return false;
	}, t);
	if (!fits) throw new Error(`${r.id} (${lang}): the name does not fit on the picture`);
	const png = small(await page.screenshot(), pictureNote(t));
	writeFileSync(path.join(root, 'og', `${recipePicture(r.id, lang)}.png`), png);
	bytes += png.length; count++;
}
await browser.close();
console.log(`${count} pictures, ${(bytes / 1e6).toFixed(2)} MB, ${Math.round(bytes / count / 1000)} KB each`);
