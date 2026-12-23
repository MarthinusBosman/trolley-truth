// Runs before the first paint: a dark page never flashes white, and an Afrikaans one never flashes English.
(function (html) {
	function save(l) { try { localStorage.setItem('tt.lang', l); } catch (e) {} }
	try {
		var t = JSON.parse(localStorage.getItem('tt.prefs') || '{}').theme;
		if (t === 'light' || t === 'dark') html.dataset.theme = t;
		// The front page was made for a first visit: leave out what does not belong on this one (app.css), so nothing jumps.
		if (JSON.parse(localStorage.getItem('tt.prefs') || '{}').welcomed) html.setAttribute('data-known', '');
		if (/[?&]q=[^&]/.test(location.search)) html.setAttribute('data-q', '');
	} catch (e) {}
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
