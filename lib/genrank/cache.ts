import { createHash } from 'node:crypto';
import { promises as fs } from 'node:fs';
import path from 'node:path';

/** One cached GenRank API response, stored on disk (or read from the bundled seed snapshot). */
export interface CacheRecord<T = unknown> {
  v: 1;
  key: string;
  etag: string | null;
  storedAt: number;
  source: 'network' | 'seed';
  body: T;
}

export type QueryValue = string | number | boolean | undefined | null;

export function canonicalParams(params: Record<string, QueryValue>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const k of Object.keys(params).sort()) {
    const v = params[k];
    if (v === undefined || v === null) continue;
    const s = String(v);
    if (s === '') continue;
    out[k] = s;
  }
  return out;
}

/** Canonical cache key: path plus sorted query. `language=ko` is added by the client. */
export function cacheKey(pathname: string, params: Record<string, QueryValue>): string {
  const p = canonicalParams(params);
  const qs = new URLSearchParams(p).toString();
  return qs ? `${pathname}?${qs}` : pathname;
}

export function keyHash(key: string): string {
  return createHash('sha256').update(key).digest('hex').slice(0, 24);
}

/** Where live responses are cached. Vercel's project directory is read-only, /tmp is writable. */
export function cacheDir(): string {
  if (process.env.GENRANK_CACHE_DIR) return process.env.GENRANK_CACHE_DIR;
  if (process.env.VERCEL) return '/tmp/genrank-cache';
  return path.join(process.cwd(), '.cache', 'genrank');
}

/** Read-only weekly snapshot bundled with the repo so one-click demos need no API call. */
export function seedDir(): string {
  if (process.env.GENRANK_SEED_DIR) return process.env.GENRANK_SEED_DIR;
  return path.join(process.cwd(), 'data', 'seed', 'responses');
}

/* ---------- in-process memory layer ---------- */

const globalCache = globalThis as typeof globalThis & { __aiChwijaeNoteCache?: Map<string, CacheRecord> };
const memory: Map<string, CacheRecord> = (globalCache.__aiChwijaeNoteCache ??= new Map());
const MAX_MEMORY_ENTRIES = 400;

export function memoryGet(hash: string): CacheRecord | null {
  return memory.get(hash) ?? null;
}

export function memorySet(hash: string, record: CacheRecord): void {
  if (!memory.has(hash) && memory.size >= MAX_MEMORY_ENTRIES) {
    const first = memory.keys().next().value;
    if (first !== undefined) memory.delete(first);
  }
  memory.set(hash, record);
}

/* ---------- file layer ---------- */

async function readRecord<T>(file: string): Promise<CacheRecord<T> | null> {
  try {
    const raw = await fs.readFile(file, 'utf8');
    const parsed = JSON.parse(raw) as CacheRecord<T>;
    if (parsed && typeof parsed === 'object' && 'body' in parsed) return parsed;
    return null;
  } catch {
    return null;
  }
}

export async function readDisk<T>(hash: string): Promise<CacheRecord<T> | null> {
  return readRecord<T>(path.join(cacheDir(), `${hash}.json`));
}

export async function readSeed<T>(hash: string): Promise<CacheRecord<T> | null> {
  return readRecord<T>(path.join(seedDir(), `${hash}.json`));
}

export async function writeDisk<T>(hash: string, record: CacheRecord<T>): Promise<void> {
  try {
    const dir = cacheDir();
    await fs.mkdir(dir, { recursive: true });
    const file = path.join(dir, `${hash}.json`);
    const tmp = `${file}.${process.pid}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(record));
    await fs.rename(tmp, file);
  } catch {
    // Read-only filesystem or quota — the in-memory layer still serves this instance.
  }
}
