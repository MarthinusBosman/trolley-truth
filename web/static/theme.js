// Runs before the first paint so a dark page never flashes white.
try {
	var t = JSON.parse(localStorage.getItem('tt.prefs') || '{}').theme;
	if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t;
} catch (e) {}
// A link to a search: the front page inside the HTML stays hidden until the answer takes its place.
if (location.pathname === '/' && /[?&]q=[^&]{2}/.test(location.search)) document.documentElement.dataset.asked = '';
