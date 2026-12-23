/**
 * Reads a barcode from the camera or a photo. Uses the phone's own reader where the browser has one (Chrome on Android, Safari on some
 * Macs) and otherwise ours, which starts only when it is needed. Everything happens on the phone.
 */
import { readBarcode } from '@tt/shared/shelf/barcode';

interface Native { detect(src: CanvasImageSource): Promise<{ rawValue: string }[]> }
interface NativeKind { new (o: { formats: string[] }): Native; getSupportedFormats(): Promise<string[]> }
const FORMATS = ['ean_13', 'ean_8', 'upc_a'];
/** After this long without a result our own reader helps, in case the phone's one is there but does nothing. */
const HELP_AFTER = 4000;
/** The longest side our reader looks at: enough for thin bars, quick on a slow phone. */
const SIDE = 800;

export interface Reading { code: string; /** Read more than once in this one picture. */ sure: boolean }

async function native(): Promise<Native | null> {
	const Kind = (globalThis as unknown as { BarcodeDetector?: NativeKind }).BarcodeDetector;
	if (!Kind) return null;
	try {
		const formats = (await Kind.getSupportedFormats()).filter((f) => FORMATS.includes(f));
		return formats.includes('ean_13') ? new Kind({ formats }) : null;
	} catch {
		return null;
	}
}

export class Reader {
	#native: Native | null = null;
	#fails = 0;
	#started = performance.now();
	#worker: Worker | null = null;
	#canvas = document.createElement('canvas');
	#open = new Map<number, (f: Reading | null) => void>();
	#id = 0;
	#turn = 0;

	static async make(): Promise<Reader> {
		const r = new Reader();
		r.#native = await native();
		return r;
	}
	get own(): boolean { return !this.#native; }

	/** One picture of a running video. */
	async frame(video: HTMLVideoElement): Promise<Reading | null> {
		const w = video.videoWidth, h = video.videoHeight;
		if (!w || !h) return null;
		if (this.#native) {
			const got = await this.#ask(video);
			if (got || performance.now() - this.#started < HELP_AFTER) return got;
		}
		// By turns the whole picture, and the middle of it in full detail for small codes.
		const part = this.#turn++ % 2 ? 0.55 : 1;
		return this.#look(video, w, h, part, 90);
	}
	/** A photo: only one chance, so take the time and look at several sizes. */
	async photo(file: Blob): Promise<Reading | null> {
		const img = await createImageBitmap(file, { imageOrientation: 'from-image' });
		try {
			if (this.#native) { const got = await this.#ask(img); if (got) return got; }
			const agree = new Agree();
			for (const [part, side] of [[1, 1000], [0.6, 1000], [1, 1800], [0.35, 1000], [1, 500]] as const) {
				const code = agree.add(await this.#look(img, img.width, img.height, part, 1500, side), 0);
				if (code) return { code, sure: true };
			}
			return null;
		} finally {
			img.close();
		}
	}
	async #ask(src: CanvasImageSource): Promise<Reading | null> {
		try {
			const got = await this.#native!.detect(src);
			this.#fails = 0;
			for (const g of got) { const r = readBarcode(g.rawValue); if (r.ok || r.why === 'shop') return { code: g.rawValue, sure: false }; }
		} catch {
			if (++this.#fails > 3) this.#native = null;
		}
		return null;
	}
	#look(src: CanvasImageSource, w: number, h: number, part: number, budget: number, side = SIDE): Promise<Reading | null> {
		const sw = w * part, sh = h * part, k = Math.min(1, side / Math.max(sw, sh)), cw = Math.round(sw * k), ch = Math.round(sh * k);
		const c = this.#canvas;
		if (c.width !== cw || c.height !== ch) { c.width = cw; c.height = ch; }
		const g = c.getContext('2d', { willReadFrequently: true })!;
		g.drawImage(src, (w - sw) / 2, (h - sh) / 2, sw, sh, 0, 0, cw, ch);
		const { data } = g.getImageData(0, 0, cw, ch), id = ++this.#id;
		if (!this.#worker) {
			this.#worker = new Worker(new URL('./decode.worker.ts', import.meta.url), { type: 'module' });
			this.#worker.onmessage = (e: MessageEvent<{ id: number; found: { code: string; lines: number } | null }>) => {
				const f = e.data.found;
				this.#open.get(e.data.id)?.(f && { code: f.code, sure: f.lines >= 3 });
				this.#open.delete(e.data.id);
			};
			this.#worker.onerror = () => this.#drop();
		}
		return new Promise((ok) => {
			this.#open.set(id, ok);
			this.#worker!.postMessage({ id, data: data.buffer, width: cw, height: ch, budget }, [data.buffer]);
		});
	}
	#drop() {
		for (const ok of this.#open.values()) ok(null);
		this.#open.clear();
	}
	close() {
		this.#worker?.terminate();
		this.#worker = null;
		this.#drop();
		this.#canvas.width = this.#canvas.height = 0; // lets go of the last picture
	}
}

/** Believes a code when one picture shows it clearly, or two pictures say the same. */
export class Agree {
	#last = '';
	#at = 0;
	add(r: Reading | null, now = performance.now()): string | null {
		if (!r) return null;
		const again = r.code === this.#last && now - this.#at < 2500;
		this.#last = r.code;
		this.#at = now;
		return r.sure || again ? r.code : null;
	}
}
