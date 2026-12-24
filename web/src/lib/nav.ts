/**
 * The menu, in one list. The phone bar shows the first four and a "More" button; the rest goes in the sheet behind it and in the footer.
 * The wide header shows everything marked `top`. A new page is one line here.
 */
import { tr } from './i18n/index.svelte.ts';
import type { IconName } from './ui/icons.ts';

export interface NavItem { href: string; name: string; icon: IconName; /** In the header on a wide screen too. */ top?: true }
export const menu = (): NavItem[] => [
	{ href: '/', name: tr().nav.prices, icon: 'search', top: true },
	{ href: '/list', name: tr().nav.list, icon: 'list', top: true },
	{ href: '/meals', name: tr().nav.meals, icon: 'pot', top: true },
	{ href: '/specials', name: tr().nav.specials, icon: 'tag', top: true },
	{ href: '/basket', name: tr().nav.basics, icon: 'basket', top: true },
	{ href: '/scan', name: tr().nav.scan, icon: 'scan' },
	{ href: '/settings', name: tr().nav.stores, icon: 'shop' },
	{ href: '/shrink', name: tr().nav.shrink, icon: 'shrink' },
	{ href: '/about', name: tr().nav.how, icon: 'help' }
];
export const ON_BAR = 4;
/** Pages made in advance have no app script, so nothing on them may need one. */
export const noScript = (path: string): boolean => /^\/(af|prices|compare|recipes)(\/|$)/.test(path);
