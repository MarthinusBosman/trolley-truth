/**
 * Talks to a small language model (Claude Haiku) through any program that reads one JSON {system, user, max_tokens} per line
 * and answers one JSON {n?, text, usage} or {n?, error, gone?} per line, in the same order; `n` is the number of the question, from 0. Set the program with TT_LLM_CMD; without it
 * `ask` is not available and everything runs on rules.
 */
export interface Prompt { system: string; user: string; max_tokens: number }
export interface Usage { calls: number; failed: number; in: number; out: number; /** The name of the model, when it was refused: switched off by its maker, or a wrong name. */ gone?: string }
export type Asker = (prompts: Prompt[], onAnswer: (i: number, text: string | null) => void) => Promise<Usage>;

/** The program to call, or null when none is set up. `TT_LLM_CMD=off` switches it off. */
export function llmCommand(): string[] | null {
  const c = process.env.TT_LLM_CMD?.trim();
  return !c || c === "off" ? null : c.split(/\s+/);
}

/** The line for the daily message (daily.ts takes over every NOTE) when the model is gone, or null. Without it nobody would know why new names are read worse. */
export const goneNote = (u: Usage): string | null =>
  u.gone ? `NOTE the AI model "${u.gone}" is refused (switched off by its maker, or a wrong name), so new product names are read by the rules alone, with more mistakes, until a newer model is set: ask Hermes` : null;

/** Runs the prompts and hands over each answer as it arrives, so work done is kept when the run stops halfway. Failed ones are tried again, unless the model is gone: then nothing more is asked. */
export function makeAsker(cmd: string[], tries = 3, wait = 8000): Asker {
  let gone: string | undefined;
  return async (prompts, onAnswer) => {
    const use: Usage = { calls: 0, failed: 0, in: 0, out: 0 };
    let todo = prompts.map((_, i) => i);
    for (let t = 1; todo.length && t <= tries && !gone; t++) {
      if (t > 1) await Bun.sleep(wait * t);
      const p = Bun.spawn(cmd, { stdin: new TextEncoder().encode(todo.map((i) => JSON.stringify(prompts[i])).join("\n") + "\n"), stdout: "pipe", stderr: "ignore" });
      const had = new Set<number>(); let n = 0, lost = false, rest = "";
      const line = (s: string) => {
        if (!s.trim()) return;
        let a: { n?: number; text?: string; usage?: { in?: number; out?: number }; error?: string; gone?: string } | null = null;
        try { a = JSON.parse(s); } catch { /* an error page, or a warning of some program */ }
        // After a line that is no answer nobody knows which question the next one belongs to, unless it has a number. A wrong guess would be kept for ever.
        if (!a || typeof a !== "object" || Array.isArray(a)) { lost = true; if (process.env.TT_LLM_LOG) console.error("llm: not an answer:", s.slice(0, 200)); return; }
        const i = typeof a.n === "number" ? todo[a.n] : lost ? undefined : todo[n++];
        if (i === undefined || had.has(i)) return;
        use.calls++; use.in += a.usage?.in ?? 0; use.out += a.usage?.out ?? 0;
        // A model that answers after a refusal is not gone.
        if (typeof a.text === "string" && a.text.trim()) { had.add(i); gone = undefined; onAnswer(i, a.text); return; }
        if (typeof a.gone === "string" && a.gone) gone = a.gone.slice(0, 80);
        if (process.env.TT_LLM_LOG) console.error("llm:", a.error);
      };
      const dec = new TextDecoder();
      for await (const chunk of p.stdout) { rest += dec.decode(chunk, { stream: true }); const ls = rest.split("\n"); rest = ls.pop()!; ls.forEach(line); }
      line(rest);
      await p.exited;
      todo = todo.filter((i) => !had.has(i));
    }
    use.failed = todo.length; if (gone) use.gone = gone;
    for (const i of todo) onAnswer(i, null);
    return use;
  };
}

/** The JSON array in an answer, with or without ``` fences and stray words around it. A cut-off array gives the complete rows. */
export function jsonArray(text: string): unknown[] | null {
  const a = text.indexOf("["), b = text.lastIndexOf("]");
  if (a < 0) return null;
  try { const v = JSON.parse(text.slice(a, b + 1)); return Array.isArray(v) ? v : null; } catch { /* read it row by row */ }
  const rows: unknown[] = [];
  for (const l of text.slice(a).split("\n")) { try { const v = JSON.parse(l.trim().replace(/^\[(?=\s*\[)/, "").replace(/,$/, "").replace(/\](?=\s*\]$)/, "]")); if (Array.isArray(v)) rows.push(v); } catch { /* a broken row is asked again */ } }
  return rows.length ? rows : null;
}
