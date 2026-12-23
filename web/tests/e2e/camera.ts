/** Made-up camera pictures: a barcode drawn at any angle and in any light, as a video for the browser's fake camera or as a photo. */
import { closeSync, mkdirSync, openSync, writeSync } from 'node:fs';
import path from 'node:path';
import { crc32, deflateSync } from 'node:zlib';
import { chromium, type Browser } from '@playwright/test';
import { draw, type Look } from '../../../shared/shelf/draw.ts';
import { installedChromium } from '../../scripts/browser.ts';

/** `code` null = a wall without a barcode. */
export function video(file: string, code: string | null, look: Look = {}): string {
	mkdirSync(path.dirname(file), { recursive: true });
	const W = 640, H = 480, f = openSync(file, 'w'), grey = Buffer.alloc((W * H) / 2, 128);
	writeSync(f, `YUV4MPEG2 W${W} H${H} F10:1 Ip A1:1 C420jpeg\n`);
	// A hand is never quite still.
	for (let i = 0; i < 4; i++) {
		const y = code ? Buffer.from(draw(code, { ...look, width: W, height: H, seed: i + 1, angle: (look.angle ?? 0) + (i % 2) * 0.7, at: [0.5 + (i % 3) * 0.006, 0.5] }).data as Uint8Array) : Buffer.alloc(W * H, 150 + i);
		writeSync(f, 'FRAME\n');
		writeSync(f, y);
		writeSync(f, grey);
	}
	closeSync(f);
	return file;
}
export function photo(code: string, look: Look = {}): Buffer {
	const g = draw(code, { width: 900, height: 1200, bar: 4, ...look }), rows = Buffer.alloc((g.width + 1) * g.height);
	for (let y = 0; y < g.height; y++) Buffer.from(g.data.subarray(y * g.width, (y + 1) * g.width)).copy(rows, y * (g.width + 1) + 1);
	const part = (type: string, data: Buffer) => { const head = Buffer.alloc(4), tail = Buffer.alloc(4), body = Buffer.concat([Buffer.from(type), data]); head.writeUInt32BE(data.length); tail.writeUInt32BE(crc32(body)); return Buffer.concat([head, body, tail]); };
	const size = Buffer.alloc(13);
	size.writeUInt32BE(g.width, 0); size.writeUInt32BE(g.height, 4); size[8] = 8;
	return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), part('IHDR', size), part('IDAT', deflateSync(rows)), part('IEND', Buffer.alloc(0))]);
}
/** A browser whose camera plays this video. `yes`: the person allows the camera; otherwise they say no and the browser itself refuses it. */
export const withCamera = (file: string, yes = true): Promise<Browser> =>
	chromium.launch({ executablePath: installedChromium(), args: [yes ? '--use-fake-ui-for-media-stream' : '--use-fake-ui-for-media-stream=deny', '--use-fake-device-for-media-stream', `--use-file-for-fake-video-capture=${file}`] });
