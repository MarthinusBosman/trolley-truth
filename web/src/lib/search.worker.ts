/**
 * Holds the search index off the main thread, so typing never stutters.
 * Start: the copy saved on this phone answers at once, then the newest prices are fetched in the background and swapped in.
 * First visit, nothing saved: start.json and the files a question asks for (kinds, a brand, words) answer it (see `Needs` in engine.ts), and the whole index follows.
 * Each build of the data is saved under its own id and the older one is removed only when the new one is complete.
 */
/// <reference lib="webworker" />
import type { BrandFile, IndexFile, KindFile, Meta, StartFile, TypesFile, WordFile } from '@tt/shared/types';
import { Engine, Needs } from './engine.ts';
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
/** Questions that wait for prices, or for all of them. */
let waiting: (() => void)[] = [];
/** Questions that are fetching their files right now. */
let asking = 0;
/** The build the page was made with, a good guess for the newest one. */
let guess = '';
let busy = false;
/** What happened before the app was listening: theme.js starts this worker earlier than the app itself. */
let missed: unknown[] | null = [];
const post = (m: unknown) => (missed ? void missed.push(m) : (self as unknown as Worker).postMessage(m));
const at = (file: string, id: string) => `/data/${file}?v=${encodeURIComponent(id)}`;
const pause = (ms = 0) => new Promise<void>((go) => setTimeout(go, ms));
const goOn = () => { const all = waiting; waiting = []; for (const go of all) go(); };
/** The files belong to another build than we were told: a new version went online in between. */
class Newer extends Error {}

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
type Read = (url: string) => Promise<Response>;
const json = async <T>(r: Promise<Response>) => (await (await r).json()) as T;

/** Reads the whole index, puts it in an engine and makes that the current one. A first visit goes on with the engine it has. */
async function whole(meta: Meta, read: Read, from: EngineState['from'], small?: Small): Promise<void> {
	const id = meta.builtAt;
	// Copies saved by an earlier version of the app have no start.json: then the words are counted here.
	const [index, types, start] = await Promise.all([json<IndexFile>(read(at('index.json', id))), small?.types ?? json<TypesFile>(read(at('types.json', id))), small?.start ?? json<StartFile>(read(at('start.json', id))).catch(() => null)]);
	if (index.v !== 1 || !Array.isArray(index.products)) throw new Error('index: unknown version');
	if (index.built && index.built !== id) throw new Newer(id);
	// A big index comes in several files; the first one names the others.
	const rest = await Promise.all((index.more ?? []).filter((f) => /^index-\d+\.json$/.test(f)).map((f) => json<IndexFile>(read(at(f, id)))));
	const rows = index.products.concat(...rest.map((r) => r.products)), same = current?.meta.builtAt === id ? current.engine : null;
	const engine = same ?? (start?.built === id ? new Engine(null, types, meta, start) : new Engine({ v: 1, products: rows }, types, meta));
	if (!engine.whole) for (const _ of engine.fill(rows)) await pause(); // small steps, so a search in between is answered
	current = { meta, engine };
	goOn();
	const warm = (n: number) => setTimeout(() => {
		// Small steps, so a search never waits for this.
		const next = current?.engine === engine ? engine.warm(n) : null;
		if (next !== null) warm(next);
	}, 30);
	warm(0);
	post({ event: 'ready', state: { meta, from, moved: index.moved ?? [] } satisfies EngineState });
}

async function fromPhone(cache: Cache | null): Promise<void> {
	const saved = await cache?.match(LAST);
	if (!cache || !saved) return;
	await whole((await saved.json()) as Meta, async (url) => {
		const r = await cache.match(url);
		if (!r) throw new Error(`${url} is not saved`);
		return r;
	}, 'phone');
}

type Small = { types: TypesFile; start: StartFile };
/** The two files that make it possible to read any text. */
async function small(id: string, read: Read): Promise<Small> {
	const [types, start] = await Promise.all([json<TypesFile>(read(at('types.json', id))), json<StartFile>(read(at('start.json', id)))]);
	if (start.v !== 1 || start.built !== id) throw new Newer(id);
	return { types, start };
}
const coming = new Map<string, Promise<void>>();
function part(name: string, to: Loaded): Promise<void> {
	const url = at(`${name}.json`, to.meta.builtAt);
	let p = coming.get(url);
	if (!p) {
		p = json<KindFile | BrandFile | WordFile>(get(url, { priority: 'high' })).then((f) => {
			if (f.v !== 1 || f.built !== to.meta.builtAt) throw new Newer(name);
			to.engine.take(name, f);
		}).finally(() => coming.delete(url));
		coming.set(url, p);
	}
	return p;
}

async function refresh(): Promise<void> {
	if (busy) return;
	busy = true;
	const cache = await openCache();
	try {
		if (!current) await fromPhone(cache);
	} catch {
		/* a damaged copy: fall through to the network */
	}
	try {
		for (let tries = 1; ; tries++) {
			try { await newest(cache, tries); break; } catch (e) { if (!(e instanceof Newer) || tries > 2) throw e; }
		}
		post({ event: 'checked', ok: true });
	} catch (e) {
		// With a part of the prices the screen keeps its answer; only a question that is still open has failed.
		post({ event: 'checked', ok: false, have: !!current && !waiting.length, why: String(e) });
	} finally {
		busy = false;
	}
}
async function newest(cache: Cache | null, tries: number): Promise<void> {
	const copies = new Map<string, Response>(), sooner = new Map<string, Response>();
	const keepIn = (map: Map<string, Response>): Read => async (u) => {
		// The second time past the browser's own copy: that may be the one that does not fit.
		const r = await get(u, { priority: u.includes('/index') ? 'low' : 'high', ...(tries > 1 ? { cache: 'reload' } : {}) });
		map.set(u, r.clone());
		return r;
	};
	const keep = keepIn(copies);
	// Nothing on this phone: don't wait for meta.json to say which build is the newest.
	const early = !current && guess && tries === 1 ? small(guess, keepIn(sooner)).catch(() => null) : null;
	const meta = await json<Meta>(get('/data/meta.json', { cache: 'no-cache' }));
	if (current?.engine.whole && current.meta.builtAt === meta.builtAt) return;
	let two: Small | undefined;
	if (!current?.engine.whole) {
		if (current?.meta.builtAt !== meta.builtAt) {
			current = null;
			post({ event: 'meta', meta });
		}
		two = (guess === meta.builtAt && (await early)) || undefined;
		if (two) for (const [u, r] of sooner) copies.set(u, r);
		// Without these two (an older set of files) the whole index does it alone.
		two ??= (await small(meta.builtAt, keep).catch((e) => { if (e instanceof Newer) throw e; })) ?? undefined;
		if (two && !current) {
			current = { meta, engine: new Engine(null, two.types, meta, two.start) };
			goOn();
			post({ event: 'ready', state: { meta, from: 'network', moved: [], part: true } satisfies EngineState });
			// The question that is on the screen goes first; the rest of the prices take the line after it.
			await pause(50);
			for (let i = 0; asking && !waiting.length && i < 100; i++) await pause(50);
		}
	}
	await whole(meta, keep, 'network', two);
	if (!cache) return;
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

const wait = () => new Promise<void>((go) => { waiting.push(go); if (current && !busy) void refresh(); });
/** Asks the engine, and gets it what it needs until it can answer. */
async function answer(fn: string, args: unknown[], lang: string, waits = () => {}): Promise<unknown> {
	for (;;) {
		const have = current;
		if (!have) { waits(); await wait(); continue; }
		try {
			speak = words[lang] ?? words.en!;
			return (have.engine as unknown as Record<string, (...a: unknown[]) => unknown>)[fn]!(...args);
		} catch (e) {
			if (!(e instanceof Needs)) throw e;
			waits();
			if (!e.files) { await wait(); continue; }
			asking++;
			// Not there, or of another build: the whole index has it.
			const ok = await Promise.all(e.files.map((f) => part(f, have))).then(() => true, () => false).finally(() => asking--);
			if (!ok && current === have && !have.engine.whole) await wait();
		}
	}
}

self.onmessage = async (e: MessageEvent<{ id: number; fn: string; args: unknown[]; lang?: string; built?: string; q?: string }>) => {
	const { id, fn, args, lang = 'en' } = e.data;
	if (fn === 'early') {
		guess = e.data.built ?? '';
		void refresh();
		// The search in the address: get its files now. The app asks again, with the shopper's own stores and cards.
		if (e.data.q) answer('search', [e.data.q, {}, { stores: [], cards: [] }, 1], 'en').catch(() => {});
		return;
	}
	if (missed) { const all = missed; missed = null; all.forEach(post); }
	if (fn === 'refresh') { guess = e.data.built ?? guess; return void refresh(); }
	try {
		await learn(lang).catch(() => {}); // not on this phone and no signal: English
		post({ id, ok: true, value: await answer(fn, args, lang, () => post({ event: 'waits', id })) });
	} catch (err) {
		post({ id, ok: false, value: String(err) });
	}
};
