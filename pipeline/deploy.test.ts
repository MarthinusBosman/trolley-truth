/** scripts/deploy.sh with a false `bunx`: what may go online and what may not. Nothing is sent anywhere. */
import { afterAll, expect, test } from "bun:test";
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const dir = mkdtempSync(join(tmpdir(), "tt-deploy-")), sent = join(dir, "sent");
afterAll(() => rmSync(dir, { recursive: true, force: true }));
mkdirSync(join(dir, "scripts")); mkdirSync(join(dir, "bin")); cpSync(join(import.meta.dir, "../scripts/deploy.sh"), join(dir, "scripts/deploy.sh"));
writeFileSync(join(dir, "bin/bunx"), `#!/bin/sh\necho "$@" > ${sent}\n`); chmodSync(join(dir, "bin/bunx"), 0o755);

function deploy(site: { meta?: string; page: string; prices?: boolean }): boolean {
  const web = join(dir, "web/build"); rmSync(web, { recursive: true, force: true }); rmSync(sent, { force: true }); mkdirSync(join(web, "data"), { recursive: true });
  writeFileSync(join(web, "data/meta.json"), site.meta ?? '{"builtAt":"2027-01-08T04:00:00.000Z","stores":[{"items":5}]}'); writeFileSync(join(web, "index.html"), site.page);
  if (site.prices) writeFileSync(join(web, "prices.html"), "x");
  const r = Bun.spawnSync(["sh", "scripts/deploy.sh"], { cwd: dir, env: { PATH: `${join(dir, "bin")}:${process.env.PATH}` }, stdout: "ignore", stderr: "ignore" });
  expect(r.exitCode === 0).toBe(existsSync(sent));
  return r.exitCode === 0;
}
const of = (at: string) => `<html><meta name="prices-of" content="${at}"></html>`;
test("pages and prices that belong together go online", () => { expect(deploy({ page: of("2027-01-08T04:00:00.000Z"), prices: true })).toBe(true); });
test("pages made from other prices do not, and neither do pages that don't say", () => {
  expect(deploy({ page: of("2026-01-01T00:00:00.000Z"), prices: true })).toBe(false); expect(deploy({ page: of("2026-01-01T00:00:00.000Z") })).toBe(false); expect(deploy({ page: "<html></html>", prices: true })).toBe(false);
  expect(deploy({ meta: '{"builtAt":"2027-01-08T04:00:00.000Z","note":"DEMO","stores":[{"items":5}]}', page: of("2027-01-08T04:00:00.000Z") })).toBe(false);
});
test("a version from before the pages held prices can still be put back", () => { expect(deploy({ page: "<html></html>" })).toBe(true); });
