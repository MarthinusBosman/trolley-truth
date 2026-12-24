/** The answers worked out by hand (history-cases.ts) against the code, and every sentence also in Afrikaans. */
import { expect, test } from "bun:test";
import { known } from "../web/src/lib/i18n/evidence.af.ts";
import { CASES, on } from "./history-cases.ts";
import { checkSpecial } from "./truth.ts";

for (const c of CASES) test(c.name, () => {
  const t = checkSpecial({ points: c.points, seen: on(c.seen), ...c.x });
  expect(`${t.verdict}: ${t.why}`).toStartWith(`${c.want}: `);
  if (c.usual !== undefined) expect(t.usual).toBe(c.usual);
  if (c.says) expect(t.why).toMatch(c.says);
  if (c.never) expect(t.why).not.toMatch(c.never);
  expect(known(t.why)).not.toBeNull();
});
