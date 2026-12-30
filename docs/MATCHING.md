# How products are read and matched

Shops write titles in their own way. Before prices can be compared, each title is turned into facts, and items that are the same product are put together. A wrong comparison is worse than a missing one, so when something is unclear we leave it out.

## The steps

1. **Kinds** (`shared/taxonomy.ts`, `shared/taxonomy/`): about 480 kinds of grocery, each with an aisle, a unit (ml, g or each), the names people use (English, Afrikaans, brand names that became words) and attributes such as fat, ply or nappy size. `kindKey` gives the "same kind" key: the kind plus its key attributes. Mixed families (`loose`) are never offered as each other's cheaper swap.
2. **Size** (`shared/size.ts`): reads `6 x 200ml`, `2 x 1L + 500ml free`, `18s`, `2 Ply 9 Pack`, `per kg`. `pipeline/facts/sizetext.ts` first puts shorthand and typing errors right (`Condoms 12`, `Cough Syrup 200m`, `1. 75kg`) and takes out numbers that are no size (the weight of a baby or a dog, a 360 cup). The title decides. Haiku may only choose between sizes the title allows. An unclear size, or one that can't be (a 194 ml lip balm), stays empty.
3. **Facts** (`pipeline/facts/`, `bun pipeline/classify.ts`): rules read every title; Claude Haiku reads each new title once. If they disagree, Haiku looks again at a short list of choices with explanations. Answers outside the taxonomy are refused. Haiku may not fill in fat, ply, stage and similar facts that the title does not state.
4. **Same product** (`pipeline/match/`, `bun pipeline/match.ts`): see below.
5. **Search** (`shared/query.ts`): `parseQuery` and `rank`, small enough for the browser. Words only search needs are in `shared/search-words.ts`; extra names for kinds (translations, slang) are in `shared/taxonomy/more-words.ts`, which the title reader never sees.
6. **The everyday thing** (`shared/everyday.ts`, `stepBack` in `shared/query.ts`): a plain word means the ordinary product in a normal pack. "Brown bread" is not a maize loaf, "tomatoes" are not a snack tub and "tinned tuna" is not a case of 48. Search, shopping list, staple basket, meals and the /prices pages all use this one rule. Where a store has only the special kind, the list still takes it and says so; it never makes that store look cheaper. A list line without a size takes the size most shops sell, while the search ranks by price per kilogram or litre, so the two can name different packs of the same thing.
7. **Not quite it** (`shared/odd.ts`): bones for "stewing beef", a dairy snack for "yoghurt", after-sun for "sunscreen", a juice drink for "orange juice". They are shown with a note, but never win and never land on a list, unless they were asked for.

Without `TT_LLM_CMD` everything runs on rules alone: kinds are then right for about 81 to 86 of 100 titles instead of 97 to 99.

## When are two items the same product?

- Never when one is a house brand of another shop, when the sizes differ, or when the brands differ. Checkers and Shoprite share house brands by barcode, and unbranded things by the very same title. What Woolworths lists as Woolworths is its own, also when the title starts with a word that is a brand elsewhere ("Canola Oil"), except for a few outside brands.
- Sizes less than one gram or millilitre apart, one with a fraction, are one size (48 g and 48.5 g).
- An equal barcode joins them if the sizes agree. Some shops reuse a barcode for different things, so a barcode alone is not trusted.
- **One barcode under two names** (`pipeline/match/disputed.ts`). Medicine, vitamins and baby food are never joined on a barcode when the titles contradict each other in strength, stage, form or name within the brand, and their sizes are never corrected from it. For other kinds the barcode loses when the titles name two flavours, when one is scented and the other isn't, or when the two names are on a short checked list. A title that its shop uses for several barcodes was copied and says nothing, so outside medicine and baby food the barcode wins there.
- Otherwise every word that only one title has must be explained by the kind, an agreed attribute or a filler word. If not, Haiku is asked (`pipeline/match/shelves.ts`), in three looks:
  1. **Shelf:** all titles of one brand and size together, from all shops. Only then can one see whether a short title fits one product or five.
  2. **Pick:** for each product, which of the others is it? Asked from both sides.
  3. **Last look:** pairs where the titles still say different things.
  Two yeses make a match, or one and a yes from the last look. A no from the last look always counts. A short title that fits several products of a shop is left alone.
- Two titles that each name another flavour, scent or colour are two products, whatever Haiku says.
- Some words look like filler but name another version, so `compare.ts` lists them: "Gold" baby formula, body lotion and body cream, hair food and oil moisturiser, whitening and original toothpaste, shaving foam and gel, X-Large and Large, a coin cell with another number. A pair goes on that list only when equal barcodes don't contradict it (Dis-Chem's short titles aside). An equal barcode still wins over a word.
- All titles of a product are heard. A new title joins when most of them agree and none rules it out. After joining, the bigger groups are looked at again, at most three times.
- Answers are kept by title, so a day without new titles asks nothing and changes nothing.
- Items without the same barcode whose prices are more than 2.5 times apart are never joined. They were nearly always one can against a tray with the same title.
- Two titles with different barcodes and prices more than 1.4 times apart are two products; so are a can and a bottle. With nearly the same price the second barcode may be a renewed pack, so Haiku is asked, but not when one shop lists both barcodes side by side.
- A group never holds two different listings of one shop.
- **Sizes are checked against each other** (`pipeline/match/sizes.ts`). One barcode with two sizes at about one price: the title that stands alone is wrong. The same words and size at three times the price: that is a tray, and its size is left open. "6 x 100g" for the price of one 100 g box is one box.
- Product ids stay the same from day to day (`keepIds`). People save a product by the title they saw. So when a product falls apart, its id stays with the listing that gave it that title, also when more shops are in the other part; ids that had become part of it earlier go with the listing that has their name (`noteMoved`).
- **One product, one kind** (`pipeline/facts/borders.ts`): when shops file the same thing under two kinds (Umatie as baby food and as a ready meal), a short list says which one it is.
- **Impossible prices per unit** (`pipeline/export/sanity.ts`): a size is dropped when the price per unit is 8 times off the middle of its kind. A kind can hold things that don't cost the same (boxes of exam gloves and a pair of household gloves), so a price that is normal for its own part of the kind (less than 6 times under its middle, 7 times above) keeps its size. `check-data.ts` stops the build by the same parts, with slightly wider limits. `bun pipeline/gold/mistakes.ts` plants 30 typical misreadings in a copy and says which are caught.
- **The right unit** (`shared/taxonomy/compare.ts`): a bottle, a bucket or a lipstick is compared per item, whatever it holds; the size stays in its name. `pipeline/gold/units.txt` says what a shopper compares for every kind, `bun pipeline/gold/units.ts` lists where the site differs.
- **Moved to another kind** (`shared/taxonomy/moved.ts`): when a rule moves something people look for by name, add it there too, so that saved lists keep finding it.

## How good is it?

Measured on 24 December 2026 with six shops. Labels were made by reading titles, before looking at the engine's answer. "Before" is the first release.

**Fair samples.** Drawn at random after the work was done, and read before scoring. The questions are found by the words of the titles only, so products the matcher never compared are in them too.

| Sample | Before | Now |
|---|---|---|
| 420 look-ups (1 229 pairs, 97 the same): found | 66.0% | **80.4%** at first sight, 84.5% after fixing three causes it showed |
| The same: right among those joined | 98.5% of 65 | 95.1% of 82 at first sight |
| Random links (160 from each version): right | 99.3% | 98.6% |
| 200 random links without an equal barcode, drawn after the last change to the matching rules: right | | 98.4% |
| Products sold at two or more shops | 11 599 | 12 580 |
| Links by words alone | 14 198 | 21 370 |

So after the second release about one in five identical products was still not linked; it was one in three.

**Third release, same day.** Haiku also sees what else both shops sell of that brand and size.

| Sample | Second release | Third release |
|---|---|---|
| 50 new pairs, not used for tuning: found | 86.0% | **96.0%** |
| The same: wrong joins | 1 of 44 | 0 of 48 |
| Three look-up samples together (196): found | 87.8% | 92.9% |
| The older look-ups alone (97): found | 84.5% | 89.7% |
| 200 random links by words: right | | 183 of the 184 that can be judged |

The samples are small, so each figure can be several points off. The new sample is the fairest one.

**Older samples**, all used for tuning by now:

| Set | Before | Now |
|---|---|---|
| Pairs 1 (180): right, found | 98.2% of 56, 80% of 69 | 98.4% of 63, 89.9% |
| Pairs 2 (170): right, found | 100% of 51, 80% of 64 | 100% of 62, 96.9% |
| Titles 1 and 2 (400): kind, size | 96.5%, 100% | 96.5%, 100% |
| Titles 3 (200): kind, size | 99.0%, 99.4% | 99.0%, 99.4% |

**Searches**, scored on the first release's products:

| Set | Result |
|---|---|
| Searches (96, used for tuning) | 96 right |
| Searches written afterwards (44) | 42 right at first sight, 44 after one fix and one corrected expectation |
| Whole answers 1 (792, used for tuning) | 792 right; the release before scores 639 of the first 782 |
| Whole answers 2 (211) | 188 right at first sight, all after fixes and corrected expectations; the release before scores 164 |
| Whole answers 3 (143) | 135 right at first sight, all after fixes and corrected expectations; the release before scores 89 |
| Whole answers 4 (112, everyday words) | 110 right at first sight, 111 after one fix |

**Barcodes** as a judge: hide them, match by words, then look. In one brand in five, 77.4% of the 2 082 pairs that share a barcode are found, and 88.6% of what is joined has the same barcode. Before, over all brands, that was 56.8% and 93.4%. Many of the others are one product with an old and a new barcode: same words, same price. But not all, so this is a warning sign to watch and not a measure of wrong links.

Notes for honest reading:

- Between 80 and 185 joined pairs per sample: the true figures can be a few points higher or lower.
- Pairs that can't be judged from their titles are left out of the scores (39 of the look-ups, 22 and 16 of the links). We join most of those among the links, because that is where they were drawn. They are usually a short title against a full one.
- One person read each sample once.
- A few older labels were corrected where they went against the written meaning of a kind (`shared/taxonomy/notes.ts`).
- "Whole answers" run through the browser's own search over the exported data: kinds, the best price, size, count and what we say nobody has. Sets 1 to 3 had expectations corrected after reading the answers, so the late scores flatter; the first-sight numbers are the ones to trust. The release before could not say that nobody has a word, so it fails the searches that ask for that.
- A right but far too short list ("cooldrink" gave 13 of 607 products) passed the first runs unseen. Searches with `>200` now check for it.
- Set 4 has easier, more common words than 2 and 3.

Run them again with:

```
bun pipeline/gold/score.ts titles-1.json titles-2.json titles-3.json --errors
bun pipeline/gold/score-pairs.ts pairs-1.json pairs-2.json --errors
bun pipeline/gold/score-queries.ts [--fresh] [--all]
bun pipeline/gold/score-pairs.ts lookups-held.json links-held.json links-words.json --errors
bun pipeline/gold/why.ts pipeline/gold/lookups-held.json     # why each one is missed or wrong
bun pipeline/gold/barcodes.ts --show [--part 5] [--ask]      # --ask on a copy of the database only
bun pipeline/gold/lookups.ts SEED COUNT questions.json       # a new sample; then lookups-label.ts
bun pipeline/gold/links.ts SEED COUNT links.json [--words]   # links to check; then links-label.ts
bun pipeline/gold/searches.ts --set 1,2,3,4 [--show] [--only text]
bun pipeline/gold/risky.ts OUT.json --count 175              # joins where a mistake would hurt; then risky-label.ts
bun pipeline/gold/odd-words.ts OUT.json [--care]             # joins with a word that another shop leaves out
bun pipeline/gold/risky-again.ts risky-read.json --errors    # the 3 575 joins read: which wrong ones are still there?
bun pipeline/gold/risky-again.ts extra-read.json --errors    # 2 630 more, with a harmless-looking extra word
bun pipeline/gold/known.ts [--all]                           # the best known groceries: one product in every shop?
```

## Known weak spots

- Short titles ("Pantene Conditioner 400ml") fit several products and are mostly left alone. That is right, but it is a good part of what is missed.
- One title says a word more ("Essentials", "Granules", "Dairy Milk") and Haiku can't tell whether it names another version. Joining these more freely brought wrong links in faster than right ones.
- One barcode under two different names is joined when the difference is not on the checked list in `disputed.ts` and the kind is no medicine or baby food: the shops' numbers agree and we can't see who is wrong.
- Wrong links are mostly a plain title joined to one version ("Rooibos 20's" and "Rooibos Chai 20 Pack"), or razors whose ranges sound alike.
- Borders between kinds: smoothies (juice or yoghurt), yoghurt sold as a drink without saying so, trifles, traditional remedies, tiny bottles of scented oil.
- A multipack whose title does not say so is only caught when another shop, or another listing, has the single one.
- Toilet paper is compared per roll. Rolls differ in length, and most titles do not say how long they are.

## One product shown as two (29 December 2026)

Of 456 random products that we show at one shop, 24 have a twin elsewhere (5.3%) and 45 can't be told (`alone-twins.json`, labelled before any change). None of their 32 pairs was joined. Most of what is missed was asked about once and refused.

Rules that came out of it, all without a model:

- A neighbour is no rival of a short title when it is of another kind, when its size is unknown, or when both titles say "Original" and it does not. This holds only while the extra word names no version and the prices are within 1.4 times.
- A no from Haiku doesn't count when the same words in another shop got a yes. An equal barcode is not such a yes, and a word that names a version ("Sensitive") keeps the no.
- The very same title is one product even when we file it on two shelves, or when neither shop gives a size.
- The very same title in two shops, filler words included, is one product, also when Haiku said no between one of them and another title of that product (Almond Breeze, which Dis-Chem files under Blue Diamond and sells 28% cheaper). Up to 1.4 times apart in price; not for medicine, baby food or a title its shop uses twice.
- When one shop weighs a product and the next measures it (custard, 1 kg and 1 l), it gets the measure that most of its shelf has. Otherwise the search can't put its price next to the others.
- Rexona is called Shield here, and two shops leave that out. A solid deodorant is a stick.

**Asking Haiku a second time was tried and turned down.** The new question showed prices, barcodes, the words that differ and the other products on the shelf, and only a yes given twice, with the sides swapped, counted. On 235 pairs with three earlier yeses (`again-three.json`) 1 of its 32 yeses that could be judged was wrong, where 1 in 50 was the limit, 9 more could not be judged, and it found 31 of 127 twins. On 150 random doubtful pairs (`again-test.json`) it found 9 of 37, none wrong. Too few for the risk.

## Another model (30 December 2026)

Anthropic promised Claude Haiku 4.5 until "not sooner than October 15, 2026" and no longer, so Haiku 5.5 was tried on the same questions. Both started without any kept answer about the gold items.

| | Haiku 4.5 | 4.5 again | Haiku 5.5 |
|---|---|---|---|
| Gold titles 1 to 4 (900): kind right | 95.6% | 95.7% | 95.8% |
| wrong kind, no kind | 32, 8 | 33, 6 | 26, 12 |
| size right (770) | 99.7% | 99.7% | 99.7% |
| Pick questions about gold pairs: a yes to two different products | 14 of 45 | | **2 of 45** |
| a yes to the same product | 35 of 40 | | 31 of 40 |
| Last look, all else equal (267 gold pairs): wrong joins | 4 of 45 | | 2 of 39 |
| found | 41 of 65 | | 37 of 65 |

Most of these pairs were chosen because they are doubtful, so on ordinary days both do better. So 5.5 is as good at names and more careful with pairs: fewer wrong links, a few more twins missed. It leaves out an attribute that the title does not say (taped nappies,
cow's milk formula) in about one title in eleven; 4.5 guessed these, not always the same way twice. It thinks before it answers, so it
writes about six times as many tokens for names, at a tenth of the price per token.

A second look by somebody else, the same day:

| | Haiku 4.5 | 4.5 again | Haiku 5.5 |
|---|---|---|---|
| 240 random titles in no gold file, judged without knowing whose answer it was: alone right (both right 178, both wrong 6) | 16 | | **40** |
| Shelf question, 120 shelves with 381 labelled pairs: yes to two different products (215) | 11 | 14 | **1** |
| yes to the same product (166) | 97 | 99 | 91 |

Nappies no longer depend on the model: a title or shelf that says pants (or swim) is pants, the rest is taped. "Cow's milk" is left out for formula, as it already was for nine in ten.

To try a model: take a copy of the database (`TT_STATE`), delete the facts of the gold titles, run `classify.ts` with `TT_LLM_MODEL=<name>`, then `gold/score.ts`. For pairs delete
the `pair:` answers that hold both sides of a gold pair and run `match.ts`. Run the old model twice too: two runs of 4.5 differed in the kind of 26 of 899 titles (4.5 and 5.5 in 72), so a point more or less says nothing.

## VAT

`vat0` and `isVat0` follow the VAT Act, Schedule 2 Part B (brown bread, maize meal, samp, rice, dried beans, lentils, pilchards, milk, maas, milk powder, eggs, raw vegetables and fruit, cooking oil but not olive, cake flour, white bread flour, brown flour) and sanitary pads. Pads and pantyliners are both listed in Part C (tariff heading 9619); tampons are not. Bread, flour and oil depend on the attributes, and food that was cooked, seasoned or bottled is not free any more, so ask `isVat0(type, attrs, name)`.
