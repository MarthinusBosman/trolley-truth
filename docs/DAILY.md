# The daily job

One command does the whole day: `bun pipeline/daily.ts --deploy`. It is made to run while nobody watches. The rule behind everything: **the
site keeps its last good version until a better one has been proved**.

| Step | What it does | When it fails |
|---|---|---|
| ready | enough disk, the clock is right, the database is whole | puts the last safe copy of the database back, or stops |
| crawl | reads the stores whose turn it is, at most 165 minutes | the day goes on with the prices we have |
| backup | copies the database out of the repository, unpacks the copy and checks it | the day goes on, with a note |
| classify, match | reads new names, puts equal products together | once more without Haiku, by the rules alone; then stops |
| export, check | writes the new data in a folder of its own and compares it with the last | stops |
| build | builds the site and checks that it is whole | puts the old site back and stops |
| copy | a small history file in `work/backup` | the day goes on, with a note |
| deploy | the upload, tried three times | the next step finds out what it means |
| live | reads our own public site: is it really today's version, to the byte? | says what the site shows; a broken version is replaced by the last good one |
| keep | keeps this version for going back to | the day goes on, with a note |

Every step has a time limit, and the whole day has one of 4.5 hours.

## What happened?
`work/daily/last.txt` is one plain message. It is written before every step as "STOPPED while ...", so it is also right after a power cut.
Messages that need a look have `STOPPED`, `Note:` or `Not read lately` in them. Numbers and times are in `work/daily/<day>.txt`, everything else in
`work/logs/daily-<day>.log`. The site's `data/meta.json` has a public line in `status`: `{ "ok": true, "text": "24 December: we read ..." }`.
The website says the same in the shopper's language, from the same facts per store: `lastDay`, and `missed` when the last visit brought no prices or only a
part of the list (`shared/fresh.ts`). Up to four days without a visit is normal and shows nothing but the date.

## When the AI model is switched off
Makers switch their models off after a year or two. Then every question is refused, the day goes on by the rules alone and the message says
`Note: the AI model "..." is refused`. Put the new name in `pipeline/llm/haiku.py` (one line, `MODEL`). Everything read before stays: answers are kept by title and not by
model, so the first day with another model asks only the names that were new since the old one stopped. Try the new one on the gold titles first (docs/MATCHING.md).

Only a 404 from the maker that names the model counts as switched off. A full limit, an expired login, an error page or an empty answer gives `Note: Haiku did not answer`; when less than
half of the new names were read, `Note: Haiku read only 3 of 25 new product names`. Names that were not read are asked again on the next day. If the first of these comes back day after
day, look at the login. `haiku.py` numbers its answers (`n`), so a stray line in between can't give an answer to the wrong question.

## When specials end
Which stores are read on a day is planned anew every morning from the database (`pipeline/turns.ts`, rules in docs/STORES.md). The log says why a store is left
alone: `clicks left alone: not its turn: planned for 2026-12-29, when 2834 specials have ended`.

A special that ended after our last visit has no price we can vouch for. The product stays on the site and says so ("Special ended on 28 Dec, new price not
seen yet"), but it never counts as the cheapest. What ended was often only a card price or a multi-buy; then the normal price stands next to it, because
we saw it. The price a store crosses out is never shown as the normal one.

The phone does this by itself, also when this job fails: the index holds the last day of every special (`IndexPrice` in `shared/types.ts`), `meals.json` holds
`ends` and what takes the place of an ended pack (`later`, seven days ahead). Today is the day in South Africa, never earlier than the day of the files. When the phone
names another day than the files, the app looks at the time our own site gives with a small file (`setClock` in `web/src/lib/data.svelte.ts`).
`basket.json` has `later` too. When a store lists one product twice and the cheaper one is a special, the index also holds the price that takes over (`next`).

Pages made in advance (`/prices`, `/compare`, `/recipes` and the Afrikaans ones) have no app. They say until when a special holds, and what they say after that is in the
page as well, in a `<template data-from="2026-12-28">`, worked out by the same search engine for two weeks ahead (`web/src/lib/later.ts`, `pages/Turning.svelte`).
`web/static/theme.js` puts it in place on that day. A price in a title or a link preview has its last day next to it, or is left out. The front page holds the days ahead
for its everyday prices in the same way.

## Safe copies of the database
In `TT_SAFE_DIR`, or else `~/.local/share/trolley-truth/<name of the repository folder>`: the last 14 days and the first of every month for a year. A copy only counts after it was
unpacked and every table was counted. A database that has lost prices never replaces a good copy.
```
bun pipeline/daily-backup.ts --list            which copies there are
bun pipeline/daily-backup.ts --test            unpack and check the newest, change nothing
bun pipeline/daily-backup.ts --restore [day]   put one back; the present database is moved to work/damaged, not deleted
```
The copies are on the same computer. Copy that folder to another disk now and then.

## Going back to an earlier version of the site
The last 7 versions that were online and good are kept next to the copies.
```
bun pipeline/daily-site.ts --list
bun pipeline/daily-site.ts --rollback [name]   puts it online (needs TT_DEPLOY_CMD) and holds the site there
bun pipeline/daily-site.ts --release           the next daily run publishes again
```
While the site is on hold the job goes on collecting prices, so no history is lost.

## When the job says the new data looks wrong
The check stops when a store lost 40% of its products, products or matches fell by a third or more, 2% of the prices are three times higher or
lower, or products lost the start of their history. If the change is right (a store was dropped, the matching rules changed), run
`bun pipeline/daily.ts --no-crawl --deploy --accept` once.

## Settings
`TT_DEPLOY_CMD` the upload · `TT_SITE_URL` the public address (default: `TT_PAGES_PROJECT` on Cloudflare Pages) · `TT_SAFE_DIR` · `TT_MIN_FREE_MB` (default 1500) ·
`TT_HEAVY_LOCK` a file that heavy jobs on this computer take turns with (waits at most half an hour) · `TT_LLM_CMD` the program that asks Haiku · `TT_LLM_MODEL` another model than the one
named in `pipeline/llm/haiku.py`.

## Trying to break it
`TT_ATTACK=all bun test pipeline/daily-attack.test.ts` runs the real job on invented stores in a folder of its own and pulls the plug at every step, fills the disk,
damages the database, changes the clock and lets the stores send nonsense. `daily-days.test.ts` runs two months of days and compares everything the
site shows with the true prices. `bun scripts/simulate.ts 60` shows how the files grow, on a copy of the real database. None of them can reach a store.
