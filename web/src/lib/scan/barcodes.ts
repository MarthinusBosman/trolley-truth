/**
 * Which product a barcode belongs to. The file (about 120 KB on the wire) is fetched only on the scan page and then kept on the
 * phone in a place of its own, so scanning works without signal and no other page can push it out.
 */
import { Barcodes, type BarcodeFile } from '@tt/shared/shelf/barcode';

const CACHE = 'tt-barcodes-v1';
let ready: { build: string; table: Promise<Barcodes> } | null = null;

export function barcodes(build: string): Promise<Barcodes> {
	if (ready?.build !== build) {
		const table = load(build);
		ready = { build, table };
		table.catch(() => { if (ready?.table === table) ready = null; }); // a failed try can be repeated
	}
	return ready!.table;
}
const read = async (r: Response) => new Barcodes((await r.json()) as BarcodeFile);

async function load(build: string): Promise<Barcodes> {
	const url = `/data/barcodes.json?v=${encodeURIComponent(build)}`;
	const cache = await caches.open(CACHE).catch(() => null); // private window: works, only not offline
	const saved = await cache?.match(url);
	if (saved) try { return await read(saved); } catch { /* damaged: fetch it again */ }
	try {
		const r = await fetch(url);
		if (!r.ok) throw new Error(`barcodes: ${r.status}`);
		const copy = r.clone(), table = await read(r);
		if (cache) try {
			await cache.put(url, copy);
			for (const k of await cache.keys()) if (!k.url.endsWith(url)) await cache.delete(k);
		} catch { /* no room left: this visit still works */ }
		return table;
	} catch (e) {
		// Products keep their number from day to day, so an older file is good enough.
		for (const k of (await cache?.keys()) ?? []) { const old = await cache!.match(k); if (old) return read(old); }
		throw e;
	}
}
