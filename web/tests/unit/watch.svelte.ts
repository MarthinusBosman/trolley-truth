/** Runs `f` like the $effect of a screen: again whenever something it read has changed. Returns how to stop. */
export const watch = (f: () => void): (() => void) => $effect.root(() => { $effect(f); });
