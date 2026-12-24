// Runs before the first paint: a dark page never flashes white, and an Afrikaans one never flashes English.
(function (html) {
	// Prices are the slowest thing to come, so their worker starts here, next to the app instead of after it; the app takes it over (data.svelte.ts).
	// Its address, and which prices the page was made with, are put on the script tag when the site is built (scripts/adapter.js).
	try {
		var me = document.currentScript.dataset;
		if (me.worker) {
			var w = window.ttWorker = new Worker(me.worker, { type: 'module' });
			w.onerror = function () { window.ttWorker = null; };
			// First visit: what this page is about comes next to the app too, and not after it. For a search those are the two files that read any text; later
			// visits have them on the phone. 512 is PRODUCT_SHARDS in shared/types.ts.
			var at = location.pathname, id = /[?&]id=(\d{1,9})(&|$)/.exec(location.search), files = /[?&]q=[^&]{2}/.test(location.search) ? ['types', 'start'] : [];
			if (id && (at === '/product' || at === '/scan')) files.push('p/' + (id[1] % 512));
			if (/^\/(specials|basket|meals)$/.test(at)) files.push(at.slice(1));
			if (me.built && !(navigator.serviceWorker && navigator.serviceWorker.controller)) files.forEach(function (f) {
				var l = document.createElement('link');
				l.rel = 'preload'; l.as = 'fetch'; l.crossOrigin = 'anonymous'; l.href = '/data/' + f + '.json?v=' + encodeURIComponent(me.built);
				document.head.appendChild(l);
			});
			w.postMessage({ fn: 'early', built: me.built, q: new URLSearchParams(location.pathname === '/' ? location.search : '').get('q') || '' });
		}
	} catch (e) {}
	function save(l) { try { localStorage.setItem('tt.lang', l); } catch (e) {} }
	try {
		var t = JSON.parse(localStorage.getItem('tt.prefs') || '{}').theme;
		if (t === 'light' || t === 'dark') html.dataset.theme = t;
	} catch (e) {}
	// A link to a search: the front page inside the HTML stays hidden (app.css) until the answer takes its place.
	if (location.pathname === '/' && /[?&]q=[^&]{2}/.test(location.search)) html.setAttribute('data-q', '');
	try {
		var l = localStorage.getItem('tt.lang'), af = /^\/af(\/|$)/.test(location.pathname);
		// Someone who starts on an Afrikaans page goes on in Afrikaans.
		if (af && !l) save('af');
		if (!l && /^af/i.test(navigator.language)) l = 'af';
		// The page was made in English: hide the text until the app has the words (app.css shows it after 3 seconds whatever happens).
		if (l === 'af' && !af && !html.hasAttribute('data-static')) html.setAttribute('data-wait', '');
	} catch (e) {}
	// Pages made in advance have no app: their language link remembers the choice here.
	addEventListener('click', function (e) {
		var a = e.target && e.target.closest && e.target.closest('a[data-lang]');
		if (a) save(a.getAttribute('data-lang'));
	});
})(document.documentElement);
