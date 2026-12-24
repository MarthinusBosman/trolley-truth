import { expect, test } from "bun:test";
import { fold, foldAll } from "./words.ts";

test("plurals and spellings fold to one word, also words that do not end on s or e", () => {
  expect(["tomatoes", "cookie", "cookies", "berries", "matches", "peas", "swiss", "apples", "cheese", "veg", "chilli", "chili", "leaves", "tom", "smarties", "2s", "citrus"].map(fold))
    .toEqual(["tomato", "cooky", "cooky", "berry", "match", "pea", "swiss", "apple", "cheese", "vegetable", "chilli", "chilli", "leaf", "tomato", "smarties", "2s", "citrus"]);
});
test("names that every object has are only words", () => { expect(foldAll("constructor toString valueOf")).toEqual(["constructor", "tostring", "valueof"]); });
