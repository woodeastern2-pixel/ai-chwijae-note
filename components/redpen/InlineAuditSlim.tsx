'use client';

import { useCallback, useId, useState } from 'react';
import type { AuditAnalysis } from '@/lib/audit/analyze';
import type { AfterProjection } from '@/lib/audit/reinforce';

/**
 * v7 — 교정지 안의 슬림한 현장검증 진입점: 「내 페이지도 빨간펜으로 진단」.
 *
 * 기존 `/api/audit`(실시간 URL AI 가독성 진단)을 교정지 흐름 안에서 바로 호출한다.
 * 주소를 넣으면 서버가 그 페이지 HTML을 실측 → 점수·등급·통과/주의/누락 개수와 Before→After 예측을 한 줄로 보여 주고,
 * 자세한 코드·질문 커버리지는 상세 페이지의 현장검증 탭으로 이어진다.
 */

export interface InlineAuditQuestion {
  slug: string;
  text: string;
  inclusionRate: number | null;
  rankScore: number | null;
}

interface AuditFetchInfo {
  finalUrl: string;
  status: number;
  bytes: number;
  elapsedMs: number;
}

interface AuditSuccess {
  ok: true;
  mode: 'url' | 'html' | 'sample';
  sample?: 'before' | 'after';
  fetch: AuditFetchInfo | null;
  analysis: AuditAnalysis;
  after: AfterProjection | null;
}

interface AuditFailure {
  ok: false;
  error: { code: string; message: string; hint?: string | null; fallback?: string[] };
}

interface InlineAuditSlimProps {
  brandId: string;
  brandName: string;
  categoryName: string;
  website: string | null;
  questions: InlineAuditQuestion[];
  demo?: boolean;
  /** 상세 페이지(노트) 안에서는 전체 현장검증 탭으로 바로 이동할 수 있다. */
  onOpenFull?: () => void;
}

function normalizeUrl(raw: string): string {
  const t = raw.trim();
  if (!t) return '';
  if (/^https?:\/\//i.test(t)) return t;
  if (/^[a-z0-9.-]+\.[a-z]{2,}(?::\d+)?(?:\/.*)?$/i.test(t)) return `https://${t}`;
  return t;
}

const ERROR_HINT: Record<string, string> = {
  RATE_LIMITED: '1분에 20번까지 진단할 수 있습니다. 잠시 뒤 다시 시도해 주세요.',
  TIMEOUT: '페이지 응답이 8초 안에 오지 않았습니다. 잠시 뒤 다시 시도해 주세요.',
  PAYLOAD_TOO_LARGE: '페이지가 1MB를 넘습니다. HTML 소스를 직접 붙여넣어 진단해 보세요.',
};

export function InlineAuditSlim({
  brandId,
  brandName,
  categoryName,
  website,
  questions,
  demo = false,
  onOpenFull,
}: InlineAuditSlimProps) {
  const [open, setOpen] = useState(false);
  const [urlInput, setUrlInput] = useState(website ?? '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AuditSuccess | null>(null);
  const [sourceLabel, setSourceLabel] = useState<string>('');
  const inputId = useId();

  const run = useCallback(
    async (payload: Record<string, unknown>, label: string) => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch('/api/audit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...payload,
            context: { brand: brandName, category: categoryName, website, questions },
          }),
        });
        let data: (AuditSuccess | AuditFailure) | null = null;
        try {
          data = (await res.json()) as AuditSuccess | AuditFailure;
        } catch {
          data = null;
        }
        if (!data) {
          setError(
            res.status === 429
              ? '진단 요청이 너무 많습니다. 1분 뒤 다시 시도해 주세요.'
              : `진단 서버가 ${res.status} 응답을 반환했습니다. 잠시 뒤 다시 시도해 주세요.`,
          );
          return;
        }
        if (!data.ok) {
          setError(`${data.error.message}${ERROR_HINT[data.error.code] ? ` ${ERROR_HINT[data.error.code]}` : ''}`);
          return;
        }
        setResult(data);
        setSourceLabel(label);
      } catch {
        setError('진단 요청에 실패했습니다. 네트워크 상태를 확인한 뒤 다시 시도해 주세요.');
      } finally {
        setLoading(false);
      }
    },
    [brandName, categoryName, website, questions],
  );

  function submitUrl() {
    const value = normalizeUrl(urlInput);
    if (!value) {
      setError('진단할 페이지 주소를 입력해 주세요.');
      return;
    }
    setUrlInput(value);
    void run({ mode: 'url', url: value }, '실시간 URL 진단');
  }

  const auditUrl = `/note/${encodeURIComponent(brandId)}?${demo ? 'demo=1&' : ''}tab=audit`;

  return (
    <section data-inline-audit aria-label="내 페이지 빨간펜 진단" className="no-print border-t border-line bg-surface-2/40">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-4 py-2.5 sm:px-6">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls={`${inputId}-panel`}
          className="inline-flex items-center gap-1.5 font-mono text-[11.5px] font-semibold uppercase tracking-[0.08em] text-accent transition-colors hover:text-accent-strong"
        >
          내 페이지도 빨간펜으로 진단
          <svg aria-hidden="true" viewBox="0 0 12 12" className={`h-3 w-3 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}>
            <path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <span className="min-w-0 break-keep text-[11px] text-fg-muted">
          주소를 넣으면 <code className="font-mono">/api/audit</code>이 지금 이 페이지 HTML을 실측해 AI 가독성을 빨간펜으로 진단합니다
        </span>
      </div>

      {open ? (
        <div id={`${inputId}-panel`} className="border-t border-line px-4 py-3 sm:px-6">
          <div className="flex flex-col gap-2 sm:flex-row">
            <label htmlFor={inputId} className="sr-only">
              진단할 페이지 주소
            </label>
            <input
              id={inputId}
              type="url"
              inputMode="url"
              value={urlInput}
              onChange={(event) => setUrlInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') submitUrl();
              }}
              placeholder="https://우리업체.example.com"
              className="min-w-0 flex-1 rounded-sm border border-line bg-canvas px-3 py-2 text-[13px] text-fg outline-none transition-colors placeholder:text-fg-muted/70 focus:border-accent"
            />
            <div className="flex shrink-0 gap-1.5">
              <button
                type="button"
                onClick={submitUrl}
                disabled={loading}
                className="rounded-sm bg-fg px-3.5 py-2 text-[12.5px] font-semibold text-canvas transition-colors hover:bg-accent-strong disabled:opacity-60"
              >
                {loading ? '진단 중…' : '빨간펜 진단'}
              </button>
              <button
                type="button"
                onClick={() => void run({ mode: 'sample', sample: 'before' }, '내장 샘플 페이지')}
                disabled={loading}
                className="rounded-sm border border-line bg-canvas px-3 py-2 text-[12px] font-medium text-fg-soft transition-colors hover:border-line-strong hover:text-fg disabled:opacity-60"
              >
                샘플로 체험
              </button>
            </div>
          </div>

          {error ? (
            <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 border-l-2 border-neg-line bg-neg-soft px-3 py-2">
              <p className="min-w-0 flex-1 break-keep text-[12px] leading-relaxed text-neg-text">{error}</p>
              <button
                type="button"
                onClick={() => (result ? setError(null) : submitUrl())}
                className="shrink-0 rounded-sm border border-line bg-canvas px-2.5 py-1 text-[11.5px] font-semibold text-fg transition-colors hover:border-line-strong"
              >
                다시 시도
              </button>
            </div>
          ) : null}

          {result ? (
            <div data-inline-audit-result className="mt-3 border border-line bg-canvas p-3">
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
                <div className="min-w-0">
                  <p className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-accent">
                    빨간펜 진단 · {sourceLabel}
                  </p>
                  <p className="mt-0.5 break-words font-display text-[14px] font-bold text-fg">
                    {result.analysis.title ?? '제목 없는 페이지'}
                    <span className="ml-2 font-mono text-[11px] font-normal text-fg-muted">
                      {result.mode === 'url' && result.fetch
                        ? `${result.fetch.finalUrl} · ${(result.fetch.elapsedMs / 1000).toFixed(1)}초 · ${(result.fetch.bytes / 1024).toFixed(0)}KB`
                        : result.mode === 'sample'
                          ? 'AI 취재노트 내장 샘플 HTML'
                          : '붙여넣은 HTML'}
                    </span>
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="tnum rounded-sm bg-accent px-2 py-1 font-display text-[15px] font-black text-canvas">
                    {result.analysis.score}점 · {result.analysis.grade}
                  </span>
                  {result.after ? (
                    <span className="tnum rounded-sm border border-pos-line bg-pos-soft px-2 py-1 font-mono text-[11px] font-semibold text-pos-text">
                      보강 후 {result.after.afterScore}점 (+{Math.max(0, result.after.delta)})
                    </span>
                  ) : null}
                </div>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] text-fg-muted">
                <span>
                  통과 <strong className="text-pos-text">{result.analysis.checks.filter((c) => c.status === 'pass').length}</strong>
                </span>
                <span>
                  주의 <strong className="text-warn-text">{result.analysis.checks.filter((c) => c.status === 'warn').length}</strong>
                </span>
                <span>
                  누락 <strong className="text-neg-text">{result.analysis.checks.filter((c) => c.status === 'fail').length}</strong>
                </span>
                {result.after ? (
                  <span>
                    맞춤 JSON-LD + FAQ {result.after.faqItems.length}문항 · 치환 자리 {result.after.placeholders.length}개
                  </span>
                ) : null}
              </div>
              <ul className="mt-2 space-y-1">
                {result.analysis.checks
                  .filter((c) => c.status !== 'pass' && c.id !== 'coverage')
                  .slice(0, 3)
                  .map((c) => (
                    <li key={c.id} className="flex gap-2 text-[11.5px] leading-relaxed text-fg-soft">
                      <span aria-hidden="true" className="mt-1.5 h-1 w-1 shrink-0 bg-accent" />
                      <span className="break-keep">
                        <strong className="font-semibold text-fg">{c.label}</strong> — {c.detail}
                      </span>
                    </li>
                  ))}
              </ul>
              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                {onOpenFull ? (
                  <button
                    type="button"
                    onClick={onOpenFull}
                    className="rounded-sm bg-fg px-3 py-1.5 text-[12px] font-semibold text-canvas transition-colors hover:bg-accent-strong"
                  >
                    전체 진단 열기 — JSON-LD·FAQ 코드까지 →
                  </button>
                ) : (
                  <a
                    href={auditUrl}
                    className="rounded-sm bg-fg px-3 py-1.5 text-[12px] font-semibold text-canvas transition-colors hover:bg-accent-strong"
                  >
                    전체 진단 열기 — JSON-LD·FAQ 코드까지 →
                  </a>
                )}
                <span className="font-mono text-[10.5px] text-fg-muted">결과는 서버에 저장하지 않습니다 · 출처: 입력하신 공개 페이지의 HTML 실측</span>
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
