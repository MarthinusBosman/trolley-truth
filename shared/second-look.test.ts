/** What 120 new searches of 29 December 2026 showed. The first ones all failed on the code they were written against. */
import { expect, test } from "bun:test";
import { oddOne } from "./odd.ts";
import { makeLexicon, parseQuery } from "./query.ts";
import { TAXONOMY } from "./taxonomy.ts";

const lex = makeLexicon(TAXONOMY, ["Kinder", "Clicks"], new Map([["sink", 5], ["rape", 4]])), read = (q: string) => parseQuery(q, lex);
test("an Afrikaans word that is another word in English is only read as Afrikaans when it stands alone", () => {
  expect(read("sink").types).toEqual(["minerals"]); expect(read("sink tablette").types).toEqual(["minerals"]);
  for (const q of ["sink strainer", "kitchen sink cleaner"]) expect(read(q).types).not.toContain("minerals");
  expect(read("rape").types).toEqual(["radish"]); expect(read("rape seed oil").types).not.toContain("radish");
});
test("kinder is children, except on Kinder chocolate", () => {
  expect(read("kinder tandepasta")).toMatchObject({ types: ["toothpaste"], brand: null }); expect(read("kinder tandepasta").attrs).toEqual(read("kids toothpaste").attrs); expect(read("kinder tandepasta").attrs).not.toEqual({});
  expect(read("kinder bueno").brand).toBe("Kinder");
});
test("what a thing comes in says nothing in Afrikaans either", () => { for (const q of ["suurlemoene per sak", "sak suurlemoene"]) expect(read(q)).toMatchObject({ types: ["lemons"], left: [] }); });
test("words that describe", () => {
  expect(read("tandeborsel sag").left).toEqual(["soft"]); expect(read("pittige blatjang").left).toEqual(["hot"]); expect(read("matige kerriepoeier").left).toEqual(["medium"]);
  expect(read("hoenderborsies sonder vel").left).toEqual(["skinless"]); expect(read("sjampoe vir droe hare").types).toEqual(["shampoo"]);
  expect(read("gekondenseerde melk 385g").types).toEqual(["milk-condensed"]); expect(read("swartpeper").attrs).toEqual(read("black pepper").attrs);
});
test("fruit by the litre is juice", () => {
  for (const q of ["mango 1l", "orange 2l"]) expect(read(q)).toMatchObject({ types: ["juice"], text: q });
  expect(read("mango").types).toEqual(["mangoes"]); expect(read("potatoes 2kg").types).toEqual(["potatoes"]);
});
test("a cover is no ironing board, stick-on nails are no glue", () => {
  expect(oddOne("laundry-tools", "Tevo Rapid Ironing Board Cover", "strykplank")).toBeTruthy(); expect(oddOne("laundry-tools", "Tevo Rapid Ironing Board Cover", "ironing board cover")).toBeNull();
  expect(oddOne("nail-care", "W7 Jet Black Glue-On Glamorous Nails", "nail glue")).toBeTruthy(); expect(oddOne("nail-care", "W7 Jet Black Glue-On Glamorous Nails", "stick on nails")).toBeNull();
});
