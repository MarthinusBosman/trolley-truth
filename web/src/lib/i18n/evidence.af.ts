/**
 * The sentences that come with the prices are made in English when the data is built (shared/truth.ts, shared/cycle.ts). Here they become Afrikaans.
 * One line per sentence there. `scripts/check-i18n.ts` and `shared/evidence-af.test.ts` fail when a sentence has no line here; the screen then shows the English one.
 */
const MONTHS: Record<string, string> = { Mar: 'Mrt', May: 'Mei', Sep: 'Sept', Oct: 'Okt', Dec: 'Des' };
const day = (s: string) => s.replace(/\b(Mar|May|Sep|Oct|Dec)\b/g, (m) => MONTHS[m]!);
const money = (s: string) => s.replace(/(R[\d ]*\d)\.(\d\d)/g, '$1,$2');
const days = (n: string) => `${n} ${n === '1' ? 'dag' : 'dae'}`;
/** "R28.00 each (if you buy 2)" */
const now = (s: string) => money(s).replace(/ each \(if you buy (\d+)\)/, ' elk (as jy $1 koop)');
const pct = (s: string) => (s === 'less than 1%' ? 'minder as 1%' : s);
/** "all 40 days before" or "31 of the 40 days before" */
const share = (s: string) => s.replace(/^all (\d+) days before$/, 'al $1 dae tevore').replace(/^(\d+) of the (\d+) days before$/, '$1 van die $2 dae tevore');
const every = (s: string) => s.replace(/(\d+) days$/, (_, n: string) => days(n)).replace(/(\d+) weeks$/, (_, n: string) => (n === '1' ? 'week' : `${n} weke`));
const times = (s: string) => ({ once: 'een keer', twice: 'twee keer' })[s] ?? s.replace(/ times$/, ' keer');

const P = '(R[\\d ]*\\d\\.\\d\\d)', NOW = '(R[\\d ]*\\d\\.\\d\\d(?: each \\(if you buy \\d+\\))?)', D = '(\\d+) days?', PCT = '(\\d+%|less than 1%)', DAY = '(\\d+ [A-Z][a-z]{2}(?: \\d{4})?)', EVERY = '(\\d+ (?:days|weeks))';
type Line = [RegExp, (...m: string[]) => string];
const line = (re: string, to: (...m: string[]) => string): Line => [new RegExp(`^${re}$`), to];
const LINES: Line[] = [
	line('We have no prices for this yet\\.', () => 'Ons het nog nie pryse hiervoor nie.'),
	line(`It was never sold at ${P} in the ${D} we watched; it was about ${NOW} the whole time\\.`, (a, n, b) => `Dit is nooit teen ${money(a!)} verkoop in die ${days(n!)} wat ons dit dophou nie; dit was heeltyd omtrent ${now(b!)}.`),
	line(`It cost about ${NOW} on all ${D} we watched, so there is no saving\\.`, (a, n) => `Dit het op al ${days(n!)} wat ons gekyk het omtrent ${now(a!)} gekos, so jy spaar niks nie.`),
	line(`It has cost about ${NOW} for ${D} now, so this is the normal price\\.`, (a, n) => `Dit kos nou al ${days(n!)} lank omtrent ${now(a!)}, so dit is die gewone prys.`),
	line(`The price went up from ${P} to ${P} on ${DAY}, ${D} before the special\\.(?: Against the old price you save only ${P}\\.)?`,
		(a, b, d, n, e) => `Die prys het op ${day(d!)} van ${money(a!)} na ${money(b!)} gestyg, ${days(n!)} voor die aanbieding.${e ? ` Teenoor die ou prys spaar jy net ${money(e)}.` : ''}`),
	line(`The usual price was ${P}, so ${NOW} is ${P} more, not less\\.`, (a, b, c) => `Die gewone prys was ${money(a!)}, so ${now(b!)} is ${money(c!)} meer, nie minder nie.`),
	line(`${NOW} is the usual price: it cost that or less on (.+ before)\\.`, (a, s) => `${now(a!)} is die gewone prys: dit het op ${share(s!)} soveel of minder gekos.`),
	line(`It was never sold at ${P} in the ${D} we watched\\. The usual price was ${P}\\.`, (a, n, b) => `Dit is nooit teen ${money(a!)} verkoop in die ${days(n!)} wat ons dit dophou nie. Die gewone prys was ${money(b!)}.`),
	line(`(.+?) sells the same product for ${P} without a special, ${P} less\\.(?: It is ${PCT} under its usual price here\\.)?`,
		(s, a, b, c) => `${s} verkoop dieselfde produk vir ${money(a!)} sonder ’n aanbieding, ${money(b!)} minder.${c ? ` Hier is dit ${pct(c)} onder die gewone prys.` : ''}`),
	line(`We have only ${D} of prices from before this special and need (\\d+) to judge it\\.`, (n, m) => `Ons het net ${days(n!)} se pryse van voor hierdie aanbieding en het ${m} nodig om dit te beoordeel.`),
	line(`It was already at this price when we started watching ${D} ago, so we can't tell yet\\.`, (n) => `Dit was reeds teen hierdie prys toe ons ${days(n!)} gelede begin kyk het, so ons kan nog nie sê nie.`),
	line("It was already on special the first time we saw it, so we can't tell yet\\.", () => 'Daar was reeds ’n aanbieding toe ons dit die eerste keer gesien het, so ons kan nog nie sê nie.'),
	line(`It cost ${P} or more on (.+ before), so ${NOW} is a real ${PCT} saving\\.(?: But the "was ${P}" was never charged while we watched\\.)?`,
		(a, s, b, c, w) => `Dit het op ${share(s!)} ${money(a!)} of meer gekos, so ${now(b!)} is ’n egte besparing van ${pct(c!)}.${w ? ` Maar die “was ${money(w)}” is nooit gevra terwyl ons gekyk het nie.` : ''}`),
	line(`The usual price was ${P}, so you save only ${P} \\(${PCT}\\)\\.`, (a, b, c) => `Die gewone prys was ${money(a!)}, so jy spaar net ${money(b!)} (${pct(c!)}).`),
	// Buy now or wait
	line(`It is dearer than usual now \\(usually ${P}\\), and we have not seen it on special in ${D}\\.`, (a, n) => `Dit is nou duurder as gewoonlik (gewoonlik ${money(a!)}), en ons het in ${days(n!)} geen aanbieding daarvoor gesien nie.`),
	line(`We have not seen it on special in ${D}, so waiting is unlikely to help\\.`, (n) => `Ons het in ${days(n!)} geen aanbieding hiervoor gesien nie, so om te wag, sal waarskynlik nie help nie.`),
	line(`It is on special now at ${P}, about as low as it gets(?: \\(specials come about every ${EVERY}\\))?\\.`, (a, e) => `Die aanbieding is nou ${money(a!)}, omtrent so laag as wat dit gaan${e ? ` (aanbiedings kom omtrent elke ${every(e)})` : ''}.`),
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
