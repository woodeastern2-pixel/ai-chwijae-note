import http from 'node:http';
import https from 'node:https';
import zlib from 'node:zlib';
import { isIP } from 'node:net';
import type { LookupFunction } from 'node:net';
import { resolvePublicHost, stripHostDecorations, validateAuditUrl } from './urlGuard';

/**
 * Public-HTML fetcher for POST /api/audit.
 *  - only http/https public hosts (SSRF guard, DNS answers validated & pinned)
 *  - 8 s total timeout, responses capped at 1 MB (markdown-truncated, never buffered beyond it)
 *  - manual redirects (max 3), each hop re-validated
 *  - HTML content-type required; bot-block statuses (401/403/429/503) surfaced as BOT_BLOCKED
 *    so the UI can offer the HTML-paste / built-in-sample fallback.
 */

export const AUDIT_TIMEOUT_MS = 8000;
export const AUDIT_MAX_BYTES = 1024 * 1024;
export const AUDIT_MAX_REDIRECTS = 3;

export const AUDIT_USER_AGENT =
  'Mozilla/5.0 (compatible; AIChwijaeNoteAudit/1.0; +https://ai-chwijae-note.amplify.app)';

export type AuditFetchErrorCode =
  | 'INVALID_URL'
  | 'SSRF_BLOCKED'
  | 'DNS_NOT_FOUND'
  | 'BOT_BLOCKED'
  | 'HTTP_ERROR'
  | 'TIMEOUT'
  | 'NETWORK'
  | 'NOT_HTML'
  | 'TOO_MANY_REDIRECTS';

export interface AuditFetchFailure {
  ok: false;
  code: AuditFetchErrorCode;
  message: string;
  status?: number;
  /** client-side rejections (400) vs upstream failures (200 + ok:false) */
  client: boolean;
  fallback: boolean;
  finalUrl?: string;
}

export interface AuditFetchSuccess {
  ok: true;
  url: string;
  finalUrl: string;
  status: number;
  contentType: string;
  charset: string;
  bytes: number;
  truncated: boolean;
  elapsedMs: number;
  html: string;
}

export type AuditFetchOutcome = AuditFetchSuccess | AuditFetchFailure;

interface RawResponse {
  status: number;
  headers: http.IncomingHttpHeaders;
  body: Buffer;
  truncated: boolean;
}

const REDIRECT_STATUS = new Set([301, 302, 303, 307, 308]);
const BOT_STATUS = new Set([401, 403, 429, 503]);

function charsetFromContentType(contentType: string): string | null {
  const m = contentType.match(/charset\s*=\s*["']?([a-zA-Z0-9_\-]+)/i);
  return m ? m[1].toLowerCase() : null;
}

function sniffCharset(body: Buffer): string | null {
  const head = body.subarray(0, 4096).toString('latin1').toLowerCase();
  const m = head.match(/<meta[^>]+charset\s*=\s*["']?\s*([a-z0-9_\-]+)/i);
  return m ? m[1].toLowerCase() : null;
}

export function decodeHtmlBody(body: Buffer, charsets: (string | null)[]): { html: string; charset: string } {
  const candidates = [...charsets.filter((c): c is string => Boolean(c)), 'utf-8'];
  for (const raw of candidates) {
    const label = /euc[-_]?kr|ks_c_5601|cp949|ms949/.test(raw) ? 'euc-kr' : raw === 'utf8' ? 'utf-8' : raw;
    try {
      const decoder = new TextDecoder(label, { fatal: false });
      return { html: decoder.decode(body), charset: label };
    } catch {
      // unknown label — try the next candidate
    }
  }
  return { html: body.toString('utf8'), charset: 'utf-8' };
}

function decompress(body: Buffer, encoding: string | undefined): Buffer {
  const enc = (encoding ?? '').toLowerCase();
  try {
    if (enc.includes('gzip')) return zlib.gunzipSync(body, { maxOutputLength: AUDIT_MAX_BYTES });
    if (enc.includes('deflate')) return zlib.inflateSync(body, { maxOutputLength: AUDIT_MAX_BYTES });
    if (enc.includes('br')) return zlib.brotliDecompressSync(body, { maxOutputLength: AUDIT_MAX_BYTES });
  } catch {
    // fall through to raw body
  }
  return body;
}

function requestOnce(target: URL, address: string, family: 4 | 6, signal: AbortSignal): Promise<RawResponse> {
  return new Promise((resolve, reject) => {
    const isHttps = target.protocol === 'https:';
    const mod = isHttps ? https : http;
    const host = stripHostDecorations(target.hostname);
    const port = target.port ? Number(target.port) : isHttps ? 443 : 80;

    const req = mod.request(
      {
        protocol: target.protocol,
        hostname: host,
        port,
        path: `${target.pathname || '/'}${target.search}`,
        method: 'GET',
        headers: {
          'User-Agent': AUDIT_USER_AGENT,
          Accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.1',
          'Accept-Language': 'ko-KR,ko;q=0.9,en;q=0.5',
          'Accept-Encoding': 'gzip, deflate, br',
          Connection: 'close',
        },
        ...(isHttps && isIP(host) === 0 ? { servername: host } : {}),
        // Pin the connection to the address we already validated (no second DNS lookup → no rebinding).
        lookup: ((_hostname: string, options: { all?: boolean }, cb: (err: NodeJS.ErrnoException | null, address: string | { address: string; family: number }[], family?: number) => void) => {
          if (options && options.all) cb(null, [{ address, family }]);
          else cb(null, address, family);
        }) as LookupFunction,
        signal,
      },
      (res) => {
        const chunks: Buffer[] = [];
        let total = 0;
        let truncated = false;
        let settled = false;
        const finish = () => {
          if (settled) return;
          settled = true;
          resolve({ status: res.statusCode ?? 0, headers: res.headers, body: Buffer.concat(chunks), truncated });
        };
        res.on('data', (chunk: Buffer) => {
          if (total + chunk.length > AUDIT_MAX_BYTES) {
            const room = AUDIT_MAX_BYTES - total;
            if (room > 0) chunks.push(chunk.subarray(0, room));
            total = AUDIT_MAX_BYTES;
            truncated = true;
            res.destroy();
            finish();
            return;
          }
          chunks.push(chunk);
          total += chunk.length;
        });
        res.on('end', finish);
        res.on('close', finish);
        res.on('error', (error) => {
          if (!settled) {
            settled = true;
            reject(error);
          }
        });
      },
    );

    req.on('error', (error) => reject(error));
    req.end();
  });
}

function looksLikeBotChallenge(status: number, html: string): boolean {
  if (status === 200) {
    const small = html.length < 20000;
    if (small && /(?:just a moment|cf-browser-verification|cf-challenge|checking your browser|captcha-delivery|px-captcha|access denied)/i.test(html)) {
      return true;
    }
  }
  return false;
}

export async function fetchPublicHtml(rawUrl: string): Promise<AuditFetchOutcome> {
  const started = Date.now();
  const guard = validateAuditUrl(rawUrl);
  if (!guard.ok) {
    return { ok: false, code: guard.code, message: guard.message, client: true, fallback: false };
  }

  const signal = AbortSignal.timeout(AUDIT_TIMEOUT_MS);
  let current = guard.url;
  const originalUrl = guard.url.toString();

  for (let hop = 0; hop <= AUDIT_MAX_REDIRECTS; hop += 1) {
    const resolved = await resolvePublicHost(current.hostname);
    if (!resolved.ok) {
      const client = resolved.code === 'SSRF_BLOCKED';
      return {
        ok: false,
        code: resolved.code,
        message: resolved.message,
        client,
        fallback: !client,
        finalUrl: current.toString(),
      };
    }

    let res: RawResponse;
    try {
      res = await requestOnce(current, resolved.address, resolved.family, signal);
    } catch (error) {
      const name = error instanceof Error ? error.name : '';
      const msg = error instanceof Error ? error.message : '';
      if (signal.aborted || name === 'TimeoutError' || name === 'AbortError' || /aborted/i.test(msg)) {
        return {
          ok: false,
          code: 'TIMEOUT',
          message: `페이지가 ${AUDIT_TIMEOUT_MS / 1000}초 안에 응답하지 않았습니다. HTML 소스를 직접 붙여넣거나 내장 샘플로 체험해 보세요.`,
          client: false,
          fallback: true,
          finalUrl: current.toString(),
        };
      }
      return {
        ok: false,
        code: 'NETWORK',
        message: `사이트에 연결하지 못했습니다 (${name || 'network error'}). 주소를 확인하거나 HTML을 직접 붙여넣어 진단해 보세요.`,
        client: false,
        fallback: true,
        finalUrl: current.toString(),
      };
    }

    if (REDIRECT_STATUS.has(res.status) && res.headers.location) {
      if (hop === AUDIT_MAX_REDIRECTS) {
        return {
          ok: false,
          code: 'TOO_MANY_REDIRECTS',
          message: '리다이렉트가 너무 많습니다. 최종 페이지 주소를 직접 입력해 주세요.',
          status: res.status,
          client: false,
          fallback: true,
          finalUrl: current.toString(),
        };
      }
      let next: URL;
      try {
        next = new URL(res.headers.location, current);
      } catch {
        return { ok: false, code: 'HTTP_ERROR', message: '리다이렉트 주소를 해석하지 못했습니다.', status: res.status, client: false, fallback: true };
      }
      const hopGuard = validateAuditUrl(next.toString());
      if (!hopGuard.ok) {
        return { ok: false, code: hopGuard.code, message: hopGuard.message, client: true, fallback: false, finalUrl: next.toString() };
      }
      current = hopGuard.url;
      continue;
    }

    if (BOT_STATUS.has(res.status)) {
      return {
        ok: false,
        code: 'BOT_BLOCKED',
        message: `사이트가 ${res.status} 응답으로 외부 접근을 막고 있습니다. HTML 소스를 직접 붙여넣거나 내장 샘플로 체험해 보세요.`,
        status: res.status,
        client: false,
        fallback: true,
        finalUrl: current.toString(),
      };
    }
    if (res.status < 200 || res.status >= 300) {
      return {
        ok: false,
        code: 'HTTP_ERROR',
        message: `사이트가 ${res.status} 응답을 반환했습니다. 주소가 맞는지 확인해 주세요.`,
        status: res.status,
        client: false,
        fallback: true,
        finalUrl: current.toString(),
      };
    }

    const body = decompress(res.body, typeof res.headers['content-encoding'] === 'string' ? res.headers['content-encoding'] : undefined);
    const contentType = String(res.headers['content-type'] ?? '').toLowerCase();
    const { html, charset } = decodeHtmlBody(body, [charsetFromContentType(contentType), sniffCharset(body)]);

    if (!contentType.includes('text/html') && !contentType.includes('application/xhtml+xml')) {
      return {
        ok: false,
        code: 'NOT_HTML',
        message: `HTML 페이지가 아닙니다 (Content-Type: ${contentType || '알 수 없음'}). 웹페이지 주소를 입력해 주세요.`,
        status: res.status,
        client: false,
        fallback: true,
        finalUrl: current.toString(),
      };
    }
    if (looksLikeBotChallenge(res.status, html)) {
      return {
        ok: false,
        code: 'BOT_BLOCKED',
        message: '사이트가 봇 확인(챌린지) 페이지를 반환했습니다. HTML 소스를 직접 붙여넣거나 내장 샘플로 체험해 보세요.',
        status: res.status,
        client: false,
        fallback: true,
        finalUrl: current.toString(),
      };
    }

    return {
      ok: true,
      url: originalUrl,
      finalUrl: current.toString(),
      status: res.status,
      contentType,
      charset,
      bytes: body.length,
      truncated: res.truncated,
      elapsedMs: Date.now() - started,
      html,
    };
  }

  return {
    ok: false,
    code: 'TOO_MANY_REDIRECTS',
    message: '리다이렉트가 너무 많습니다.',
    client: false,
    fallback: true,
    finalUrl: current.toString(),
  };
}
