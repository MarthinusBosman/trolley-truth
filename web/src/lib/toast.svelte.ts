/** One short message at the bottom of the screen, read out by screen readers. */
export interface Toast {
	text: string;
	action?: { label: string; href?: string; run?: () => void };
}
let current = $state<Toast | null>(null);
let timer: ReturnType<typeof setTimeout> | undefined;
export const toast = () => current;
export function say(text: string, action?: Toast['action']) {
	clearTimeout(timer);
	current = { text, action };
	timer = setTimeout(() => (current = null), action ? 7000 : 4000);
}
export function hush() {
	clearTimeout(timer);
	current = null;
}
