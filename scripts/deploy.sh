#!/bin/sh
# Puts web/build online (Cloudflare Pages, free). Needs CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID, or a file with
# them in TT_CF_ENV. Refuses demo data and a build without real prices.
set -eu
cd "$(dirname "$0")/.."
[ -n "${TT_CF_ENV:-}" ] && { set -a; . "$TT_CF_ENV"; set +a; }
grep -q '"items":' web/build/data/meta.json || { echo "No data in web/build"; exit 1; }
if grep -qi 'demo\|invented' web/build/data/meta.json; then echo "web/build holds demo data, not deploying"; exit 1; fi
exec bunx wrangler@4 pages deploy web/build --project-name "${TT_PAGES_PROJECT:-trolleytruth}" --branch main --commit-dirty=true
