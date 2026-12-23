/**
 * One polite way to talk to a store: honest User-Agent, a pause between requests, visiting hours where the site asks
 * for them, a cap on the size of an answer (counted while it streams), and redirects only within the same site.
 */
export const USER_AGENT =
  "Mozilla/5.0 (compatible; TrolleyTruthBot/0.1; +https://github.com/MarthinusBosman/trolley-truth)";

export type FetchFn = (url: string, init: RequestInit) => Promise<Response>;

/** The store said no (401, 403, 429) or is overloaded (503). The run for that store ends; nothing is worked around. */
export class StoreRefused extends Error { constructor(message: string, readonly status: number) { super(message); } }
/** Outside the hours the site's robots.txt allows. */
export class WindowClosed extends Error {}
/** An answer that is broken, too large, or goes somewhere it should not. */
export class BadAnswer extends Error {}

/** robots.txt of clicks.co.za and pnp.co.za: Visit-time 0400-0845 (UTC). */
export const VISIT_HOSTS = ["pnp.co.za", "clicks.co.za"];
const OPEN = 4 * 60, CLOSE = 8 * 60 + 45;
export function inVisitWindow(now: Date): boolean {
  const m = now.getUTCHours() * 60 + now.getUTCMinutes();
  return m >= OPEN && m < CLOSE;
}
const bare = (host: string) => host.toLowerCase().replace(/^www\./, "");
const needsWindow = (host: string) => VISIT_HOSTS.some((h) => bare(host) === h || host.endsWith(`.${h}`));

export interface HttpOptions {
  fetchFn?: FetchFn;
  sleep?: (ms: number) => Promise<void>;
  now?: () => number;
  maxBytes?: number;
  timeoutMs?: number;
}
export interface Request { method?: "GET" | "POST"; headers?: Record<string, string>; body?: string; delayMs: number; maxBytes?: number; timeoutMs?: number }

/** Earliest next request per bucket (sites that share a server share a bucket). */
export class Http {
  private next = new Map<string, number>();
  requests = 0;
  readonly fetchFn: FetchFn; readonly sleep: (ms: number) => Promise<void>; readonly now: () => number;
  constructor(private o: HttpOptions = {}) {
    this.fetchFn = o.fetchFn ?? ((u, i) => fetch(u, i));
    this.sleep = o.sleep ?? ((ms) => Bun.sleep(ms));
    this.now = o.now ?? Date.now;
  }

  private async turn(bucket: string, delayMs: number): Promise<void> {
    // Claim the slot before waiting, so two callers can't take the same one.
    const at = Math.max(this.now(), this.next.get(bucket) ?? 0);
    this.next.set(bucket, at + delayMs);
    const wait = at - this.now();
    if (wait > 0) await this.sleep(wait);
  }

  /**
   * The pause starts when the answer is in, and is at least twice as long as the store needed for it: a store that is
   * slow today is asked less often (up to 2 minutes apart).
   */
  private rest(bucket: string, asked: number, delayMs: number): void {
    const now = this.now(), pause = Math.max(delayMs, Math.min(2 * (now - asked), 120_000));
    this.next.set(bucket, Math.max(this.next.get(bucket) ?? 0, now + pause));
  }

  async text(bucket: string, url: string, r: Request): Promise<string> {
    let target = new URL(url);
    let init: RequestInit = {
      method: r.method ?? "GET", redirect: "manual", body: r.body,
      headers: { "user-agent": USER_AGENT, accept: "application/json", ...(r.body ? { "content-type": "application/json" } : {}), ...r.headers },
    };
    for (let hop = 0; ; hop++) {
      if (target.protocol !== "https:") throw new BadAnswer(`Refused ${target.host}: not https`);
      await this.turn(bucket, r.delayMs);
      if (needsWindow(target.hostname) && !inVisitWindow(new Date(this.now())))
        throw new WindowClosed(`${target.hostname} may only be read between 04:00 and 08:45 UTC`);
      this.requests++;
      const asked = this.now();
      const res = await this.fetchFn(target.href, { ...init, signal: AbortSignal.timeout(r.timeoutMs ?? this.o.timeoutMs ?? 45_000) });
      const loc = res.status >= 300 && res.status < 400 ? res.headers.get("location") : null;
      if (loc) {
        await res.body?.cancel().catch(() => {});
        const to = new URL(loc, target);
        if (bare(to.hostname) !== bare(target.hostname)) throw new BadAnswer(`${target.hostname} sent us to another site (${to.hostname})`);
        if (hop >= 3) throw new BadAnswer(`${target.hostname} redirected too many times`);
        if (res.status !== 307 && res.status !== 308) init = { ...init, method: "GET", body: undefined };
        target = to;
        continue;
      }
      if (!res.ok) {
        await res.body?.cancel().catch(() => {});
        this.rest(bucket, asked, r.delayMs);
        if ([401, 403, 429, 503].includes(res.status)) throw new StoreRefused(`${target.hostname} refused (HTTP ${res.status})`, res.status);
        throw new BadAnswer(`${target.hostname} answered HTTP ${res.status}`);
      }
      const text = await readCapped(res, r.maxBytes ?? this.o.maxBytes ?? 8 * 1024 * 1024, target.hostname);
      this.rest(bucket, asked, r.delayMs);
      return text;
    }
  }

  async json(bucket: string, url: string, r: Request): Promise<any> {
    const t = await this.text(bucket, url, r);
    try { return JSON.parse(t); } catch { throw new BadAnswer(`${new URL(url).hostname} sent an unreadable answer`); }
  }
}

async function readCapped(res: Response, max: number, who: string): Promise<string> {
  const tooLarge = () => new BadAnswer(`${who} sent an answer over ${Math.round(max / 1048576)} MB`);
  if (Number(res.headers.get("content-length")) > max) { await res.body?.cancel().catch(() => {}); throw tooLarge(); }
  if (!res.body) return "";
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let total = 0, out = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return out + decoder.decode();
    total += value.byteLength;
    if (total > max) { await reader.cancel().catch(() => {}); throw tooLarge(); }
    out += decoder.decode(value, { stream: true });
  }
}
