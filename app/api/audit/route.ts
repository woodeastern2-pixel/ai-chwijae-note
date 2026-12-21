import { NextResponse, type NextRequest } from 'next/server';
import { analyzePage, type AuditAnalysis, type AuditQuestion } from '@/lib/audit/analyze';
import { applyReinforcement, buildReinforcement, type AfterProjection } from '@/lib/audit/reinforce';
import { buildSampleBeforeHtml } from '@/lib/audit/sample';
import { fetchPublicHtml, AUDIT_MAX_BYTES, AUDIT_TIMEOUT_MS } from '@/lib/audit/fetchPage';
import { validateAuditUrl } from '@/lib/audit/urlGuard';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * POST /api/audit — 실시간 URL AI 가독성 진단.
 *
 * body: { mode?: 'url'|'html'|'sample', url?: string, html?: string, sample?: 'before'|'after',
 *         context?: { brand?: string, category?: string, website?: string|null, questions?: [{slug?, text}] } }
 *
 * 보안: http/https 공개 호스트만(SSRF 가드: 사설 IP·localhost·메타데이터 IP 차단, DNS 검증 후 IP 고정),
 *      8초 타임아웃, 응답 최대 1MB, 요청 본문 최대 1.5MB, IP당 분당 20회 제한.
 */

const MAX_REQUEST_BYTES = 1_500_000;
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX = 20;

const globalRate = globalThis as typeof globalThis & { __aiChwijaeAuditRate?: Map<string, number[]> };
const rateMap: Map<string, number[]> = (globalRate.__aiChwijaeAuditRate ??= new Map());

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const hits = (rateMap.get(ip) ?? []).filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
  if (hits.length >= RATE_LIMIT_MAX) {
    rateMap.set(ip, hits);
    return true;
  }
  hits.push(now);
  rateMap.set(ip, hits);
  if (rateMap.size > 5000) {
    for (const [key, list] of rateMap) {
      if (list.every((t) => now - t >= RATE_LIMIT_WINDOW_MS)) rateMap.delete(key);
    }
  }
  return false;
}

function clientIp(request: NextRequest): string {
  const fwd = request.headers.get('x-forwarded-for');
  if (fwd) return fwd.split(',')[0].trim();
  return request.headers.get('x-real-ip') ?? 'unknown';
}

function errorResponse(
  status: number,
  code: string,
  message: string,
  opts: { hint?: string; fallback?: boolean; status?: number } = {},
) {
  return NextResponse.json(
    {
      ok: false,
      error: {
        code,
        message,
        hint: opts.hint ?? null,
        fallback: opts.fallback ? ['html', 'sample'] : [],
        ...(opts.status ? { upstreamStatus: opts.status } : {}),
      },
    },
    { status },
  );
}

interface AuditRequestBody {
  mode?: string;
  url?: string;
  html?: string;
  /** UTF-8 HTML을 base64로 감싼 값 — AWS WAF가 HTML 본문(<head>·<script> 등)을 막는 호스팅(WAF 403)을 우회한다. */
  htmlBase64?: string;
  sample?: string;
  context?: {
    brand?: string;
    category?: string;
    website?: string | null;
    questions?: { slug?: string; text?: string }[];
  };
}

interface AuditSuccessResponse {
  ok: true;
  mode: 'url' | 'html' | 'sample';
  sample?: 'before' | 'after';
  fetch: null | {
    url: string;
    finalUrl: string;
    status: number;
    contentType: string;
    charset: string;
    bytes: number;
    truncated: boolean;
    elapsedMs: number;
  };
  analysis: AuditAnalysis;
  after: AfterProjection | null;
}

function sanitizeContext(raw: AuditRequestBody['context']): {
  brand: string;
  category: string;
  questions: AuditQuestion[];
  website: string | null;
} {
  const brand = typeof raw?.brand === 'string' ? raw.brand.replace(/\s+/g, ' ').trim().slice(0, 80) : '';
  const category = typeof raw?.category === 'string' ? raw.category.replace(/\s+/g, ' ').trim().slice(0, 80) : '';
  let website: string | null = null;
  if (typeof raw?.website === 'string' && raw.website.trim()) {
    const g = validateAuditUrl(raw.website.trim());
    if (g.ok) website = g.url.toString();
  }
  const seen = new Set<string>();
  const questions: AuditQuestion[] = [];
  if (Array.isArray(raw?.questions)) {
    for (const q of raw.questions.slice(0, 12)) {
      const text = typeof q?.text === 'string' ? q.text.replace(/\s+/g, ' ').trim().slice(0, 200) : '';
      if (!text || seen.has(text)) continue;
      seen.add(text);
      const slug = typeof q?.slug === 'string' ? q.slug.trim().slice(0, 80) : null;
      questions.push({ slug: slug || null, text });
    }
  }
  return { brand, category, questions, website };
}

export function GET() {
  return NextResponse.json(
    { ok: false, error: { code: 'METHOD_NOT_ALLOWED', message: 'POST로 진단 요청을 보내 주세요.' } },
    { status: 405, headers: { Allow: 'POST' } },
  );
}

export async function POST(request: NextRequest) {
  if (rateLimited(clientIp(request))) {
    return errorResponse(429, 'RATE_LIMITED', '진단 요청이 너무 많습니다. 1분 뒤 다시 시도해 주세요.');
  }

  const contentLength = Number(request.headers.get('content-length') ?? '0');
  if (Number.isFinite(contentLength) && contentLength > MAX_REQUEST_BYTES) {
    return errorResponse(413, 'PAYLOAD_TOO_LARGE', '요청이 너무 큽니다(최대 1MB HTML).');
  }

  let rawText: string;
  try {
    rawText = await request.text();
  } catch {
    return errorResponse(400, 'INVALID_INPUT', '요청 본문을 읽지 못했습니다.');
  }
  if (rawText.length > MAX_REQUEST_BYTES) {
    return errorResponse(413, 'PAYLOAD_TOO_LARGE', '요청이 너무 큽니다(최대 1MB HTML).');
  }

  let body: AuditRequestBody;
  try {
    body = JSON.parse(rawText || '{}') as AuditRequestBody;
  } catch {
    return errorResponse(400, 'INVALID_INPUT', 'JSON 형식이 올바르지 않습니다.');
  }
  if (!body || typeof body !== 'object') {
    return errorResponse(400, 'INVALID_INPUT', '요청 형식이 올바르지 않습니다.');
  }

  const ctx = sanitizeContext(body.context);
  const mode: 'url' | 'html' | 'sample' =
    body.mode === 'html' || body.mode === 'sample' || body.mode === 'url'
      ? body.mode
      : typeof body.html === 'string' && body.html.trim()
        ? 'html'
        : typeof body.htmlBase64 === 'string' && body.htmlBase64.trim()
          ? 'html'
          : typeof body.url === 'string' && body.url.trim()
            ? 'url'
            : 'sample';

  const auditOptions = { brand: ctx.brand, category: ctx.category, questions: ctx.questions };

  /* ---------- sample: 내장 샘플(미보강 vs 보강) ---------- */
  if (mode === 'sample') {
    const variant = body.sample === 'after' ? 'after' : 'before';
    const beforeHtml = buildSampleBeforeHtml({ brand: ctx.brand || '우리 가게', category: ctx.category || '동네 가게' });
    const beforeAnalysis = analyzePage(beforeHtml, { url: null, ...auditOptions });
    if (variant === 'after') {
      const projection = buildReinforcement(beforeHtml, beforeAnalysis, { url: null, brand: ctx.brand || '우리 가게', category: ctx.category || '동네 가게', questions: ctx.questions });
      const afterHtml = applyReinforcement(beforeHtml, projection.jsonLdCode, projection.faqHtml);
      const afterAnalysis = analyzePage(afterHtml, { url: null, ...auditOptions });
      const res: AuditSuccessResponse = { ok: true, mode: 'sample', sample: 'after', fetch: null, analysis: afterAnalysis, after: null };
      return NextResponse.json(res);
    }
    const after = buildReinforcement(beforeHtml, beforeAnalysis, { url: null, brand: ctx.brand || '우리 가게', category: ctx.category || '동네 가게', questions: ctx.questions });
    const res: AuditSuccessResponse = { ok: true, mode: 'sample', sample: 'before', fetch: null, analysis: beforeAnalysis, after };
    return NextResponse.json(res);
  }

  /* ---------- html: 붙여넣은 HTML 소스 직접 진단 ---------- */
  if (mode === 'html') {
    let html = typeof body.html === 'string' ? body.html : '';
    if (typeof body.htmlBase64 === 'string' && body.htmlBase64.trim()) {
      try {
        const b64 = body.htmlBase64.replace(/^data:[^,]*,/, '').replace(/\s+/g, '');
        html = Buffer.from(b64, 'base64').toString('utf8');
        if (!html.trim()) throw new Error('empty');
      } catch {
        return errorResponse(400, 'INVALID_INPUT', 'htmlBase64 값을 해석하지 못했습니다.');
      }
    }
    if (html.trim().length < 20) {
      return errorResponse(400, 'INVALID_INPUT', '붙여넣은 HTML이 비어 있습니다. 페이지 소스(HTML)를 붙여넣어 주세요.');
    }
    if (Buffer.byteLength(html, 'utf8') > AUDIT_MAX_BYTES) {
      return errorResponse(413, 'PAYLOAD_TOO_LARGE', 'HTML이 최대 1MB를 넘습니다.');
    }
    let baseUrl: string | null = null;
    if (typeof body.url === 'string' && body.url.trim()) {
      const g = validateAuditUrl(body.url.trim());
      if (g.ok) baseUrl = g.url.toString();
    }
    const analysis = analyzePage(html, { url: baseUrl, ...auditOptions });
    const after = buildReinforcement(html, analysis, {
      url: baseUrl,
      brand: ctx.brand || '우리 브랜드',
      category: ctx.category || '업종',
      questions: ctx.questions,
    });
    const res: AuditSuccessResponse = { ok: true, mode: 'html', fetch: null, analysis, after };
    return NextResponse.json(res);
  }

  /* ---------- url: 실제 URL 가져와 진단 ---------- */
  const url = typeof body.url === 'string' ? body.url.trim() : '';
  if (!url) return errorResponse(400, 'INVALID_URL', '진단할 URL을 입력해 주세요.');

  const fetched = await fetchPublicHtml(url);
  if (!fetched.ok) {
    if (fetched.client) return errorResponse(400, fetched.code, fetched.message);
    return NextResponse.json({
      ok: false,
      error: {
        code: fetched.code,
        message: fetched.message,
        hint: `${AUDIT_TIMEOUT_MS / 1000}초 타임아웃 · 최대 1MB · 공개 http/https 페이지만 진단합니다.`,
        fallback: fetched.fallback ? ['html', 'sample'] : [],
        ...(fetched.status ? { upstreamStatus: fetched.status } : {}),
        ...(fetched.finalUrl ? { finalUrl: fetched.finalUrl } : {}),
      },
    } satisfies { ok: false; error: Record<string, unknown> });
  }

  const analysis = analyzePage(fetched.html, { url: fetched.finalUrl, ...auditOptions });
  const after = buildReinforcement(fetched.html, analysis, {
    url: fetched.finalUrl,
    brand: ctx.brand || '우리 브랜드',
    category: ctx.category || '업종',
    questions: ctx.questions,
  });
  const res: AuditSuccessResponse = {
    ok: true,
    mode: 'url',
    fetch: {
      url: fetched.url,
      finalUrl: fetched.finalUrl,
      status: fetched.status,
      contentType: fetched.contentType,
      charset: fetched.charset,
      bytes: fetched.bytes,
      truncated: fetched.truncated,
      elapsedMs: fetched.elapsedMs,
    },
    analysis,
    after,
  };
  return NextResponse.json(res);
}
