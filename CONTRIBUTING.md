# Helping out

## A wrong price, size or match
Open the product on [the site](https://trolleytruth.pages.dev) and tap **Report a mistake**. It opens a GitHub issue with the product, what we read it as and
every price filled in; you only say what is wrong. GitHub needs a free account, and issues are public, so leave out anything private.

A price can be a few days old: look at the "seen" date first. Branches can differ from the store's website too, and we can't see that.

**You run one of these stores?** Open an issue to have your shop removed or something corrected.

## Changing the code
[README.md](README.md) shows how to run it with invented prices. You never need store data, and please don't run `pipeline/crawl.ts`: every visit is a load
on a shop's website, and one careful visit every three days is what we allow ourselves.

| You want to change | Look in | And run |
|---|---|---|
| what a word finds | `shared/search-words.ts`, `shared/taxonomy/more-words.ts` (with a source in `more-words.sources.md`) | `bun test shared` |
| what kind a product is | `shared/taxonomy/`, `pipeline/facts/` | `bun pipeline/gold/score.ts titles-1.json titles-2.json titles-3.json --errors` |
| which products are the same | `pipeline/match/`, [docs/MATCHING.md](docs/MATCHING.md) | `bun pipeline/gold/score-pairs.ts pairs-1.json pairs-2.json --errors` |
| when a special is real | `shared/truth.ts`, [docs/TRUTH.md](docs/TRUTH.md) | `bun test shared/truth.test.ts` |
| a text or a language | [web/src/lib/i18n/README.md](web/src/lib/i18n/README.md) | `bun run check` |
| a page | `web/src/routes/`, `web/src/lib/` | `bun run --cwd web test:e2e` (builds with the demo; needs Chromium) |

Before a pull request: `bun test shared pipeline`, `bun test ./web/tests/unit`, `bun run check`, `bun run lint`, `bun run build`.

What we hold on to:
- A wrong comparison is worse than a missing one. When it is unclear, leave it out of "cheapest".
- Never say a special is a real saving, or none, without the prices to show it, and never say why a store did something.
- Nothing about the visitor leaves the browser: no trackers, no cookies, nothing loaded from another site.
- No store logos or product photos. No secrets, personal data or private paths in the repository.
- New logic comes with a test that fails without it. Don't loosen a check to get past it.
- Plain words on the screen, in English and in Afrikaans.

The code is AGPL-3.0; what you send in comes under the same licence.
