// Runs before the first paint so a dark page never flashes white.
try {
	var t = JSON.parse(localStorage.getItem('tt.prefs') || '{}').theme;
	if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t;
} catch (e) {}
