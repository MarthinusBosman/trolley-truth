/**
 * "6 bananas" on a shopping list is one bag of bananas, not six bags; "eggs x30" is a tray of thirty, not thirty packs.
 * The search leaves the number as it is; only the list has to decide how many packs that is.
 */
import type { Unit } from '@tt/shared/types';

/** What one piece weighs, roughly, in grams: only the kinds that stores sell by the bag. A butternut or a pineapple is sold one by one. */
const PIECE: Record<string, number> = {
	apples: 150, bananas: 150, carrots: 80, lemons: 110, limes: 60, mangoes: 300, naartjies: 90, nectarines: 130, onions: 130, oranges: 180,
	peaches: 130, pears: 160, plums: 70, potatoes: 170, 'sweet-potatoes': 250, tomatoes: 120
};
/** With one of these words the number counts packs: "2 bags onions", "2 sakke uie". Also "2 x onions" and "onions x2". */
const PACKS = /\b(bags?|packs?|packets?|pkts?|boxe?s?|punnets?|bunch(es)?|crates?|trays?|sak(kies?|ke)?|pak(kies?|ke)?|kas(sies?|se)?|bos(sies?|se)?)\b|(^|\s)\d{1,2}\s*[x*]|[x*]\s*\d{1,2}\s*$/i;

export interface Asked { count: number; qty: number | null; unit: Unit | null }

export function packsFor(type: string, text: string, asked: Asked): Asked {
	const { count, qty } = asked;
	if (type === 'eggs') {
		if (!qty && count >= 6) return { count: 1, qty: count, unit: 'each' };
		// Nobody sells two eggs: that is any pack.
		if (qty && asked.unit === 'each' && qty < 6) return { count, qty: null, unit: null };
		return asked;
	}
	const each = PIECE[type];
	if (!each || qty || count < 2 || PACKS.test(text)) return asked;
	return { ...asked, count: Math.max(1, Math.round((count * each) / 1000)) };
}
