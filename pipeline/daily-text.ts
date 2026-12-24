/** The words of the daily job: one or two plain sentences that a person can read on a phone, and one public line for the site. */
import { daysBetween } from "../shared/format.ts";
import type { Meta } from "../shared/types.ts";
import { STALE_AFTER_DAYS } from "./turns.ts";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
/** "2026-12-24" -> "24 December". */
export const longDay = (d: string): string => { const m = /^\d{4}-(\d\d)-(\d\d)$/.exec(d); return m ? `${Number(m[2])} ${MONTHS[Number(m[1]) - 1]}` : d; };
const and = (l: string[]) => (l.length < 2 ? l.join("") : `${l.slice(0, -1).join(", ")} and ${l.at(-1)}`);

const DOING: Record<string, string> = {
  ready: "getting ready", crawl: "reading the stores", backup: "making a safe copy", classify: "reading the product names", match: "comparing the products", export: "writing the new prices",
  check: "checking the new prices", build: "building the site", copy: "making a safe copy", deploy: "putting the site online", live: "putting the site online", keep: "keeping this version",
};

/** Why a step failed, without the language of programs. The log has the rest. */
export function why(r: { code: number; output: string; timedOut: boolean }, minutes: number, day: string): string {
  const said = /^STOP (.+)$/m.exec(r.output)?.[1];
  if (said) return said;
  if (r.timedOut) return `it took longer than ${minutes} minutes`;
  if (/ENOSPC|no space left|SQLITE_FULL|disk is (?:too )?full|disk quota/i.test(r.output)) return "the disk is full";
  if (/SQLITE_CORRUPT|SQLITE_NOTADB|malformed|file is not a database/i.test(r.output)) return "the price database is damaged; the next run puts the last copy back";
  if (r.code === 137 || /out of memory/i.test(r.output)) return "there was not enough memory";
  return `something went wrong, see work/logs/daily-${day}.log`;
}

export interface Ended {
  day: string; notes: string[]; out: Map<string, string>;
  /** `cut`: what would be true if the computer went off now. `back`: the version that was put back online, or "no". */
  stopped: { step: string; why: string; cut?: boolean; back?: string } | null;
  shown: string | null; /** What the public site really shows, when we looked. */ online: string | null; deploys: boolean;
}
export function sentence(x: Ended): string {
  const old = x.shown ? `the prices of ${longDay(x.shown)}` : "the earlier prices", head = `Trolley Truth ${x.day}: `, parts: string[] = [];
  if (x.stopped) {
    const { step, why: reason, cut, back } = x.stopped, sent = step === "deploy" || step === "live" || step === "keep";
    parts.push(`${head}STOPPED while ${DOING[step] ?? step}: ${reason}.`);
    if (back && back !== "no") parts.push(`The version of ${longDay(back)} was put back online.`);
    else if (back) parts.push("The last good version could NOT be put back: please look at the site today.");
    else if (cut && sent) parts.push(`The site shows today's prices or ${old}, never half of each.`);
    else if (sent && x.online) parts.push(`The site still shows the prices of ${longDay(x.online)}.`);
    else if (sent) parts.push("The site itself could not be reached to see what it shows.");
    else parts.push(`The site keeps ${old}.`);
  } else parts.push(`${head}done.${x.deploys ? " The site shows today's version." : ""}`);
  const stale = [...(x.out.get("check") ?? "").matchAll(/^ {2}(.+?): .*last read (\S+) \(STALE\)/gm)].map((m) => `${m[1]} (${m[2] === "never" ? "never" : `last on ${longDay(m[2]!)}`})`);
  if (stale.length) parts.push(`Not read lately: ${stale.join(", ")}.`);
  if (x.notes.length && !x.stopped?.cut) parts.push(`Note: ${[...new Set(x.notes)].join("; ")}.`);
  return parts.join(" ").replace(/\s+/g, " ");
}

/** For everyone who uses the site. */
export function statusOf(m: Meta): { ok: boolean; text: string } {
  const today = m.stores.filter((s) => s.lastDay === m.day).map((s) => s.name), late = m.stores.filter((s) => !s.lastDay || daysBetween(s.lastDay, m.day) > STALE_AFTER_DAYS);
  const short = m.stores.filter((s) => s.missed?.got === "part" && s.missed.day === m.day).map((s) => s.name);
  const fresh = today.length ? `${longDay(m.day)}: we read ${and(today)}.` : `${longDay(m.day)}: no store was read.`;
  return {
    ok: !late.length,
    text: `${fresh}${short.length ? ` Some products were missing at ${and(short)}.` : ""} ${late.length ? `Older than they should be: ${and(late.map((s) => `${s.name} (${s.lastDay ? longDay(s.lastDay) : "never read"})`))}.` : `Every store was read in the last ${STALE_AFTER_DAYS} days.`}`,
  };
}
