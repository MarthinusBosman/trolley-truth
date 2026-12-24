import { describe, expect, test } from "bun:test";
import { makeLexicon, parseQuery } from "./query.ts";
import { TAXONOMY } from "./taxonomy.ts";
import { choicesFor, isKept, KEPT, OBVIOUS, OFFERED } from "./vague.ts";

const lex = makeLexicon(TAXONOMY, ["Clover", "Koo"]);
/** With plenty of everything on the shelves, unless a test says otherwise. */
const ask = (text: string, sold: (kind: string) => number = () => 50) => choicesFor(text, parseQuery(text, lex), sold)?.map((c) => c.id) ?? null;

describe("common words that cover quite different things", () => {
  test("in English and Afrikaans, with the same choices", () => {
    for (const [en, af] of [["fruit", "vrugte"], ["vegetables", "groente"], ["meat", "vleis"], ["braai meat", "braaivleis"], ["snacks", "peuselhappies"], ["cleaning stuff", "skoonmaakgoed"], ["toiletries", "toiletware"], ["lunchbox things", "kosblikgoed"], ["something sweet", "iets soets"], ["cooldrink", "koeldrank"], ["baby stuff", "babagoed"]] as const) {
      expect(ask(en), en).not.toBeNull(); expect(ask(af), af).toEqual(ask(en));
    }
  });
  test("however it is written", () => {
    for (const w of ["Fruit", "some fruit", "fruit x3", "3 x fruit", "fruit 2kg", "fruit, 2 kg", "'n paar vrugte", "vegtables", "veggies", "2 packets snacks", "cleaning products", "baby things", "fruit for the kids", "a bag of sweets"]) expect(ask(w), w).not.toBeNull();
  });
  test("a word more makes it something else", () => {
    for (const w of ["fruit juice", "dried fruit", "fruit salad", "baby food", "baby bottle", "packet soup", "meat pie", "chicken 8 piece", "snack bags", "lunch box", "spice for chicken", "braai spice", "sweet potatoes"]) expect(ask(w), w).toBeNull();
  });
});

describe("the rule for the other words", () => {
  test("three or more kinds that shops really sell are a question, the biggest first", () => {
    expect(ask("chicken", (k) => (k === "chicken-breast" ? 90 : 50))![0]).toBe("chicken-breast");
    expect(ask("pork")!.length).toBeGreaterThan(2);
  });
  test("kinds with hardly a product do not count", () => expect(ask("berries", (k) => (k === "strawberries" || k === "blueberries" ? 30 : 2))).toBeNull());
  test("a brand, a cut or another word is an answer already", () => { for (const w of ["clover milk", "chicken breasts", "pork chops", "lean mince"]) expect(ask(w), w).toBeNull(); });
  test("one obvious everyday meaning just works", () => {
    for (const w of ["milk", "melk", "bread", "brood", "rice", "rys", "eggs", "sugar", "cheese", "kaas", "tea", "tee", "coffee", "koffie", "butter", "cream", "chips", "chocolate", "mince", "steak", "wors", "tinned fish", "juice", "water", "soap"]) expect(ask(w), w).toBeNull();
  });
});

test("only kinds that are sold are offered, and one is no choice", () => {
  expect(ask("fruit", (k) => (k === "apples" || k === "pears" ? 9 : 0))).toEqual(["apples", "pears"]);
  expect(ask("fruit", (k) => (k === "apples" ? 9 : 0))).toBeNull();
});
test("every choice is a real kind, and never a question itself", () => {
  for (const { id, type, attrs } of OFFERED) {
    const t = TAXONOMY.find((x) => x.slug === type); expect(t, id).toBeDefined();
    for (const [k, v] of Object.entries(attrs)) expect(t!.attrs[k]?.values, id).toContain(v);
    if (!Object.keys(attrs).length) expect(ask(t!.name), t!.name).toBeNull();
  }
  for (const slug of OBVIOUS) expect(TAXONOMY.some((t) => t.slug === slug), slug).toBe(true);
});
test("the name of a kind is an answer (only nuts are too different)", () => expect(TAXONOMY.filter((t) => ask(t.name)).map((t) => t.slug)).toEqual(["nuts"]));
test("kept as a note", () => { expect(isKept({ ...KEPT })).toBe(true); expect(isKept({})).toBe(false); expect(isKept({ note: "x" })).toBe(false); });
