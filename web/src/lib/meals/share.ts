/** Sends a link with the phone's own share sheet, or copies it. */
import { say } from '../toast.svelte.ts';

export async function share(title: string, text: string, path: string) {
	const url = location.origin + path;
	if (navigator.share) {
		try { await navigator.share({ title, text, url }); return; } catch (e) { if ((e as Error).name === 'AbortError') return; }
	}
	try { await navigator.clipboard.writeText(url); say('Link copied'); } catch { say('Your browser would not copy the link'); }
}
