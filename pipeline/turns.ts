/**
 * Whose turn is it? Every store is read in full once every three days, two stores a day, so no store gets more than a
 * small, slow visit twice a week or so. Checkers and Shoprite share servers and never come on the same day.
 */
import type { Database } from "bun:sqlite";
import { dayNum, daysBetween } from "../shared/format.ts";
import { lastRun } from "./db.ts";

export const READ_EVERY_DAYS = 3;
/** Prices older than this are marked as old on the site: one missed turn plus the day it is made up. */
export const STALE_AFTER_DAYS = 4;
/** A store that blocked us or was overloaded is left alone this long. */
export const REST_DAYS = 7;
const TURN: Record<string, number> = { pnp: 0, clicks: 0, checkers: 1, dischem: 1, shoprite: 2, woolworths: 2, "wellness-warehouse": 2 };
const START = dayNum("2026-12-24");

/** Why a store is not read on `day`, or null when it is its turn. A run of today that was cut off may always go on. */
export function notDue(db: Database, store: string, day: string): string | null {
  const now = lastRun(db, store);
  if (now?.day === day) return now.status === "complete" ? "read today already" : /refused/i.test(now.error ?? "") ? "refused today" : null;
  const tried = lastRun(db, store, undefined, day), full = lastRun(db, store, "complete", day);
  if (tried && /refused/i.test(tried.error ?? "") && daysBetween(tried.day, day) < REST_DAYS) return `resting until ${REST_DAYS} days after ${tried.day}: it refused`;
  const age = full ? daysBetween(full.day, day) : Infinity, turn = (((dayNum(day) - START) % READ_EVERY_DAYS) + READ_EVERY_DAYS) % READ_EVERY_DAYS;
  if (turn === (TURN[store] ?? 0)) return age >= READ_EVERY_DAYS - 1 ? null : `read ${full!.day}`;
  // A missed turn (computer off, half a run) is made up, but never by trying day after day, unless we never got through at all.
  return age > READ_EVERY_DAYS && (!tried || !tried.pages || daysBetween(tried.day, day) >= 2) ? null : "not its turn";
}
