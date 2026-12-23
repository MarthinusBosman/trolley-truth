/** The shop someone is standing in: remembered until the browser tab closes, and never sent anywhere. */
import { browser } from '$app/env';

const KEY = 'tt.here';
class Here {
	store = $state<string | null>(null);
	constructor() {
		if (browser) try { this.store = sessionStorage.getItem(KEY); } catch { /* not allowed: ask again next time */ }
	}
	set(id: string | null) {
		this.store = id;
		try { if (id) sessionStorage.setItem(KEY, id); else sessionStorage.removeItem(KEY); } catch { /* fine */ }
	}
}
export const here = new Here();
