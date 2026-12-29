/** Everything the shopper owns: kept in localStorage on this device, never sent anywhere. */
import { browser } from '$app/env';
import type { CardId, ListItem, Prefs, StoreId } from '@tt/shared/types';

export interface Alert {
	id: number;
	name: string;
	below: number;
	since: string;
}
/** How often something was bought, to suggest the next list. */
export interface Regular {
	item: SavedItem;
	label: string;
	times: number;
	last: string;
}
export interface SavedItem extends ListItem {
	/** What to show before the prices are loaded, or when a product has gone. */
	label: string;
}
/** The list as it was before the last step that took a lot off it at once, so that step can be taken back the whole day. */
export interface Before {
	what: 'shop' | 'replace' | 'clear';
	day: string;
	/** How many things left the list. */
	gone: number;
	items: SavedItem[];
	/** What the step itself put on the list. */
	came: string[];
	/** Only after a shop: what you usually buy, and the store. */
	regulars: Regular[] | null;
	at: string | null;
}
export type FullPrefs = Prefs & { welcomed: boolean };

const DEFAULTS: FullPrefs = { stores: [], cards: [], tripCost: 3000, theme: 'auto', welcomed: false };

function read(key: string): unknown {
	if (!browser) return null;
	try {
		return JSON.parse(localStorage.getItem(key) ?? 'null');
	} catch {
		return null;
	}
}
/** What could not be saved. Per key: a small thing that still fits says nothing about the list. */
let unsaved = $state.raw<readonly string[]>([]);
/** True when the browser refused to save (private window or full storage). */
export const storageFailed = () => unsaved.length > 0;
function write(key: string, value: unknown) {
	try {
		localStorage.setItem(key, JSON.stringify(value));
		if (unsaved.includes(key)) unsaved = unsaved.filter((k) => k !== key);
	} catch {
		if (!unsaved.includes(key)) unsaved = [...unsaved, key];
	}
}

// ---------------------------------------------------------------- checks on data from storage, files and links
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown, max = 200): string | null => (typeof v === 'string' && v.length > 0 ? v.slice(0, max) : null);
const int = (v: unknown, lo: number, hi: number): number | null => (typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi ? Math.round(v) : null);
const strings = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && x.length < 60).slice(0, 50) : []);

export function cleanPrefs(v: unknown): FullPrefs {
	if (!isObj(v)) return { ...DEFAULTS };
	return {
		stores: strings(v.stores),
		cards: strings(v.cards),
		tripCost: int(v.tripCost, 0, 100_000) ?? DEFAULTS.tripCost,
		theme: v.theme === 'light' || v.theme === 'dark' ? v.theme : 'auto',
		welcomed: v.welcomed === true
	};
}
export function cleanItem(v: unknown): SavedItem | null {
	if (!isObj(v)) return null;
	const count = int(v.count, 1, 99) ?? 1;
	const label = str(v.label);
	const productId = int(v.productId, 0, 1e12);
	const done = v.done === true;
	if (productId !== null) return { key: `p${productId}`, productId, count, done, label: label ?? 'Product' };
	const w = v.want;
	if (!isObj(w)) return null;
	// No type = a plain note we have no prices for ("birthday candles for mom").
	const text = str(w.text, 80), type = str(w.type, 60) ?? '';
	if (!text) return null;
	const attrs: Record<string, string> = {};
	if (isObj(w.attrs)) for (const [k, x] of Object.entries(w.attrs).slice(0, 10)) if (typeof x === 'string' && x.length < 60) attrs[k.slice(0, 40)] = x;
	const want: NonNullable<ListItem['want']> = { text, type, attrs };
	const variant = str(w.variant, 60), brand = str(w.brand, 60), qty = int(w.qty, 1, 1_000_000);
	if (variant) want.variant = variant;
	const words = Array.isArray(w.words) ? w.words.filter((x): x is string => typeof x === 'string' && x.length > 0 && x.length < 40).slice(0, 8) : [];
	if (words.length) want.words = words;
	if (brand) want.brand = brand;
	if (qty && (w.unit === 'ml' || w.unit === 'g' || w.unit === 'each')) {
		want.qty = qty;
		want.unit = w.unit;
	}
	return { key: wantKey(want), want, count, done, label: label ?? text };
}
export const wantKey = (w: NonNullable<ListItem['want']>) =>
	`w:${w.type || w.text.toLowerCase()}|${Object.entries(w.attrs).sort().map(([k, v]) => `${k}=${v}`).join(',')}|${w.variant ?? ''}${w.words?.length ? `~${w.words.join(' ')}` : ''}|${w.brand ?? ''}|${w.qty ?? ''}`;
/** Far more than anyone buys; it only stops a broken file or a link made to do harm. */
const MOST = 2000;
const list = <T>(v: unknown, clean: (x: unknown) => T | null): T[] => (Array.isArray(v) ? v.slice(0, MOST).map(clean).filter((x): x is T => x !== null) : []);
const cleanAlert = (v: unknown): Alert | null => {
	if (!isObj(v)) return null;
	const id = int(v.id, 0, 1e12), below = int(v.below, 1, 10_000_000), name = str(v.name);
	return id === null || below === null || !name ? null : { id, below, name, since: str(v.since, 10) ?? '' };
};
const cleanRegular = (v: unknown): Regular | null => {
	if (!isObj(v)) return null;
	const item = cleanItem(v.item), times = int(v.times, 1, 10_000);
	return item && times ? { item, times, label: str(v.label) ?? item.label, last: str(v.last, 10) ?? '' } : null;
};
/** One alert per product and one line per regular: a page can't show the same one twice. */
const alertsOf = (v: unknown): Alert[] => [...new Map(list(v, cleanAlert).map((a) => [a.id, a])).values()];
const regularsOf = (v: unknown): Regular[] => [...new Map(list(v, cleanRegular).map((r) => [r.item.key, r])).values()];
const cleanBefore = (v: unknown): Before | null => {
	if (!isObj(v) || (v.what !== 'shop' && v.what !== 'replace' && v.what !== 'clear')) return null;
	const items = unique(list(v.items, cleanItem));
	return items.length ? { what: v.what, day: str(v.day, 10) ?? '', gone: int(v.gone, 1, MOST) ?? items.length, items, came: Array.isArray(v.came) ? v.came.filter((x): x is string => typeof x === 'string').slice(0, MOST) : [], regulars: v.regulars ? regularsOf(v.regulars) : null, at: str(v.at, 60) } : null;
};
const unique = (items: SavedItem[]) => [...new Map(items.map((i) => [i.key, i])).values()];

// ---------------------------------------------------------------- products that became part of another one
/** State, because on a first visit the pairs come after the page: a screen that asked for an old number has to ask again. */
let moved = $state.raw<ReadonlyMap<number, number>>(new Map());
/** The number a product has now. The number in an old link or list may be of before two products turned out to be the same. */
export const nowId = (id: number): number => moved.get(id) ?? id;
const follow = (i: SavedItem): SavedItem => (i.productId === undefined || nowId(i.productId) === i.productId ? i : { ...i, productId: nowId(i.productId), key: `p${nowId(i.productId)}` });
/** Two that became one are one line, for as many as both together. */
function together(items: SavedItem[]): SavedItem[] {
	const by = new Map<string, SavedItem>();
	for (const i of items.map(follow)) { const x = by.get(i.key); by.set(i.key, x ? { ...x, count: Math.min(99, x.count + i.count), done: x.done && i.done } : i); }
	return [...by.values()];
}

// ---------------------------------------------------------------- live state
class Mine {
	prefs = $state<FullPrefs>(cleanPrefs(read('tt.prefs')));
	items = $state<SavedItem[]>(unique(list(read('tt.list'), cleanItem)));
	alerts = $state<Alert[]>(alertsOf(read('tt.alerts')));
	regulars = $state<Regular[]>(regularsOf(read('tt.regulars')));
	/** The store you are shopping in. Kept like the ticks are, so the running total is still that store's when the phone closed the app. */
	at = $state<string | null>(str(read('tt.at'), 60));
	before = $state.raw<Before | null>(cleanBefore(read('tt.before')));

	constructor() {
		if (!browser) return;
		// Another tab changed something: follow it.
		window.addEventListener('storage', (e) => this.#reread(e.key));
		// Back to a page the browser had put to sleep: it heard nothing of what was saved on the pages after it, and would write its old list over that.
		window.addEventListener('pageshow', (e) => { if (e.persisted) this.#reread(null); });
	}
	/** Null = everything. What could not be saved is only here, so that stays. */
	#reread(key: string | null) {
		const now = (k: string) => (key === null || key === k) && !unsaved.includes(k);
		if (now('tt.prefs')) { this.prefs = cleanPrefs(read('tt.prefs')); this.#paint(); }
		if (now('tt.list')) this.items = unique(list(read('tt.list'), cleanItem));
		if (now('tt.alerts')) this.alerts = alertsOf(read('tt.alerts'));
		if (now('tt.regulars')) this.regulars = regularsOf(read('tt.regulars'));
		if (now('tt.at')) this.at = str(read('tt.at'), 60);
		if (now('tt.before')) this.before = cleanBefore(read('tt.before'));
	}

	/** New prices came in, with the products that got another number: nothing a shopper saved may fall off. */
	follow(pairs: readonly [number, number][]) {
		moved = new Map(pairs);
		const old = (i: { productId?: number }) => i.productId !== undefined && moved.has(i.productId);
		if (this.items.some(old)) { this.items = together(this.items); this.#saveList(); }
		if (this.alerts.some((a) => moved.has(a.id))) { this.alerts = [...new Map(this.alerts.map((a) => [nowId(a.id), { ...a, id: nowId(a.id) }])).values()]; write('tt.alerts', this.alerts); }
		if (this.regulars.some((r) => old(r.item))) {
			const by = new Map<string, Regular>();
			for (const r of this.regulars) { const item = follow(r.item), x = by.get(item.key); by.set(item.key, x ? { ...x, times: x.times + r.times, last: x.last > r.last ? x.last : r.last } : { ...r, item }); }
			this.regulars = [...by.values()];
			write('tt.regulars', this.regulars);
		}
	}
	setPrefs(change: Partial<FullPrefs>) {
		this.prefs = { ...this.prefs, ...change };
		write('tt.prefs', this.prefs);
		if ('theme' in change) this.#paint();
	}
	/** Light or dark, as chosen. */
	#paint() {
		const t = this.prefs.theme;
		if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t;
		else delete document.documentElement.dataset.theme;
	}
	toggleStore(id: StoreId, all: StoreId[]) {
		const now = this.prefs.stores.length ? this.prefs.stores : all;
		const next = now.includes(id) ? now.filter((s) => s !== id) : [...now, id];
		// All ticked, or none, both mean "every store".
		this.setPrefs({ stores: next.length === all.length ? [] : next });
	}
	toggleCard(id: CardId) {
		const c = this.prefs.cards;
		this.setPrefs({ cards: c.includes(id) ? c.filter((x) => x !== id) : [...c, id] });
	}

	#saveList() {
		write('tt.list', this.items);
	}
	add(item: Omit<SavedItem, 'key'>) {
		const clean = cleanItem(item);
		if (!clean) return null;
		const old = this.items.find((i) => i.key === clean.key);
		if (old) {
			old.count = Math.min(99, old.count + clean.count);
			old.done = false;
		} else if (this.items.length >= MOST) return null;
		else this.items.push(clean);
		this.#saveList();
		return clean.key;
	}
	setCount(key: string, count: number) {
		const it = this.items.find((i) => i.key === key);
		if (it) it.count = Math.max(1, Math.min(99, count));
		this.#saveList();
	}
	/** Shops rename products: keep the name on the list the same as on the product page. */
	rename(names: { key: string; title: string }[]) {
		let changed = false;
		for (const it of this.items) {
			const title = it.productId === undefined ? undefined : names.find((n) => n.key === it.key)?.title;
			if (title && title !== it.label) {
				it.label = title;
				changed = true;
			}
		}
		if (changed) this.#saveList();
	}
	tick(key: string, done: boolean) {
		const it = this.items.find((i) => i.key === key);
		if (it) it.done = done;
		this.#saveList();
	}
	/** Swap an item for another way of asking for it (exact product <-> any brand). Keeps its place and count. */
	replace(key: string, item: Omit<SavedItem, 'key'>): string | null {
		const clean = cleanItem(item);
		const at = this.items.findIndex((i) => i.key === key);
		if (!clean || at < 0) return null;
		this.items = unique(this.items.with(at, clean));
		this.#saveList();
		return clean.key;
	}
	remove(key: string): { item: SavedItem; at: number } | null {
		const at = this.items.findIndex((i) => i.key === key);
		if (at < 0) return null;
		const [item] = this.items.splice(at, 1);
		this.#saveList();
		return { item: item!, at };
	}
	putBack(item: SavedItem, at: number) {
		if (this.items.some((i) => i.key === item.key)) return;
		this.items.splice(at, 0, item);
		this.#saveList();
	}
	takeList(items: SavedItem[], how: 'add' | 'replace') {
		const extra = together(items);
		// Two litres of milk here and one there are three.
		this.items = (how === 'replace' ? extra : together([...this.items, ...extra])).slice(0, MOST);
		this.#saveList();
	}
	setAt(store: string | null) {
		this.at = store;
		write('tt.at', store);
	}
	/** Another list instead of this one, or nothing. Can be taken back. */
	swapList(items: SavedItem[], day: string) {
		const next = together(items).slice(0, MOST);
		this.#remember({ what: next.length ? 'replace' : 'clear', day, gone: this.items.length, came: next.map((i) => i.key), regulars: null });
		this.items = next;
		this.#saveList();
	}
	#remember(b: Omit<Before, 'items' | 'at'>) {
		this.before = b.gone ? { ...b, items: $state.snapshot(this.items) as SavedItem[], at: this.at } : null;
		write('tt.before', this.before);
	}
	forgetBefore() {
		this.before = null;
		write('tt.before', null);
	}
	/** The list as it was, with the ticks. What was added since then stays on it. */
	takeBack() {
		const b = this.before;
		if (!b) return;
		const was = together(b.items), keys = new Set([...was.map((i) => i.key), ...b.came]);
		this.items = [...was, ...this.items.filter((i) => !keys.has(i.key))].slice(0, MOST);
		if (b.regulars) { this.regulars = b.regulars; write('tt.regulars', this.regulars); }
		if (b.what === 'shop') this.setAt(b.at);
		this.forgetBefore();
		this.#saveList();
	}
	/** The shop is done: what was ticked leaves the list and counts as bought. */
	finishShop(day: string) {
		this.#remember({ what: 'shop', day, gone: this.items.filter((i) => i.done).length, came: [], regulars: $state.snapshot(this.regulars) as Regular[] });
		for (const it of this.items.filter((i) => i.done)) {
			const plain = { ...$state.snapshot(it), done: false } as SavedItem;
			const r = this.regulars.find((x) => x.item.key === it.key);
			if (r) Object.assign(r, { times: r.times + 1, last: day, item: plain });
			else this.regulars.push({ item: plain, label: it.label, times: 1, last: day });
		}
		this.items = this.items.filter((i) => !i.done);
		write('tt.regulars', this.regulars);
		this.setAt(null);
		this.#saveList(); // last, so that "not saved" is about the list
	}
	forgetRegular(key: string) {
		this.regulars = this.regulars.filter((r) => r.item.key !== key);
		write('tt.regulars', this.regulars);
	}

	setAlert(a: Alert) {
		this.alerts = [...this.alerts.filter((x) => x.id !== a.id), a];
		write('tt.alerts', this.alerts);
	}
	dropAlert(id: number) {
		this.alerts = this.alerts.filter((x) => x.id !== id);
		write('tt.alerts', this.alerts);
	}

	backup(): string {
		return JSON.stringify({ app: 'trolley-truth', v: 1, prefs: this.prefs, list: this.items, alerts: this.alerts, regulars: this.regulars }, null, 1);
	}
	/** Returns what came in, or null when the file is not one of ours. */
	restore(text: string): { items: number; alerts: number } | null {
		let v: unknown;
		try {
			v = JSON.parse(text);
		} catch {
			return null;
		}
		if (!isObj(v) || v.app !== 'trolley-truth') return null;
		this.setPrefs({ ...cleanPrefs(v.prefs), welcomed: true });
		this.items = unique(list(v.list, cleanItem));
		this.alerts = alertsOf(v.alerts);
		this.regulars = regularsOf(v.regulars);
		// "Undo" belongs to the list that was here: it would put the old habits over the ones from the file.
		this.forgetBefore();
		this.setAt(null);
		this.#saveList();
		write('tt.alerts', this.alerts);
		write('tt.regulars', this.regulars);
		return { items: this.items.length, alerts: this.alerts.length };
	}
	wipe() {
		this.setPrefs({ ...DEFAULTS });
		this.items = [];
		this.alerts = [];
		this.regulars = [];
		this.at = null;
		this.before = null;
		for (const k of ['tt.list', 'tt.alerts', 'tt.regulars', 'tt.prefs', 'tt.meals', 'tt.at', 'tt.before']) try { localStorage.removeItem(k); } catch { /* storage is blocked: then nothing was kept either */ }
		unsaved = [];
	}
}
export const mine = new Mine();

// ---------------------------------------------------------------- a list in a link
export function packList(items: SavedItem[]): string {
	const rows = items.map((i) =>
		i.productId !== undefined
			? [i.productId, i.count, i.label]
			: [i.want!.text, i.count, i.want!.type, i.want!.attrs, i.want!.qty ?? 0, i.want!.unit ?? '', i.want!.brand ?? '', i.want!.variant ?? '', ...(i.want!.words ? [i.want!.words] : [])]
	);
	const bytes = new TextEncoder().encode(JSON.stringify(rows));
	let s = '';
	for (const b of bytes) s += String.fromCharCode(b);
	return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function unpackList(code: string): SavedItem[] | null {
	try {
		const s = atob(code.replace(/-/g, '+').replace(/_/g, '/'));
		const rows: unknown = JSON.parse(new TextDecoder().decode(Uint8Array.from(s, (c) => c.charCodeAt(0))));
		if (!Array.isArray(rows)) return null;
		return unique(
			list(rows, (r) => {
				if (!Array.isArray(r)) return null;
				return typeof r[0] === 'number'
					? cleanItem({ productId: r[0], count: r[1], label: r[2] })
					: cleanItem({ count: r[1], label: r[0], want: { text: r[0], type: r[2], attrs: r[3], qty: r[4] || undefined, unit: r[5], brand: r[6] || undefined, variant: r[7] || undefined, words: r[8] } });
			})
		);
	} catch {
		return null;
	}
}
