import { expect, test } from "bun:test";
import { oddOne } from "./odd.ts";
test("neighbours are named, unless they were asked for", () => {
  expect(oddOne("beef-stew", "Beef Bones Avg 1 kg", "stewing beef")).toBe("bones"); expect(oddOne("beef-stew", "Beef Bones Avg 1 kg", "beef bones")).toBeNull();
  expect(oddOne("beef-stew", "PnP Beef Stew Bone-In", "stewing beef")).toBeNull();
  expect(oddOne("boerewors", "Eskort Braaiwors 2.5kg", "boerewors")).not.toBeNull(); expect(oddOne("boerewors", "Eskort Braaiwors 2.5kg", "wors")).toBeNull(); expect(oddOne("boerewors", "Pork Boerewors 1kg", "boerewors")).toBeNull();
  expect(oddOne("juice", "Henties 10% Orange Juice Drink 1.5L", "orange juice")).not.toBeNull(); expect(oddOne("juice", "Darling Orange Flavoured 100% Fruit Juice 3L", "orange juice")).toBeNull();
  expect(oddOne("cola", "Coca-Cola Zero Sugar 2L", "coke 2l")).not.toBeNull(); expect(oddOne("cola", "Coca-Cola Zero Sugar 2L", "coke zero")).toBeNull(); expect(oddOne("cola", "Coca-Cola Original Taste Less Sugar 1.5L", "coke")).toBeNull();
  expect(oddOne("yoghurt", "Dewfresh FunYo Dairy Snack 2kg", "yoghurt")).not.toBeNull(); expect(oddOne(null, "x")).toBeNull();
});
