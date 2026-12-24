/** Every recipe has a link-preview picture in both languages, and it still says what the recipe says. */
import { expect, test } from "bun:test";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { recipePicture } from "../../web/src/lib/meals/address.ts";
import { pictureNote, pictureText } from "../../web/src/lib/meals/picture.ts";
import { RECIPES } from "./recipes/index.ts";

const OG = join(import.meta.dir, "../../web/static/og");
test("pictures are there, up to date, and small enough for WhatsApp (300 KB)", () => {
  const old: string[] = [], names = new Set<string>();
  for (const r of RECIPES) for (const lang of ["en", "af"] as const) {
    const name = `${recipePicture(r.id, lang)}.png`, file = join(OG, name);
    names.add(name);
    const png = existsSync(file) ? readFileSync(file) : null;
    if (!png?.includes(Buffer.from(pictureNote(pictureText(r, lang)), "utf8"))) old.push(name);
    else { expect([png.readUInt32BE(16), png.readUInt32BE(20)], name).toEqual([1200, 630]); expect(png.length, name).toBeLessThan(300_000); }
  }
  expect(old, "run: cd web && bun scripts/og-recipes.ts").toEqual([]);
  expect(readdirSync(join(OG, "r")).filter((f) => !names.has(`r/${f}`)), "pictures of recipes that are gone").toEqual([]);
});
