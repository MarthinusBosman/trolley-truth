/** The bridge between the screens and the data: the search worker, plus small files fetched when a page needs them. */
import { browser } from '$app/env';
import { PRODUCT_SHARDS, type BasketFile, type CardId, type ListItem, type Meta, type MoverRow, type ProductDetail, type ShrinkRow, type SpecialRow, type StoreMeta, type UsualFile } from '@tt/shared/types';
import type { MealsFile } from '@tt/shared/meals/types';
import { daysBetween } from '@tt/shared/format';
import { trouble } from '@tt/shared/fresh';
import type { Answer, EngineState, Filters, ListLine, Row, ShopAnswer, Shopper, Standing, StapleTag, Suggestion, SwapRow, WantRead } from './model.ts';
import { FRONT } from './front.ts';
import { shortDay } from './i18n/format.ts';
import { lang, tr } from './i18n/index.svelte.ts';
import { mine } from './store.svelte.ts';

class Data {
	meta = $state.raw<Meta | null>(null);
	/** 'loading' = nothing to show yet; 'ready' = prices on screen; 'failed' = no prices and no connection to get them. */
	status = $state<'loading' | 'ready' | 'failed'>('loading');
	from = $state<EngineState['from']>('network');
	/** Looking for newer prices right now. */
	checking = $state(true);
	/** The last look for newer prices did not work. */
	checkFailed = $state(false);
	online = $state(true);
	/** Known from the page itself before any price file has arrived. */
	stores = $derived<StoreMeta[]>(this.meta?.stores ?? FRONT?.stores ?? []);
	/** Changes when new prices are swapped in, so screens ask again. */
	build = $derived(this.meta?.builtAt ?? '');
	today = $state(browser ? localDay() : (FRONT?.day ?? '2000-01-01')); // made in advance: dates without a year, as they will be on the phone
	/** The day the files were made for. */
	day = $derived(this.meta?.day ?? FRONT?.day ?? this.today);
	/** How many days old the prices on screen are. */
	age = $derived(this.meta ? Math.max(0, daysBetween(this.meta.day, this.today)) : 0);
	/** The last day a store was read. The files can be made after midnight, from prices of the day before. */
	seen = $derived(this.stores.map((s) => s.lastDay ?? '').sort().at(-1) || this.meta?.day || '');
	/** Set to a day when the page shows a file saved before the rest of the prices. */
	oldFile = $state<string | null>(null);
	demo = $derived(this.stores.some((s) => s.note.startsWith('DEMO')));
	/** The first day of the price history; empty when not known yet. */
	since = $derived(this.meta?.historyFrom ?? FRONT?.historyFrom ?? '');
	young = $derived(this.since ? daysBetween(this.since, this.day) < 21 : false);
}
function localDay() {
	return new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Johannesburg', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}
export const data = new Data();

export const cardName = (id: CardId): string => {
	for (const s of data.stores) for (const c of s.cards) if (c.id === id) return tr().stores.card(c.name);
	return tr().stores.aCard;
};
/** What to say next to a store when its prices are late or its list came in short; empty when all is well. `short`: also when only some products are missing. */
export function storeNote(s: StoreMeta, short = true): string {
	const t = trouble(s, data.day), say = tr().fresh, at = (d: string) => shortDay(d, data.today);
	if (t === 'never') return say.never;
	if (t === 'old') return say.old(at(s.lastDay!));
	if (t === 'nothing') return say.nothing(at(s.missed!.day), at(s.lastDay!));
	return t === 'part' && short ? say.part(at(s.missed!.day)) : '';
}
/** Stores without prices of the last days. */
export const late = (s: StoreMeta): boolean => { const t = trouble(s, data.day); return t === 'old' || t === 'never'; };
export const storeName = (id: string): string => data.stores.find((s) => s.id === id)?.name ?? id;
/** The stores and cards every comparison uses. */
export const shopper = (): Shopper => ({ stores: [...mine.prefs.stores], cards: [...mine.prefs.cards] });

let worker: Worker | null = null;
/** Only a part of the prices is here (first visit). */
let part = true;
let nextId = 1;
const open = new Map<number, { ok: (v: unknown) => void; no: (e: Error) => void; waits?: () => void }>();

export function start() {
	if (!browser || worker) return;
	data.online = navigator.onLine;
	const early = window as { ttWorker?: Worker | null };
	// static/theme.js has started it already, except while developing.
	worker = early.ttWorker ?? new Worker(new URL('./search.worker.ts', import.meta.url), { type: 'module' });
	worker.onmessage = (e) => {
		const m = e.data;
		if (m.event === 'meta') {
			// First visit: pages with a small file of their own need not wait for the big search index.
			data.meta = m.meta;
		} else if (m.event === 'ready') {
			mine.follow(m.state.moved ?? []); // before the screens ask for prices again
			data.meta = m.state.meta;
			data.from = m.state.from;
			part = !!m.state.part;
			data.status = 'ready';
		} else if (m.event === 'checked') {
			data.checking = false;
			data.checkFailed = !m.ok;
			if (!m.ok && !m.have) data.status = 'failed';
		} else if (m.event === 'waits') {
			open.get(m.id)?.waits?.();
		} else {
			const p = open.get(m.id);
			open.delete(m.id);
			if (m.ok) p?.ok(m.value);
			else p?.no(new Error(m.value));
		}
	};
	worker.onerror = () => {
		if (!data.meta) data.status = 'failed';
		data.checking = false;
	};
	refresh();
	addEventListener('online', () => {
		data.online = true;
		refresh();
	});
	addEventListener('offline', () => (data.online = false));
	let looked = Date.now();
	document.addEventListener('visibilitychange', () => {
		// Back on the app after half an hour: look for newer prices.
		if (document.visibilityState !== 'visible') return;
		data.today = localDay();
		if (Date.now() - looked > 30 * 60_000) {
			looked = Date.now();
			refresh();
		}
	});
}
export function refresh() {
	data.checking = true;
	if (data.status === 'failed') data.status = 'loading';
	worker?.postMessage({ fn: 'refresh', built: FRONT?.builtAt });
}
function ask<T>(fn: string, ...args: unknown[]): Promise<T> {
	return askThen<T>(undefined, fn, ...args);
}
/** `waits` is called when the answer has to wait for prices that are still coming. */
function askThen<T>(waits: (() => void) | undefined, fn: string, ...args: unknown[]): Promise<T> {
	start();
	const id = nextId++;
	return new Promise<T>((ok, no) => {
		open.set(id, { ok: ok as (v: unknown) => void, no, waits });
		// The language is read here, so a screen that asks again when something changes also asks again after a switch.
		worker!.postMessage({ id, fn, args: $state.snapshot(args), lang: lang() });
	});
}
export const search = (q: string, filters: Filters, who: Shopper, limit = 40, waits?: () => void) => askThen<Answer>(waits, 'search', q, filters, who, limit);
export const suggest = (q: string, who: Shopper, limit = 7) => ask<Suggestion[]>('suggest', q, who, limit);
/**
 * The kinds of these products, from their own small files. On a first visit the worker can then answer without waiting for all prices; later it
 * needs no help, and the phone may have no signal. Nothing when we can't tell or there are too many: then the worker waits for everything.
 */
async function kindsOf(ids: number[]): Promise<string[]> {
	const all = [...new Set(ids)];
	if (!part || !data.build || !all.length || all.length > 8) return [];
	const kinds = await Promise.all(all.map(product)).then((d) => d.map((p) => p?.type), () => []);
	return kinds.every((k) => !!k) ? (kinds as string[]) : [];
}
/** Like `ask`, for questions about products by number. The answer's language is read before the wait, or screens would not follow it. */
function askAbout<T>(ids: number[], fn: string, ...args: unknown[]): Promise<T> {
	void lang();
	return part && ids.length ? kindsOf(ids).then((kinds) => ask<T>(fn, ...args, kinds)) : ask<T>(fn, ...args);
}
const exact = (items: ListItem[]) => items.flatMap((i) => i.productId ?? []);
export const rowsById = (ids: number[], who: Shopper) => askAbout<Row[]>(ids, 'rowsById', ids, who);
export const listLines = (items: ListItem[], who: Shopper) => askAbout<ListLine[]>(exact(items), 'listLines', items, who);
export const plan = (items: ListItem[], who: Shopper, tripCost: number) => askAbout<ShopAnswer>(exact(items), 'plan', items, who, tripCost);
export const staples = (who: Shopper) => ask<StapleTag[]>('staples', who);
export const standing = (id: number, who: Shopper) => askAbout<Standing | null>([id], 'standing', id, who);
export const swaps = (id: number, who: Shopper) => askAbout<SwapRow[]>([id], 'swaps', id, who);
export const readWant = (text: string) => ask<WantRead | null>('readWant', text);

// ---------------------------------------------------------------- files per page
const files = new Map<string, Promise<{ value: unknown; /** The day of an older copy. */ old: string | null }>>();
async function file<T>(name: string): Promise<T> {
	const url = `/data/${name}?v=${encodeURIComponent(data.build)}`;
	let p = files.get(url);
	if (!p) {
		p = fetch(url).then(async (r) => {
			if (!r.ok) throw new Error(`${name}: ${r.status}`);
			// Offline, the service worker may only have the file of an earlier day. Then the page must say so.
			const of = r.headers.get('x-tt-build');
			return { value: await r.json(), old: of && of !== data.build ? of.slice(0, 10) : null };
		});
		files.set(url, p);
		p.catch(() => files.delete(url)); // a failed try can be repeated
	}
	const f = await p;
	data.oldFile = f.old; // each time, also when it comes from memory: it is about the page on the screen
	return f.value as T;
}
export const specials = () => file<SpecialRow[]>('specials.json');
export const movers = () => file<MoverRow[]>('movers.json');
export const shrink = () => file<ShrinkRow[]>('shrink.json');
export const basket = () => file<BasketFile>('basket.json');
/** What each kind normally costs; null while prices have not been watched for 21 days. */
export const usualPrices = (): Promise<UsualFile | null> => (data.meta?.usual ? file<UsualFile>('usual.json') : Promise.resolve(null));
export const meals = () => file<MealsFile>('meals.json');
export async function product(id: number): Promise<ProductDetail | null> {
	const shard = await file<Record<string, ProductDetail>>(`p/${id % PRODUCT_SHARDS}.json`);
	return shard[id] ?? null;
}
/** Which aisle each kind of product is in. */
export const typeAisles = () => ask<Record<string, string>>('aisles');
