/**
 * Holds the search index off the main thread, so typing never stutters.
 * Start: the copy saved on this phone answers at once, then the newest prices are fetched in the background and swapped in.
 * Each build of the data is saved under its own id and the older one is removed only when the new one is complete.
 */
/// <reference lib="webworker" />
import type { IndexFile, Meta, TypesFile } from '@tt/shared/types';
import { Engine } from './engine.ts';
import { enWords } from './i18n/en.ts';
import { setSource, type Words } from './i18n/now.ts';
import type { EngineState } from './model.ts';

const CACHE = 'tt-index-v1';
const LAST = '/__saved-meta';
type Loaded = { meta: Meta; engine: Engine };

/** The words the answers are made with. Every question says in which language it wants the answer. */
const words: Record<string, Words> = { en: { strings: enWords, kinds: null } };
let speak = words.en!;
setSource(() => speak);
async function learn(lang: string): Promise<void> {
	if (lang !== 'af' || words.af) return;
	const [a, k] = await Promise.all([import('./i18n/af.ts'), import('./i18n/kinds.af.ts')]);
	words.af = { strings: a.afWords, kinds: k.kinds };
}

let current: Loaded | null = null;
let waiting: (() => void)[] = [];
const post = (m: unknown) => (self as unknown as Worker).postMessage(m);
const at = (file: string, id: string) => `/data/${file}?v=${encodeURIComponent(id)}`;
/** A big index comes in several files; the first one names the others. */
async function whole(first: IndexFile, id: string, read: (url: string) => Promise<Response>): Promise<{ index: IndexFile; urls: string[] }> {
	const urls = (first.more ?? []).filter((f) => /^index-\d+\.json$/.test(f)).map((f) => at(f, id));
	const rest = await Promise.all(urls.map(async (u) => (await (await read(u)).json()) as IndexFile));
	return { index: { v: first.v, products: first.products.concat(...rest.map((r) => r.products)), moved: first.moved }, urls };
}

async function openCache(): Promise<Cache | null> {
	try {
		return await caches.open(CACHE);
	} catch {
		return null; // private window: works, only not offline
	}
}
async function get(url: string, init?: RequestInit): Promise<Response> {
	const r = await fetch(url, init);
	if (!r.ok) throw new Error(`${url}: ${r.status}`);
	return r;
}
function use(meta: Meta, index: IndexFile, types: TypesFile, from: EngineState['from']) {
	if (index.v !== 1 || !Array.isArray(index.products)) throw new Error('index: unknown version');
	current = { meta, engine: new Engine(index, types, meta) };
	for (const go of waiting) go();
	waiting = [];
	const engine = current.engine;
	const warm = (from: number) => setTimeout(() => {
		// Small steps, so a search never waits for this.
		const next = current?.engine === engine ? engine.warm(from) : null;
		if (next !== null) warm(next);
	}, 30);
	warm(0);
	post({ event: 'ready', state: { meta, from, moved: index.moved ?? [] } satisfies EngineState });
}

async function fromPhone(cache: Cache | null): Promise<void> {
	const saved = await cache?.match(LAST);
	if (!cache || !saved) return;
	const meta = (await saved.json()) as Meta;
	const onPhone = async (url: string) => {
		const r = await cache.match(url);
		if (!r) throw new Error(`${url} is not saved`);
		return r;
	};
	const [first, types] = await Promise.all(['index.json', 'types.json'].map(async (f) => (await onPhone(at(f, meta.builtAt))).json()));
	use(meta, (await whole(first as IndexFile, meta.builtAt, onPhone)).index, types as TypesFile, 'phone');
}

async function refresh(): Promise<void> {
	const cache = await openCache();
	try {
		if (!current) await fromPhone(cache);
	} catch {
		/* a damaged copy: fall through to the network */
	}
	try {
		const meta = (await (await get('/data/meta.json', { cache: 'no-cache' })).json()) as Meta;
		if (!current) post({ event: 'meta', meta });
		if (current?.meta.builtAt !== meta.builtAt) {
			const copies = new Map<string, Response>();
			const fetchAndKeep = async (u: string) => {
				const r = await get(u);
				copies.set(u, r.clone());
				return r;
			};
			const [first, types] = await Promise.all(['index.json', 'types.json'].map(async (f) => (await fetchAndKeep(at(f, meta.builtAt))).json()));
			use(meta, (await whole(first as IndexFile, meta.builtAt, fetchAndKeep)).index, types as TypesFile, 'network');
			if (cache) {
				try {
					await Promise.all([...copies].map(([u, r]) => cache.put(u, r)));
					await cache.put(LAST, new Response(JSON.stringify(meta)));
					for (const k of await cache.keys()) {
						const u = new URL(k.url);
						if (u.pathname !== LAST && !copies.has(`${u.pathname}${u.search}`)) await cache.delete(k);
					}
				} catch {
					/* no room left: this visit still works */
				}
			}
		}
		post({ event: 'checked', ok: true });
	} catch (e) {
		post({ event: 'checked', ok: false, have: !!current, why: String(e) });
	}
}

self.onmessage = async (e: MessageEvent<{ id: number; fn: string; args: unknown[]; lang?: string }>) => {
	const { id, fn, args, lang = 'en' } = e.data;
	if (fn === 'refresh') return void refresh();
	if (!current) await new Promise<void>((go) => waiting.push(go));
	try {
		await learn(lang).catch(() => {}); // not on this phone and no signal: English
		speak = words[lang] ?? words.en!;
		const engine = current!.engine as unknown as Record<string, (...a: unknown[]) => unknown>;
		post({ id, ok: true, value: engine[fn]!(...args) });
	} catch (err) {
		post({ id, ok: false, value: String(err) });
	}
};
