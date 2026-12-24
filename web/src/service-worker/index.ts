/**
 * Keeps the app itself on the phone, so it opens without signal. Prices are never served from here without the app knowing:
 * the search index and its date are handled in search.worker.ts, and small data files go to the network first.
 */
import { immutable, prerendered } from '$app/manifest';
import { version } from '$app/env';
import { self as sw } from '$app/service-worker';

const SHELL = `tt-shell-${version}`;
const DATA = 'tt-files-v1';
const MAX_FILES = 150;
/** By hand, because the manifest's own list of static files would name every one of the thousands of price files. */
const FILES = ['/theme.js', '/fonts/archivo.woff2', '/icon.svg', '/icon-192.png', '/manifest.webmanifest'];
/** The hundreds of pages made in advance are for people who come from elsewhere; they are not put on the phone. */
const ADVANCE = /^\/(prices|compare|recipes|af|sitemap\.xml)(\/|$)/;
const shell = [...immutable, ...prerendered].map((f) => (f.path.startsWith('/') ? f.path : `/${f.path}`)).filter((p) => !ADVANCE.test(p)).concat(FILES);

sw.addEventListener('install', (e) => {
	e.waitUntil(caches.open(SHELL).then((c) => c.addAll(shell)).then(() => sw.skipWaiting()));
});
sw.addEventListener('activate', (e) => {
	e.waitUntil((async () => {
		for (const k of await caches.keys()) if (k.startsWith('tt-shell-') && k !== SHELL) await caches.delete(k);
		await sw.clients.claim();
	})());
});

/** Newest first; the saved copy only when the network fails or takes over 4 seconds. */
async function newest(req: Request): Promise<Response> {
	const cache = await caches.open(DATA);
	const net = fetch(req).then(async (r) => {
		if (r.ok) {
			// One copy per file, marked with the build it belongs to, so the app can say when it is an older one.
			const url = new URL(req.url), headers = new Headers(r.headers);
			headers.set('x-tt-build', url.searchParams.get('v') ?? '');
			await cache.put(url.pathname, new Response(await r.clone().arrayBuffer(), { headers })).catch(() => {});
			const keys = await cache.keys();
			for (const k of keys.slice(0, Math.max(0, keys.length - MAX_FILES))) await cache.delete(k);
		}
		return r;
	});
	net.catch(() => {});
	const saved = await cache.match(new URL(req.url).pathname);
	if (!saved) return net;
	const slow = new Promise<null>((r) => setTimeout(() => r(null), 4000));
	const first = await Promise.race([net.catch(() => null), slow]);
	return first?.ok ? first : saved;
}
async function page(req: Request): Promise<Response> {
	const path = new URL(req.url).pathname.replace(/\/$/, '') || '/';
	const saved = await caches.match(path, { cacheName: SHELL });
	return saved ?? fetch(req);
}

sw.addEventListener('fetch', (e) => {
	const url = new URL(e.request.url);
	if (e.request.method !== 'GET' || url.origin !== sw.location.origin) return;
	// The search worker and the scan page look after these themselves.
	if (/^\/data\/((meta|start|index(-\d+)?|types|barcodes)\.json$|[kbw]\/)/.test(url.pathname)) return;
	if (url.pathname.startsWith('/data/')) return e.respondWith(newest(e.request));
	if (e.request.mode === 'navigate') return e.respondWith(page(e.request));
	if (shell.includes(url.pathname)) e.respondWith(caches.match(url.pathname, { cacheName: SHELL }).then((r) => r ?? fetch(e.request)));
});
