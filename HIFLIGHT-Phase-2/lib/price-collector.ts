import type { Offer } from './route-stats';

type FetchOptions = RequestInit;
type Fetcher = (url: URL, options: FetchOptions) => Promise<Response>;
export type MonthResult = { offers: Offer[]; kind: string; rejectedTripType: number };
const result = (kind: string, offers: Offer[] = [], rejectedTripType = 0): MonthResult => ({ kind, offers, rejectedTripType });

// Keep this guard on the ingestion side, before the result can enter a cache.
function isIsoDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

/** Provider documents X-Rate-Limit-Reset as seconds until the limit resets. */
export function quotaDelay(headers: Headers, now: number): number {
  const waits: number[] = [];
  const reset = headers.get('x-rate-limit-reset');
  const retry = headers.get('retry-after');
  if (reset !== null && reset.trim() && Number.isFinite(Number(reset)) && Number(reset) >= 0) waits.push(Number(reset) * 1000);
  if (retry !== null && retry.trim()) {
    if (/^\d+(\.\d+)?$/.test(retry.trim())) waits.push(Number(retry) * 1000);
    else { const timestamp = Date.parse(retry); if (Number.isFinite(timestamp)) waits.push(Math.max(0, timestamp - now)); }
  }
  return (waits.length ? Math.max(...waits) : 60_000) + 1000;
}

/** A shared start gate within one build worker, not a global provider quota guarantee. */
export function createPriceCollector(options: {
  fetcher?: Fetcher; now?: () => number; wait?: (ms: number) => Promise<void>;
  spacingMs?: number; maxWaitMs?: number; timeoutMs?: number;
} = {}) {
  const fetcher = options.fetcher ?? ((url, init) => fetch(url, init));
  const now = options.now ?? Date.now;
  const wait = options.wait ?? ((ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms)));
  const spacing = options.spacingMs ?? 250; // at most ~240 starts/minute in this worker
  // Budget includes queue residence and provider pauses. A cold Paris hub can
  // enqueue 552 months (~138 s at 250 ms spacing); two quota pauses of
  // 61 s already exceed the former 240 s budget. Keep a bounded margin
  // for a third pause and fetch/retry overhead, below the 420 s static page
  // timeout configured for collection builds.
  const maxWait = options.maxWaitMs ?? 330_000;
  const timeout = options.timeoutMs ?? 8_000;
  let nextStart = 0, pausedUntil = 0;
  // A 401 rejects authentication, not a price route. Prevent repeated upstream
  // requests with the same rejected token for the lifetime of this worker.
  let rejectedToken: string | undefined;
  let queue: Promise<void> = Promise.resolve();
  async function reserveStart(deadline: number, token: string): Promise<boolean> {
    const previous = queue;
    let release!: () => void;
    queue = new Promise<void>(resolve => { release = resolve; });
    await previous;
    try {
      while (true) {
        if (rejectedToken === token) return false;
        const time = now(), target = Math.max(nextStart, pausedUntil, time);
        if (target >= deadline) return false;
        if (target === time) { nextStart = time + spacing; return true; }
        await wait(target - time);
      }
    } finally { release(); }
  }
  function pause(headers: Headers) { const time = now(); pausedUntil = Math.max(pausedUntil, time + quotaDelay(headers, time)); }
  return async function collectMonth(url: URL, token: string): Promise<MonthResult> {
    const deadline = now() + maxWait;
    let last = 'deadline', transientFailures = 0;
    for (let attempt = 0; attempt < 3; attempt++) {
      if (rejectedToken === token) return result("http-401");
      if (!await reserveStart(deadline, token)) return result(rejectedToken === token ? "http-401" : last);
      if (rejectedToken === token) return result("http-401");
      const remaining = deadline - now();
      if (remaining <= 0) return result(last);
      try {
        const response = await fetcher(url, { headers: { 'X-Access-Token': token, Accept: 'application/json' }, cache: "no-store", signal: AbortSignal.timeout(Math.max(1, Math.min(timeout, remaining))) });
        if (response.status === 401) { rejectedToken = token; return result("http-401"); }
        if (response.status === 429) { last = 'http-429'; pause(response.headers); continue; }
        if (response.headers.get('x-rate-limit-remaining') === '0') pause(response.headers);
        if (!response.ok) {
          last = `http-${response.status}`;
          if (response.status < 500 && response.status !== 408) return result(last);
          if (++transientFailures >= 2) return result(last);
        } else {
          let payload: unknown;
          try { payload = await response.json(); } catch { return result('invalid-json'); }
          if (typeof payload !== 'object' || payload === null) return result('invalid-payload');
          const data = payload as { success?: boolean; data?: unknown };
          if (data.success === false || !Array.isArray(data.data)) return result('invalid-payload');
          if (!data.data.length) return result('empty');
          const requestedMonth = url.searchParams.get('month')?.slice(0, 7);
          let rejectedTripType = 0;
          const offers = data.data.filter((o): o is Offer => {
            if (typeof o !== 'object' || o === null || typeof o.value !== 'number' || !Number.isFinite(o.value) || o.value <= 0) return false;
            const date = o.depart_date;
            if (!isIsoDate(date) || date.slice(0, 7) !== requestedMonth) return false;
            // HTTP 200 and one_way=false are not enough to prove a round trip.
            if (!isIsoDate(o.return_date) || o.return_date <= date) {
              rejectedTripType++;
              return false;
            }
            return true;
          });
          if (offers.length) return result('data', offers, rejectedTripType);
          return result(rejectedTripType ? 'invalid-trip-type' : 'invalid-offers', [], rejectedTripType);
        }
      } catch { last = 'network'; if (++transientFailures >= 2) return result(last); }
      if (now() + 1000 >= deadline) return result(last);
      await wait(1000);
    }
    return result(last);
  };
}
