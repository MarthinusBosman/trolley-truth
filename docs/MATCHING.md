# How products are read and matched

Shops write titles in their own way. Before prices can be compared, each title is turned into facts, and items that are the same product are put together. A wrong comparison is worse than a missing one, so when something is unclear we leave it out.

## The steps

1. **Kinds** (`shared/taxonomy.ts`, `shared/taxonomy/`): 478 kinds of grocery, each with an aisle, a unit (ml, g or each), the names people use (English, Afrikaans, brand names that became words) and attributes such as fat, ply or nappy size. `kindKey` gives the "same kind" key: the kind plus its key attributes. Mixed families (`loose`) are never offered as each other's cheaper swap.
2. **Size** (`shared/size.ts`): reads `6 x 200ml`, `2 x 1L + 500ml free`, `18s`, `2 Ply 9 Pack`, `per kg`. The title decides. Haiku may only choose between sizes the title allows. An unclear size stays empty.
3. **Facts** (`pipeline/facts/`, `bun pipeline/classify.ts`): rules read every title; Claude Haiku reads each new title once. If they disagree, Haiku looks again at a short list of choices with explanations. Answers outside the taxonomy are refused. Haiku may not fill in fat, ply, stage and similar facts that the title does not state.
4. **Same product** (`pipeline/match/`, `bun pipeline/match.ts`): see below.
5. **Search** (`shared/query.ts`): `parseQuery` and `rank`, small enough for the browser. Words only search needs are in `shared/search-words.ts`; extra names for kinds (translations, slang) are in `shared/taxonomy/more-words.ts`, which the title reader never sees.
6. **Not quite it** (`shared/odd.ts`): bones for "stewing beef", a dairy snack for "yoghurt", after-sun for "sunscreen", a juice drink for "orange juice". They are shown with a note, but never win and never land on a list, unless they were asked for.

Without `TT_LLM_CMD` everything runs on rules alone: kinds are then right for about 81 to 86 of 100 titles instead of 97 to 99.

## When are two items the same product?

- Never when one is a house brand of another shop (Checkers and Shoprite share theirs, by barcode only), when the sizes differ, or when the brands differ.
- An equal barcode joins them if the sizes agree. Some shops reuse a barcode for different things, so a barcode alone is not trusted.
- Otherwise every word that only one title has must be explained by the kind, an agreed attribute or a filler word. If not, Haiku gives a second opinion, and "unsure" counts as no.
- Items without the same barcode whose prices are more than 2.5 times apart are never joined. They were nearly always one can against a tray with the same title.
- Two titles with different barcodes and prices more than 1.4 times apart are two products; so are a can and a bottle.
- A group never holds two different listings of one shop.
- **Sizes are checked against each other** (`pipeline/match/sizes.ts`). One barcode with two sizes at about one price: the title that stands alone is wrong. The same words and size at three times the price: that is a tray, and its size is left open. "6 x 100g" for the price of one 100 g box is one box.
- Product ids stay the same from day to day (`keepIds`).

## How good is it?

Measured on 23 December 2026 with six shops. Labels were made by reading titles, before looking at the engine's answer. Set 3 and pair set 2 were drawn last and are the fairest measure.

| Set | Result | Target |
|---|---|---|
| Titles 3 (200): kind | 98.5% at first sight, 99.0% after one fix and one corrected label | 96% |
| Titles 3: size | 98.8% at first sight, 99.4% after the fix | 99% |
| Titles 1 and 2 (400, used for tuning): kind | 96.5% | |
| Titles 1 and 2: size | 100% of 347 | |
| Pairs 2 (170): precision | 100% of 51 joined | 98% |
| Pairs 2: recall | 80% of 64 | |
| Pairs 1 (180): precision, recall | 98.2% of 56, 80% of 69 | 98% |
| Searches (96, used for tuning) | 96 right | |
| Searches written afterwards (44) | 42 right at first sight, 44 after one fix and one corrected expectation | |
| Whole answers 1 (792, used for tuning) | 792 right; the release before scores 639 of the first 782 | |
| Whole answers 2 (211) | 188 right at first sight, all after fixes and corrected expectations; the release before scores 164 | |
| Whole answers 3 (143) | 135 right at first sight, all after fixes and corrected expectations; the release before scores 89 | |
| Whole answers 4 (112, everyday words) | 110 right at first sight, 111 after one fix | |

Barcodes give a much larger check. Of 10 294 pairs of items in different shops that share a barcode, 98.4% are one product with us (92.8% before sister shops shared house brands). Of 10 278 joined pairs where both have a barcode, 98.6% have the same one. This checks the barcodes we used ourselves, so it shows consistency, not independent precision. By words alone we find 56.8% of the pairs that share a barcode, and 93.4% of what words join has the same barcode.

Notes for honest reading:

- "Whole answers" run through the browser's own search over the exported data: kinds, the best price, size, count and what we say nobody has. Sets 1 to 3 had expectations corrected after reading the answers, so the late scores flatter; the first-sight numbers are the ones to trust. The release before could not say that nobody has a word, so it fails the searches that ask for that.
- A right but far too short list ("cooldrink" gave 13 of 607 products) passed the first runs unseen. Searches with `>200` now check for it.
- Set 4 has easier, more common words than 2 and 3.
- With about 50 joined pairs per set, the true precision could be a few points lower than measured.
- 49 pairs could not be judged from their titles and are not in the scores; 21 of them were joined.
- The one wrong pair in set 1 has the same barcode in both shops, so the label may be what is wrong.
- A few labels were corrected where they went against the written meaning of a kind (`shared/taxonomy/notes.ts`).

Run them again with:

```
bun pipeline/gold/score.ts titles-1.json titles-2.json titles-3.json --errors
bun pipeline/gold/score-pairs.ts pairs-1.json pairs-2.json --errors
bun pipeline/gold/score-queries.ts [--fresh] [--all]
bun pipeline/gold/searches.ts --set 1,2,3,4 [--show] [--only text]
bun pipeline/gold/barcodes.ts --show
```

## Known weak spots

- Short titles ("Dove Conditioner 350ml") are not joined with fuller ones. That is most of the missed 20%.
- Old and new packs of one product can have two barcodes and stay apart unless the words are the same.
- Borders between kinds: smoothies (juice or yoghurt), yoghurt sold as a drink without saying so, trifles, traditional remedies, tiny bottles of scented oil.
- A multipack whose title does not say so is only caught when another shop, or another listing, has the single one.
- Toilet paper is compared per roll. Rolls differ in length, and most titles do not say how long they are.

## VAT

`vat0` and `isVat0` follow the VAT Act, Schedule 2 Part B (brown bread, maize meal, samp, rice, dried beans, lentils, pilchards, milk, maas, milk powder, eggs, raw vegetables and fruit, cooking oil but not olive, cake flour, white bread flour, brown flour) and sanitary pads. Pads and pantyliners are both listed in Part C (tariff heading 9619); tampons are not. Bread, flour and oil depend on the attributes, and food that was cooked, seasoned or bottled is not free any more, so ask `isVat0(type, attrs, name)`.
