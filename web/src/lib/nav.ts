/**
 * The menu, in one list. The phone bar shows the first four and a "More" button; the rest goes in the sheet behind it.
 * The wide header shows everything marked `top`. A new page is one line here: put /meals third, and Basics moves behind "More" by itself.
 */
import type { IconName } from './ui/icons.ts';
import { t } from './text.ts';

export interface NavItem { href: string; name: string; icon: IconName; /** In the header on a wide screen too. */ top?: true }
export const menu = (): NavItem[] => [
	{ href: '/', name: t().nav.prices, icon: 'search', top: true },
	{ href: '/list', name: t().nav.list, icon: 'list', top: true },
	{ href: '/specials', name: t().nav.specials, icon: 'tag', top: true },
	{ href: '/basket', name: t().nav.basics, icon: 'basket', top: true },
	{ href: '/settings', name: t().nav.stores, icon: 'shop' },
	{ href: '/shrink', name: t().nav.shrink, icon: 'shrink' },
	{ href: '/about', name: t().nav.how, icon: 'help' }
];
export const ON_BAR = 4;
