import {
  cacheKey,
  canonicalParams,
  keyHash,
  memoryGet,
  memorySet,
  readDisk,
  readSeed,
  writeDisk,
  type CacheRecord,
  type QueryValue,
} from './cache';

export const GENRANK_BASE = process.env.GENRANK_API_BASE || 'https://www.genrank.com/api/v2';

/** How old a stored copy may be before we refuse to show it (matches GenRank's own 30-day stale limit). */
const MAX_STALE_MS = 30 * 24 * 60 * 60 * 1000;
/** Default freshness window for edition-bound responses (the Korean index is a weekly edition). */
export const DEFAULT_TTL_MS = 6 * 60 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 9000;

export type CacheStatus = 'seed' | 'memory' | 'disk' | 'revalidated' | 'network' | 'stale';

export interface CacheInfo {
  status: CacheStatus;
  fetchedAt: number;
  etag: string | null;
  /** X-GenRank-Stale header: when GenRank served an earlier computed answer. */
  staleAt: string | null;
}

export interface ApiResult<T> {
  data: T;
  cache: CacheInfo;
}

export type GenRankErrorCode =
  | 'MISSING_KEY'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'GONE'
  | 'VALIDATION_ERROR'
  | 'RATE_LIMITED'
  | 'QUOTA_EXCEEDED'
  | 'UNAVAILABLE'
  | 'NETWORK'
  | 'TIMEOUT'
  | 'BAD_RESPONSE'
  | 'UNKNOWN';

export class GenRankError extends Error {
  readonly code: GenRankErrorCode;
  readonly status: number;
  readonly retryAfterSeconds: number | null;
  readonly retryAt: string | null;

  constructor(
    code: GenRankErrorCode,
    message: string,
    init: { status?: number; retryAfterSeconds?: number | null; retryAt?: string | null } = {},
  ) {
    super(message);
    this.name = 'GenRankError';
    this.code = code;
    this.status = init.status ?? 0;
    this.retryAfterSeconds = init.retryAfterSeconds ?? null;
    this.retryAt = init.retryAt ?? null;
  }
}

export interface GenrankGetOptions {
  /** Read the bundled weekly snapshot first (one-click demo — no API call). */
  preferSeed?: boolean;
  /** Freshness window for the disk cache in milliseconds. */
  ttlMs?: number;
  language?: 'ko' | 'en';
}

export function isGenRankError(error: unknown): error is GenRankError {
  return error instanceof GenRankError;
}

/**
 * Optional spacing between upstream requests (GENRANK_MIN_INTERVAL_MS).
 * Off by default; the seed script turns it on to stay well inside the 30/minute limit.
 */
let paceChain: Promise<void> = Promise.resolve();
async function paceUpstream(): Promise<void> {
  const interval = Number(process.env.GENRANK_MIN_INTERVAL_MS ?? '0');
  if (!Number.isFinite(interval) || interval <= 0) return;
  const previous = paceChain;
  let release!: () => void;
  paceChain = new Promise<void>((resolve) => {
    release = resolve;
  });
  await previous;
  await new Promise((resolve) => setTimeout(resolve, interval));
  release();
}

function recordInfo(record: CacheRecord, status: CacheStatus): CacheInfo {
  return { status, fetchedAt: record.storedAt, etag: record.etag, staleAt: null };
}

function isFresh(record: CacheRecord, ttlMs: number, now: number): boolean {
  return now - record.storedAt < ttlMs;
}

function isUsableAsStale(record: CacheRecord, now: number): boolean {
  return now - record.storedAt < MAX_STALE_MS;
}

function parseRetryAfter(res: Response, body: unknown): { seconds: number | null; at: string | null } {
  let seconds: number | null = null;
  let at: string | null = null;
  const header = res.headers.get('retry-after');
  if (header && Number.isFinite(Number(header))) seconds = Math.max(0, Math.round(Number(header)));
  if (body && typeof body === 'object') {
    const b = body as Record<string, unknown>;
    if (typeof b.retry_after_seconds === 'number') seconds = b.retry_after_seconds;
    if (typeof b.retry_at === 'string') at = b.retry_at;
  }
  return { seconds, at };
}

function errorFromResponse(status: number, body: unknown): { code: GenRankErrorCode; message: string } {
  const b = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
  const apiCode = typeof b.code === 'string' ? b.code : '';
  const message = typeof b.error === 'string' ? b.error : `GenRank API answered ${status}.`;
  let code: GenRankErrorCode = 'UNKNOWN';
  if (apiCode === 'RATE_LIMITED') code = 'RATE_LIMITED';
  else if (apiCode === 'QUOTA_EXCEEDED') code = 'QUOTA_EXCEEDED';
  else if (apiCode === 'UNAUTHORIZED') code = 'UNAUTHORIZED';
  else if (apiCode === 'FORBIDDEN') code = 'FORBIDDEN';
  else if (apiCode === 'NOT_FOUND' || apiCode === 'WEEK_NOT_MEASURED') code = 'NOT_FOUND';
  else if (apiCode === 'GONE') code = 'GONE';
  else if (apiCode === 'VALIDATION_ERROR' || apiCode === 'UNKNOWN_REGION') code = 'VALIDATION_ERROR';
  else if (apiCode === 'UNAVAILABLE') code = 'UNAVAILABLE';
  else if (status === 429) code = 'RATE_LIMITED';
  else if (status === 401) code = 'UNAUTHORIZED';
  else if (status === 403) code = 'FORBIDDEN';
  else if (status === 404 || status === 410) code = 'NOT_FOUND';
  else if (status >= 500) code = 'UNAVAILABLE';
  return { code, message };
}

/**
 * Server-only GenRank GET with:
 *  - memory → disk → (seed snapshot) → network lookup order
 *  - ETag revalidation (If-None-Match → 304)
 *  - 429 handling that never retries immediately; serves the stored copy or reports Retry-After
 *  - X-GenRank-Stale pass-through
 */
export async function genrankGet<T>(
  pathname: string,
  params: Record<string, QueryValue> = {},
  options: GenrankGetOptions = {},
): Promise<ApiResult<T>> {
  const query: Record<string, QueryValue> = { ...params, language: options.language ?? 'ko' };
  const key = cacheKey(pathname, query);
  const hash = keyHash(key);
  const now = Date.now();
  const ttlMs = options.ttlMs ?? DEFAULT_TTL_MS;

  if (options.preferSeed) {
    const seed = await readSeed<T>(hash);
    if (seed) return { data: seed.body, cache: recordInfo(seed, 'seed') };
  }

  let stored: CacheRecord<T> | null = null;
  let fromMemory = false;
  const mem = memoryGet(hash) as CacheRecord<T> | null;
  if (mem) {
    stored = mem;
    fromMemory = true;
  } else {
    stored = await readDisk<T>(hash);
    if (stored) memorySet(hash, stored);
  }

  if (stored && isFresh(stored, ttlMs, now)) {
    return { data: stored.body, cache: recordInfo(stored, fromMemory ? 'memory' : 'disk') };
  }

  const apiKey = process.env.GENRANK_API_KEY;

  async function fallbackOrThrow(finalError: GenRankError): Promise<ApiResult<T>> {
    if (stored && isUsableAsStale(stored, now)) {
      return { data: stored.body, cache: recordInfo(stored, 'stale') };
    }
    const seed = await readSeed<T>(hash);
    if (seed) return { data: seed.body, cache: recordInfo(seed, 'seed') };
    throw finalError;
  }

  if (!apiKey) {
    const seed = await readSeed<T>(hash);
    if (seed) return { data: seed.body, cache: recordInfo(seed, 'seed') };
    if (stored && isUsableAsStale(stored, now)) {
      return { data: stored.body, cache: recordInfo(stored, 'stale') };
    }
    throw new GenRankError('MISSING_KEY', 'Server is missing GENRANK_API_KEY.');
  }

  const qs = new URLSearchParams(canonicalParams(query)).toString();
  const url = `${GENRANK_BASE}${pathname}${qs ? `?${qs}` : ''}`;
  const headers: Record<string, string> = {
    Authorization: `Bearer ${apiKey}`,
    Accept: 'application/json',
  };
  if (stored?.etag) headers['If-None-Match'] = stored.etag;

  let res: Response;
  try {
    await paceUpstream();
    res = await fetch(url, {
      method: 'GET',
      headers,
      cache: 'no-store',
      redirect: 'follow',
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    const name = error instanceof Error ? error.name : '';
    const timedOut = name === 'TimeoutError' || name === 'AbortError';
    const failure = new GenRankError(
      timedOut ? 'TIMEOUT' : 'NETWORK',
      timedOut ? 'GenRank.com did not answer in time.' : 'Could not reach GenRank.com.',
    );
    return fallbackOrThrow(failure);
  }

  if (res.status === 304 && stored) {
    const refreshed: CacheRecord<T> = { ...stored, storedAt: now, etag: res.headers.get('etag') ?? stored.etag };
    memorySet(hash, refreshed);
    await writeDisk(hash, refreshed);
    return {
      data: refreshed.body,
      cache: { status: 'revalidated', fetchedAt: now, etag: refreshed.etag, staleAt: null },
    };
  }

  if (res.ok) {
    let body: T;
    try {
      body = (await res.json()) as T;
    } catch {
      return fallbackOrThrow(new GenRankError('BAD_RESPONSE', 'GenRank.com returned a response that was not JSON.', { status: res.status }));
    }
    const etag = res.headers.get('etag');
    const staleAt = res.headers.get('x-genrank-stale');
    const record: CacheRecord<T> = { v: 1, key, etag, storedAt: now, source: 'network', body };
    memorySet(hash, record);
    await writeDisk(hash, record);
    return { data: body, cache: { status: 'network', fetchedAt: now, etag, staleAt } };
  }

  let errorBody: unknown = null;
  try {
    errorBody = await res.json();
  } catch {
    // keep null
  }
  const parsed = errorFromResponse(res.status, errorBody);
  const retry = parseRetryAfter(res, errorBody);

  // 429 never retries immediately (retries are refused and still count toward the minute).
  const failure = new GenRankError(parsed.code, parsed.message, {
    status: res.status,
    retryAfterSeconds: retry.seconds,
    retryAt: retry.at,
  });

  if (res.status === 404 || res.status === 410 || res.status === 400) {
    // A definitive "not here" answer: don't mask it with an old copy.
    throw failure;
  }
  return fallbackOrThrow(failure);
}

/* ---------- aggregated freshness for UI labels ---------- */

export type FreshnessKind = 'live' | 'cache' | 'snapshot' | 'stale' | 'mixed';

export interface Freshness {
  kind: FreshnessKind;
  fetchedAt: number;
  oldestFetchedAt: number;
  counts: Record<CacheStatus, number>;
  seedOnly: boolean;
}

export function summarizeCaches(caches: CacheInfo[]): Freshness {
  const counts: Record<CacheStatus, number> = { seed: 0, memory: 0, disk: 0, revalidated: 0, network: 0, stale: 0 };
  for (const c of caches) counts[c.status] += 1;
  const total = caches.length || 1;
  const fetchedAt = caches.reduce((max, c) => Math.max(max, c.fetchedAt), 0);
  const oldestFetchedAt = caches.reduce((min, c) => Math.min(min, c.fetchedAt), caches.length ? Number.POSITIVE_INFINITY : 0);
  let kind: FreshnessKind;
  if (counts.seed === total) kind = 'snapshot';
  else if (counts.stale > 0) kind = 'stale';
  else if (counts.seed > 0) kind = 'mixed';
  else if (counts.network + counts.revalidated > 0) kind = 'live';
  else kind = 'cache';
  return { kind, fetchedAt, oldestFetchedAt: Number.isFinite(oldestFetchedAt) ? oldestFetchedAt : fetchedAt, counts, seedOnly: counts.seed === total };
}
