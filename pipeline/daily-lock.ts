/**
 * One run at a time. The lock is a lock of the operating system on a small file (through SQLite), so it is gone the moment its
 * owner is, however it ended: nothing is left behind after a power cut, and an old process number can't be mistaken for a run.
 */
import { Database } from "bun:sqlite";
import { mkdirSync, rmSync, statSync } from "node:fs";
import { dirname } from "node:path";

/** Returns how to let go, or null when another run is busy. */
export function takeLock(file: string): (() => void) | null {
  mkdirSync(dirname(file), { recursive: true });
  const take = () => {
    const db = new Database(file, { create: true });
    try { db.exec("PRAGMA busy_timeout = 0; PRAGMA journal_mode = MEMORY; BEGIN EXCLUSIVE"); } catch (e) { db.close(); throw e; }
    return () => { try { db.exec("ROLLBACK"); } catch { /* it was never begun */ } db.close(); };
  };
  try { return take(); } catch (e) {
    const code = (e as { code?: string }).code ?? "";
    if (/BUSY|LOCKED/.test(code)) return null;
    // An older version of this program wrote its process number here. Nobody holds such a file.
    if (code !== "SQLITE_NOTADB" || statSync(file).size > 100) throw e;
    rmSync(file, { force: true });
    try { return take(); } catch (e2) { if (/BUSY|LOCKED/.test((e2 as { code?: string }).code ?? "")) return null; throw e2; }
  }
}
