/** The sentences of shared/shelf/judge.ts in Afrikaans; the English ones are in shared/shelf/say.ts. */
import { rand } from '@tt/shared/format';
import type { JudgeSay } from '@tt/shared/shelf/say';
import type { CoreStrings } from './en.ts';

const LONE = 'Geen ander winkel wat ons lees, het hierdie een nie';
export const makeJudge = (words: CoreStrings): JudgeSay => ({
	rand: (c) => rand(c).replace('.', ','), unit: (l) => words.units[l as keyof CoreStrings['units']] ?? l, pct: (p) => (p === 'less than 1%' ? 'minder as 1%' : p),
	seen: (d, today) => `, gesien ${+d.slice(8, 10)} ${words.format.months[+d.slice(5, 7) - 1]}${today && today.slice(0, 4) !== d.slice(0, 4) ? ` ${d.slice(0, 4)}` : ''}`,
	bulk: (n, store, price) => `As jy ${n} koop, vra ${store} ${price} elk.`,
	card: (card, store, price) => `Met die ${card} vra ${store} ${price}.`,
	less: (saving, store, price, seen) => `${saving} minder by ${store}: ${price}${seen}.`, half: 'Dit is minder as die helfte, so maak seker voor jy soontoe gaan.',
	above: (usual, more) => `Dit kos gewoonlik ${usual} hier, so dit is ${more} meer as normaal.`,
	under: (p, usual) => `${p} onder die gewone ${usual} hier.`, underLowest: (p, usual) => `${p} onder die gewone ${usual} hier, en niemand is vandag goedkoper nie.`,
	underAlmost: (p, usual, store, price, seen) => `${p} onder die gewone ${usual} hier. Net ${store} is ’n bietjie laer: ${price}${seen}.`,
	asks: (store, price, seen) => `${store} vra ${price}${seen}`, others: (n, low, high) => `${n} ander winkels vra ${low}${high ? ` tot ${high}` : ''}`,
	nobody: (range, many, card) => `Niemand wat ons ken, is vandag${card ? ' sonder ’n kaart' : ''} goedkoper${many ? ' vir hierdie hoeveelheid' : ''} nie. ${range}.`, same: (range) => `Omtrent oral dieselfde. ${range}.`,
	only: (more, price, store, seen) => `Net ${more} meer as die laagste: ${price} by ${store}${seen}.`,
	alike: (why) => `${LONE}, so ons vergelyk dit met soortgelyke goed. ${why}`, sorts: (name, middle, unit, here) => `${LONE}. ${name} van alle soorte kos omtrent ${middle} ${unit}; dit is ${here}.`, nothing: `${LONE}, en ons het te min om dit mee te vergelyk.`,
	few: (n) => `Ons ken net ${n} ${n === 1 ? 'prys' : 'pryse'} hiervoor, te min om te oordeel.`, none: 'Ons het geen pryse om dit mee te vergelyk nie.', lowest: (per, store, seen) => `Die laagste is ${per} by ${store}${seen}.`,
	asLow: (n, middle) => `Net so laag soos die laagste van die ${n} pryse wat ons ken. Die middelste een is ${middle}.`, cheaper: (middle, lowest) => `Goedkoper as die meeste: die middelste prys is ${middle}. ${lowest}`,
	dearer: (p, middle, lowest) => `${p} bo die middelste prys van ${middle}. ${lowest}`, middle: (middle, lowest) => `Naby die middelste prys van ${middle}. ${lowest}`,
	pack: (i) => `Pak ${i + 1}`, allSame: 'Hulle kos dieselfde vir wat jy kry. Vat die grootte wat jy sal gebruik.', someSame: (packs) => `${packs.join(' en ')} kos dieselfde vir wat jy kry, en minder as die res.`,
	wins: (pack, p, unit) => `${pack} is ${unit} ${p} goedkoper as die volgende een.`, must: (n, total) => `Jy moet ${n} koop en ${total} betaal.`, payMore: (more) => `Jy betaal vandag ${more} meer en kry meer daarvoor.`
});
