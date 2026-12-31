/**
 * The sentences that come with the prices are made in English when the data is built (shared/truth.ts, shared/cycle.ts). Here they become Afrikaans.
 * One line per sentence there. `scripts/check-i18n.ts` and `shared/evidence-af.test.ts` fail when a sentence has no line here; the screen then shows the English one.
 */
const MONTHS: Record<string, string> = { Mar: 'Mrt', May: 'Mei', Sep: 'Sept', Oct: 'Okt', Dec: 'Des' };
const day = (s: string) => s.replace(/\b(Mar|May|Sep|Oct|Dec)\b/g, (m) => MONTHS[m]!);
const money = (s: string) => s.replace(/(R[\d ]*\d)\.(\d\d)/g, '$1,$2');
const days = (n: string) => `${n} ${n === '1' ? 'dag' : 'dae'}`;
/** "R24.00 with the card" or "R28.00 each (if you buy 2 with the card)" */
const now = (s: string) => money(s).replace(/ each \(if you buy (\d+)( with the card)?\)/, (_, n: string, c?: string) => ` elk (as jy ${n}${c ? ' met die kaart' : ''} koop)`).replace(/ with the card$/, ' met die kaart');
const pct = (s: string) => ({ 'less than 1%': 'minder as 1%', 'just under 5%': 'net onder 5%' })[s] ?? s;
/** "each time we looked in the 40 days before the special" or "on about 31 of the 40 days we watched before the special", with what goes before the verb "gekos" */
const often = (s: string) => s.replace(/^each time we looked in the (\d+) days? before the special$/i, (_, n: string) => `elke keer dat ons in die ${days(n)} voor die aanbieding gekyk het`)
	.replace(/^on about (\d+) of the (\d+) days? we watched before the special$/i, (_, a: string, n: string) => `op omtrent ${a} van die ${days(n)} wat ons voor die aanbieding gekyk het`);
/** "We can't tell yet"; without the "yet" where no answer comes (lib/verdict.ts). */
const yet = (s?: string) => (s ? 'nog ' : '');
const big = (s: string) => s[0]!.toUpperCase() + s.slice(1);
const every = (s: string) => s.replace(/(\d+) days$/, (_, n: string) => days(n)).replace(/(\d+) weeks$/, (_, n: string) => (n === '1' ? 'week' : `${n} weke`));
const times = (s: string) => ({ once: 'een keer', twice: 'twee keer' })[s] ?? s.replace(/ times$/, ' keer');

const P = '(R[\\d ]*\\d\\.\\d\\d)', NOW = '(R[\\d ]*\\d\\.\\d\\d(?: each \\(if you buy \\d+(?: with the card)?\\)| with the card)?)', OFTEN = '((?:[Ee]ach time we looked in the|[Oo]n about \\d+ of the) \\d+ days? (?:we watched )?before the special)', D = '(\\d+) days?', PCT = '(\\d+%|less than 1%|just under 5%)', DAY = '(\\d+ [A-Z][a-z]{2}(?: \\d{4})?)', EVERY = '(\\d+ (?:days|weeks))';
type Line = [RegExp, (...m: string[]) => string];
const line = (re: string, to: (...m: string[]) => string): Line => [new RegExp(`^${re}$`), to];
const LINES: Line[] = [
	line('We have no prices for this yet\\.', () => 'Ons het nog nie pryse hiervoor nie.'),
	line(`We never saw it at ${P} in the ${D} we watched; it was about ${NOW} the whole time\\.`, (a, n, b) => `Ons het dit in die ${days(n!)} wat ons dit dophou, nooit teen ${money(a!)} gesien nie; dit was heeltyd omtrent ${now(b!)}.`),
	line(`It has cost about ${NOW} for ${D} now: a standing offer, not a short special\\.(?: We never saw it at ${P} in the ${D} we watched\\.)?`,
		(a, n, w, m) => `Dit kos nou al ${days(n!)} lank omtrent ${now(a!)}: ’n vaste aanbod, nie ’n kort aanbieding nie.${w ? ` Ons het dit in die ${days(m!)} wat ons dit dophou, nooit teen ${money(w)} gesien nie.` : ''}`),
	line(`It has cost about ${NOW} for ${D} now, so this is the normal price\\.`, (a, n) => `Dit kos nou al ${days(n!)} lank omtrent ${now(a!)}, so dit is die gewone prys.`),
	line(`The price went up from ${P} to ${P} around ${DAY}, about ${D} before the special\\.(?: Against the old price you save only ${P}\\.)?`,
		(a, b, d, n, e) => `Die prys het omstreeks ${day(d!)} van ${money(a!)} na ${money(b!)} gestyg, omtrent ${days(n!)} voor die aanbieding.${e ? ` Teenoor die ou prys spaar jy net ${money(e)}.` : ''}`),
	line(`(.+? less\\.) The price here went up from ${P} to ${P} around ${DAY}, about ${D} before the special\\.(?: Against the old price you save only ${P}\\.)?`,
		(s, a, b, d, n, e) => `${known(s!)} Hier het die prys omstreeks ${day(d!)} van ${money(a!)} na ${money(b!)} gestyg, omtrent ${days(n!)} voor die aanbieding.${e ? ` Teenoor die ou prys spaar jy net ${money(e)}.` : ''}`),
	line(`The usual price was ${P}, so ${NOW} is ${P} more, not less\\.`, (a, b, c) => `Die gewone prys was ${money(a!)}, so ${now(b!)} is ${money(c!)} meer, nie minder nie.`),
	line(`${NOW} is the usual price: it cost that or less ${OFTEN}\\.`, (a, s) => `${now(a!)} is die gewone prys: dit het ${often(s!)}, soveel of minder gekos.`),
	line(`We never saw it at ${P} in the ${D} we watched\\. The usual price was ${P}\\.`, (a, n, b) => `Ons het dit in die ${days(n!)} wat ons dit dophou, nooit teen ${money(a!)} gesien nie. Die gewone prys was ${money(b!)}.`),
	line(`(.+?) sells the same product for ${P} without a special, ${P} less\\.(?: It is ${PCT} under its usual price here\\.)?`,
		(s, a, b, c) => `${s} verkoop dieselfde produk vir ${money(a!)} sonder ’n aanbieding, ${money(b!)} minder.${c ? ` Hier is dit ${pct(c)} onder die gewone prys.` : ''}`),
	line(`We have only ${D} of prices from before this special and need (\\d+) to judge it\\.`, (n, m) => `Ons het net ${days(n!)} se pryse van voor hierdie aanbieding en het ${m} nodig om dit te beoordeel.`),
	line(`It was already at this price when we started watching ${D} ago, so we can't tell( yet)?\\.`, (n, y) => `Dit was reeds teen hierdie prys toe ons ${days(n!)} gelede begin kyk het, so ons kan ${yet(y)}nie sê nie.`),
	line("It was already on special the first time we saw it, so we can't tell( yet)?\\.", (y) => `Daar was reeds ’n aanbieding toe ons dit die eerste keer gesien het, so ons kan ${yet(y)}nie sê nie.`),
	line(`${OFTEN} it cost ${P} or more, so ${NOW} is a real ${PCT} saving\\.(?: But we never saw the "was ${P}" price\\.)?`,
		(s, a, b, c, w) => `${big(often(s!))}, het dit ${money(a!)} of meer gekos, so ${now(b!)} is ’n egte besparing van ${pct(c!)}.${w ? ` Maar ons het die “was ${money(w)}”-prys nooit gesien nie.` : ''}`),
	line(`The size of the pack changed around ${DAY}, so older prices don't count and we can't tell( yet)?\\.`, (d, y) => `Die pak se grootte het omstreeks ${day(d!)} verander, so ouer pryse tel nie en ons kan ${yet(y)}nie sê nie.`),
	line(`It was also on special on about (\\d+) of the ${D} we watched before this, so we don't know its normal price( yet)?\\.`, (a, n, y) => `Daar was op omtrent ${a} van die ${days(n!)} wat ons vooraf gekyk het, ook ’n aanbieding, so ons ken ${yet(y)}nie die gewone prys nie.`),
	line(`It was about as cheap on about (\\d+) of the ${D} we watched before, so we can't call it a real saving\\.`, (a, n) => `Dit was op omtrent ${a} van die ${days(n!)} wat ons vooraf gekyk het, omtrent net so goedkoop, so ons kan dit nie ’n egte besparing noem nie.`),
	line(`The usual price was ${P}, so you save only ${P} \\(${PCT}\\)\\.(?: But we never saw the "was ${P}" price\\.)?`, (a, b, c, w) => `Die gewone prys was ${money(a!)}, so jy spaar net ${money(b!)} (${pct(c!)}).${w ? ` Maar ons het die “was ${money(w)}”-prys nooit gesien nie.` : ''}`),
	// Buy now or wait
	line(`It is dearer than usual now \\(usually ${P}\\), and we have not seen it much cheaper than that in ${D}\\.`, (a, n) => `Dit is nou duurder as gewoonlik (gewoonlik ${money(a!)}), en ons het dit in ${days(n!)} nie veel goedkoper as dit gesien nie.`),
	line(`We have not seen it much cheaper in ${D}, so waiting is unlikely to help\\.`, (n) => `Ons het dit in ${days(n!)} nie veel goedkoper gesien nie, so om te wag, sal waarskynlik nie help nie.`),
	line(`It is on special now at ${P}, about as low as it gets(?: \\(specials come about every ${EVERY}\\))?\\.`, (a, e) => `Die aanbieding is nou ${money(a!)}, omtrent so laag as wat dit word${e ? ` (aanbiedings kom omtrent elke ${every(e)})` : ''}.`),
	line(`It is on special now at ${P}, but it has been down to ${P}\\.`, (a, b) => `Die aanbieding is nou ${money(a!)}, maar dit was al so laag as ${money(b!)}.`),
	line(`It was on special (once|twice|\\d+ times) in ${D}, down to about ${P}, with no steady pattern\\.`, (t, n, a) => `Daar was ${times(t!)} in ${days(n!)} ’n aanbieding, so laag as omtrent ${money(a!)}, sonder ’n vaste patroon.`),
	line(`It used to be on special about every ${EVERY}, but the last one was ${DAY}\\.`, (e, d) => `Daar was vroeër omtrent elke ${every(e!)} ’n aanbieding, maar die laaste een was ${day(d!)}.`),
	line(`It goes on special about every ${EVERY}, down to about ${P}\\. The next one is likely around ${DAY}\\.`, (e, a, d) => `Daar is omtrent elke ${every(e!)} ’n aanbieding, so laag as omtrent ${money(a!)}. Die volgende een is waarskynlik omstreeks ${day(d!)}.`),
	line(`It goes on special about every ${EVERY}, down to about ${P}, but probably not before ${DAY}\\.`, (e, a, d) => `Daar is omtrent elke ${every(e!)} ’n aanbieding, so laag as omtrent ${money(a!)}, maar waarskynlik nie weer voor ${day(d!)} nie.`)
];
/** Null when we have no Afrikaans for it. */
export function known(sentence: string): string | null {
	for (const [re, to] of LINES) { const m = re.exec(sentence); if (m) return to(...m.slice(1)); }
	return null;
}
export const evidence = (sentence: string): string => known(sentence) ?? sentence;
