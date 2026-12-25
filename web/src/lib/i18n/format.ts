/**
 * Amounts, days, sizes and names of kinds in the language in use. Same names as in @tt/shared/format, so only the import line differs.
 * In a component these follow the language switch by themselves.
 */
import { rand as plainRand, sizeText as plainSize } from '@tt/shared/format';
import { unitShow as plainShow, type UnitShow } from '@tt/shared/price';
import type { TaxonomyType, Unit } from '@tt/shared/types';
import type { CoreStrings } from './en.ts';
import { wordsNow } from './now.ts';

const f = () => wordsNow().strings;
const point = (s: string) => s.replace('.', f().format.decimal);

/** 2499 -> "R24.99", in Afrikaans "R24,99". A line never ends inside an amount: "R1" on one line and "212.98" on the next is read as R1. */
export const rand = (cents: number): string => point(plainRand(cents)).replaceAll(' ', '\u00a0');
/** "1.5 l" -> "1,5 l" in Afrikaans. */
export const sizeText = (qty: number | null | undefined, unit: Unit | null | undefined, packs = 1): string => plainSize(qty, unit, packs).replaceAll('.', f().format.decimal);
/** A size that was made in English already. */
export const decimals = (s: string): string => s.replace(/(\d)\.(\d)/g, `$1${f().format.decimal}$2`);
/** "2026-12-03" -> "3 Dec"; the year is added when it differs from `today`. */
export function shortDay(day: string, today?: string): string {
	const s = `${+day.slice(8, 10)} ${f().format.months[+day.slice(5, 7) - 1]}`;
	return today && today.slice(0, 4) !== day.slice(0, 4) ? `${s} ${day.slice(0, 4)}` : s;
}
/** "3 Dec 2026", always with the year. */
export const dayYear = (day: string): string => `${shortDay(day)} ${day.slice(0, 4)}`;
/** "3 December 2026" */
export const longDay = (day: string): string => `${+day.slice(8, 10)} ${f().format.longMonths[+day.slice(5, 7) - 1]} ${day.slice(0, 4)}`;

/** "per litre" -> "per liter". What we don't know stays as it is. */
export const unitName = (label: string): string => f().units[label as keyof CoreStrings['units']] ?? label;
export function unitShow(unit: Unit, qtys: readonly number[] = [], type: string | null = null): UnitShow {
	const s = plainShow(unit, qtys, type);
	return { ...s, label: unitName(s.label) };
}
export const aisleName = (aisle: string): string => f().aisles[aisle as keyof CoreStrings['aisles']] ?? aisle;

/** "30" eggs -> "pack of 30". */
export const packSize = (size: string, unit: Unit | null): string => (size && unit === 'each' ? (size === '1' ? f().size.one : f().size.packOf(size)) : size);
/** The size under the name of a product: what the pack holds, also of things whose price is compared per item (a bottle of 250 ml). */
export const sizeLine = (r: { size: string; qty: number | null; unit: Unit | null }): string => { const s = r.size || packSize(sizeText(r.qty, r.unit), r.unit); return s === f().size.one ? '' : s || f().size.unknown; };
/** "R64.99 for a pack of 30", "R29.99 for 2 l" */
export const forSize = (size: string): string => (!size ? '' : size.startsWith(f().size.packOf('').trim()) ? f().size.forPack(size) : f().size.for(size));

const capital = (s: string) => (s ? s[0]!.toUpperCase() + s.slice(1) : s);
/** "full-cream" -> "Full cream" */
const nice = (slug: string): string => capital(slug.replace(/([a-z])([A-Z])/g, (_, a: string, b: string) => `${a} ${b.toLowerCase()}`).replace(/[_-]+/g, ' ').trim());
const LABELS: Record<string, string> = { fat: 'Fat', size: 'Kind of size', grain: 'Grain', kind: 'Kind', thing: 'Kind', against: 'What it treats', ply: 'Ply', pack: 'Pack' };
/** Values that need more than their hyphens taken out. */
const VALUES: Record<string, string> = { 'fleas-ticks': 'fleas and ticks', line: 'washing line' };

/** Shelves that are a list of things: the thing asked for by its own name, not "Fleas and ticks tick, flea and worm treatment". */
export const THINGS: Record<string, Record<string, string>> = {
	'tick-flea': { 'worms': 'dewormer', 'dewormer': 'dewormer', 'fleas-ticks': 'flea and tick treatment' },
	'laundry-tools': { 'pegs': 'pegs', 'hangers': 'clothes hangers', 'basket': 'laundry basket', 'ironing-board': 'ironing board', 'lint-roller': 'lint roller', 'drying-rack': 'drying rack', 'line': 'washing line' },
	'mops-brooms': { 'mop': 'mop', 'mop-refill': 'mop refill', 'broom': 'broom', 'bucket': 'bucket', 'toilet-brush': 'toilet brush', 'dish-brush': 'dish brush', 'scrubbing-brush': 'scrubbing brush', 'dustpan': 'dustpan', 'squeegee': 'squeegee', 'plunger': 'plunger', 'lint-roller': 'lint roller', 'spray-bottle': 'spray bottle', 'handle': 'broom or mop handle' },
	'hair-accessories': { 'brush': 'hairbrush', 'comb': 'comb', 'clips': 'hair clips', 'bands': 'hair bands', 'bonnet': 'hair bonnet', 'rollers': 'hair rollers', 'extensions': 'hair extensions' },
	'nail-care': { 'polish': 'nail polish', 'remover': 'nail polish remover', 'false-nails': 'false nails', 'treatment': 'nail treatment', 'glue': 'nail glue', 'top-coat': 'nail top coat', 'cuticle': 'cuticle care' },
	'chilli-sauce': { 'sweet-chilli': 'sweet chilli sauce', 'peri-peri': 'peri-peri sauce', 'hot': 'hot sauce', 'chilli-garlic': 'chilli garlic sauce', 'paste': 'chilli paste' },
	'snack-mix': { 'yoghurt-coated': 'yoghurt coated snack mix', 'chocolate-coated': 'chocolate coated snack mix' },
	'garlic-paste': { 'garlic': 'crushed garlic', 'ginger': 'crushed ginger', 'garlic-ginger': 'crushed garlic and ginger', 'garlic-chilli': 'crushed garlic and chilli', 'chilli': 'crushed chilli paste' },
	'beans-tinned': { 'four-bean': 'tinned four bean mix' },
	'braai-sauce': { 'bbq': 'barbecue sauce' },
	'toothpaste': { 'gum-care': 'gum care toothpaste' },
	'chips': { 'potato': 'potato chips' },
	'dog-food-dry': { 'puppy': 'dry puppy food' },
	'dog-food-wet': { 'puppy': 'wet puppy food' },
	'kitchen-degreaser': { 'hob': 'hob cleaner' },
	'insect-spray': { 'multi': 'insect spray for all insects' },
	'packet-sauce': { 'white-sauce': 'white sauce powder', 'cheese-sauce': 'cheese sauce powder' }, 'baby-wash': { 'bubble-bath': 'baby bubble bath' }, 'jelly-sweets': { 'jelly-tots': 'jelly tots sweets', 'jelly-beans': 'jelly beans' },
	seafood: { 'seafood-mix': 'seafood mix' }, 'meal-replacement': { 'protein-powder': 'protein powder' }, 'dental-care': { 'denture-tablets': 'denture tablets', 'denture-adhesive': 'denture adhesive' }, 'refuse-bags': { 'bin-liners': 'bin liners' },
	'scented-candles': { 'reed-diffuser': 'reed diffuser', 'wax-melts': 'wax melts' }, 'cake-ready': { bar: 'cake bar' },
	'health-devices': { 'hiv-test': 'test for HIV' }
};
/** The whole name of one sort on such a shelf; null where kind and value simply go together ("full cream fresh milk"). */
export const thingName = (type: string, value: string): string | null => { const k = wordsNow().kinds; return (k ? k.things : THINGS)[type]?.[value] ?? null; };

/** What to search for from a line of the list. The search knows the English whole names; of the Afrikaans ones only a few. */
export function findText(label: string, want?: { type: string; attrs: Record<string, string> } | null): string {
	const value = Object.values(want?.attrs ?? {}).find((v) => thingName(want!.type, v)), own = value && thingName(want!.type, value)!, at = own ? label.toLowerCase().indexOf(own.toLowerCase()) : -1;
	return (at < 0 ? label : label.slice(0, at) + THINGS[want!.type]![value!]! + label.slice(at + own!.length)).replace(',', '');
}

/** "Fresh milk" */
export const typeName = (t: Pick<TaxonomyType, 'slug' | 'name'>): string => wordsNow().kinds?.types[t.slug] ?? t.name;
/** "breadColour" -> "Bread colour" */
export const attrLabel = (key: string): string => wordsNow().kinds?.attrs[key] ?? LABELS[key] ?? nice(key);
/** "full-cream" -> "full cream", as it stands in a sentence. */
export const valueWord = (value: string): string => wordsNow().kinds?.values[value] ?? VALUES[value] ?? value.replace(/-/g, ' ');
export const valueName = (value: string): string => { const own = wordsNow().kinds?.values[value] ?? VALUES[value]; return own ? capital(own) : nice(value); };
/** "fat not stated", "bones": why a product is never called the cheapest. */
export function unsureNote(note: string): string {
	const k = wordsNow().kinds, m = /^(\w+) not stated$/.exec(note);
	if (!k) return m && /^(?:against|thing)$/.test(m[1]!) ? f().engine.notStated(attrLabel(m[1]!)) : nice(note);
	return capital(m ? f().engine.notStated(attrLabel(m[1]!).toLowerCase()) : (k.unsure[note] ?? note));
}
