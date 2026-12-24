# Languages

English is `en.ts`. Every other language has a file with exactly the same names, so `bun run check` fails when a text is missing.

| File | What is in it |
|---|---|
| `en.ts`, `af.ts` | Every text on the screen, grouped by page or component |
| `kinds.af.ts` | Names of the kinds of product, attributes and values in the taxonomy (English needs none) |
| `ingredients.af.ts` | The ingredients of the meals. The recipes themselves are in `shared/meals/recipes/`, every text as `[English, Afrikaans]` |
| `evidence.af.ts` | The sentences that come with the prices ("It cost R29.99 or more on ..."), made in English by `shared/truth.ts` and `shared/cycle.ts` |
| `format.ts` | `rand`, `shortDay`, `dayYear`, `longDay`, `sizeText`, `forSize`, `unitName`, `aisleName`, `typeName`, `valueName`: in the language in use |
| `index.svelte.ts` | `tr()`, `lang()`, `setLang()` |
| `Rich.svelte` | Shows a text with **bold**, a link or a `{value}` in it |

## Add a text to a page

1. Put it in `en.ts`, in the group of the page (a new page gets a group of its own). A text with a number or a name in it is a function:
   ```ts
   meals: { title: 'Meals under R100', count: (n: number) => plural(n, 'meal'), serves: (n: number) => `Serves ${n}` }
   ```
2. Put the same names in `af.ts`. Plurals: `plural(n, 'maaltyd', 'maaltye')`.
3. In the page:
   ```svelte
   <script lang="ts">
     import { tr } from '#lib/i18n/index.svelte.ts';
     import { rand, shortDay } from '#lib/i18n/format.ts'; // not from @tt/shared/format
   </script>
   <Head title={tr().meals.title} ... />
   <h1>{tr().meals.title}</h1>
   <p>{tr().meals.count(meals.length)}</p>
   ```
   - Call `tr()` where the text is shown, in the markup, a `$derived` or a function. `const t = tr()` at the top does not follow the switch.
   - Bold, a link or a store in the middle of a sentence: `<Rich text={tr().front.hit} values={{ name, price }} stores={{ store: id }} />` with `'**{name}** is {price} at {store}.'`
   - Product, brand and store names stay as they are.
4. `bun run check`. It also finds English typed straight into a page.

A new kind or value in `shared/taxonomy/` needs a line in `kinds.af.ts`; a new sentence in `shared/truth.ts` or `shared/cycle.ts` needs one in `evidence.af.ts`.
At run time anything that is missing is shown in English, so nothing breaks.

## Add a language

For isiZulu (`zu`), written by someone who speaks it, never by a machine alone:

1. `zu.ts`: copy `af.ts`, `export const zu: Strings = {...}`. isiZulu makes plurals with prefixes and also uses the singular for 0, so don't use `plural()`; write the words out in each function: `` stores: (n) => (n <= 1 ? `isitolo esingu-${n}` : `izitolo ezingu-${n}`) ``.
2. `kinds.zu.ts` and `evidence.zu.ts`. They can start almost empty; the screen shows the English name for what is missing. `scripts/check-i18n.ts` checks Afrikaans; add the new language there when it is complete.
3. A line in `LANGUAGES` and in `LOAD` in `index.svelte.ts`, and the id in `static/theme.js`.
4. Pages made in advance (`/prices/...`) need names per grocery in `groceries.ts` and a folder such as `routes/zu/`. That can come later; the app works without it.
