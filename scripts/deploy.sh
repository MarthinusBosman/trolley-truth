#!/bin/sh
# Puts web/build online (Cloudflare Pages, free). Needs CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID, or a file with
# them in TT_CF_ENV. Refuses demo data and a build without real prices.
set -eu
cd "$(dirname "$0")/.."
[ -n "${TT_CF_ENV:-}" ] && { set -a; . "$TT_CF_ENV"; set +a; }
grep -q '"items":' web/build/data/meta.json || { echo "No data in web/build"; exit 1; }
if grep -qi 'demo\|invented' web/build/data/meta.json; then echo "web/build holds demo data, not deploying"; exit 1; fi
# Prices also stand in the pages themselves. The browser tests build those from demo data next to the real files: then the two do not belong together.
made=$(sed -n 's/.*"builtAt":"\([^"]*\)".*/\1/p' web/build/data/meta.json)
# A version from before the pages held prices (it has no page /prices) has nothing to compare: going back to it must stay possible.
{ [ -n "$made" ] && grep -qF "name=\"prices-of\" content=\"$made\"" web/build/index.html; } || { [ ! -e web/build/prices.html ] && ! grep -q 'name="prices-of"' web/build/index.html; } || { echo "The pages in web/build were not made from the prices next to them (browser tests do that). Run: bun run build"; exit 1; }
exec bunx wrangler@4 pages deploy web/build --project-name "${TT_PAGES_PROJECT:-trolleytruth}" --branch main --commit-dirty=true
