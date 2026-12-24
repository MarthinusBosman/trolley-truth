/**
 * Things that changed shelf. A list somebody saved, or a link they shared, still says the old kind ("garlic sauce" among the table sauces); the products
 * are on the new one. Pure and small: runs in the browser. Add a line here whenever a rule in pipeline/facts/borders.ts moves what people look for by name.
 */
const MOVED: [from: string[], to: string, what: RegExp][] = [
  [["condiment", "chilli-sauce"], "braai-sauce", /\bgarlic sauce\b/i],
  [["snack-mix", "dried-fruit"], "nuts", /^(?!.*(?:coated|choc|yog|trail)).*(?:\bpeanuts?\b.*\braisins?\b|\braisins?\b.*\bpeanuts?\b)/i],
  [["gum"], "supplements-other", /\bnicorette\b|\bnicotine\b/i],
  [["frozen-veg-single", "ready-meal", "chillies"], "pies", /\bpoppers\b/i],
];
interface Asked { type: string; text: string; words?: string[]; attrs: Record<string, string> }
/** The same want on the shelf where it is now. What the old kind was told apart by says nothing about the new one, so that goes. */
export function kindNow<T extends Asked>(w: T): T {
  const said = `${w.text} ${w.words?.join(" ") ?? ""}`, to = MOVED.find(([from, , what]) => from.includes(w.type) && what.test(said))?.[1];
  return to ? { ...w, type: to, attrs: {} } : w;
}
export const MOVES: readonly { from: string[]; to: string }[] = MOVED.map(([from, to]) => ({ from, to }));
