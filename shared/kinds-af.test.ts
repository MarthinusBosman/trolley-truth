/** The Afrikaans names that the site shows for its kinds and things must also work in the search box: a name one can read is a name one will type. */
import { expect, test } from "bun:test";
import { kinds } from "../web/src/lib/i18n/kinds.af.ts";
import { makeLexicon, parseQuery } from "./query.ts";
import { TAXONOMY } from "./taxonomy.ts";

const lex = makeLexicon(TAXONOMY);
test("every thing the site names in Afrikaans is found under its own kind", () => {
  const things = Object.entries(kinds.things as Record<string, Record<string, string>>), ELSEWHERE = new Set(["fyn gemmer", "fyn brandrissie"]); // the ground spice, and chilli paste among the sauces
  // A lint roller stands under two kinds.
  const homes = (name: string) => things.filter(([, l]) => Object.values(l).includes(name)).map(([slug]) => slug);
  const wrong = things.flatMap(([slug, l]) => Object.values(l).filter((name) => !ELSEWHERE.has(name) && !homes(name).some((h) => parseQuery(name, lex).types.includes(h))).map((name) => `${name}: ${slug}`));
  expect(wrong).toEqual([]);
});
/** Parts of a longer name that say nothing by themselves ("Vars" in "Vars en gerookte wors"), and headings nobody types. */
const PART = new Set("Suiwelmengsel;Vars;Wild;een soort;sakkies;Klaargemaakte etes;spesiale brode;bakbenodigdhede;graanbykosse;resepmengsels;beslag;vulsel;gesondheidsbestanddele;soesjibenodigdhede;Asiatiese souse;vette;Meerdoelige geurmiddels;ander tafelsouse;Tradisionele middels;smeermiddels;maskers;Toetse;monitors;stutte;D;B;E;slaap;toebehore;vormpies;partytjiegoed;doekies;koppies;Inkontinensieprodukte;poeier;inpropmiddels;inproptoestelle;absorbeerders;beddens;Speelgoed;Ander vars vrugte;Gesnyde vrugte;eierprodukte;sagte sitrus;soppakke;smeersouse;skoonheidsbykomstighede;naelgereedskap;wasgoedhulpmiddels;klein troeteldiere;mis-sakkies;verslanking;graandrankies;koudinge".split(";"));
test("every kind the site names in Afrikaans is understood", () => {
  const wrong = Object.entries(kinds.types).flatMap(([slug, name]) => name.split(/, | en /).filter((p) => !/-$|^-/.test(p) && !PART.has(p) && !parseQuery(p, lex).types.length).map((p) => `${p}: ${slug}`));
  expect(wrong).toEqual([]);
});
