'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { AuditAnalysis } from '@/lib/audit/analyze';
import type { AfterProjection } from '@/lib/audit/reinforce';
import type { QuestionCoverage } from '@/lib/audit/coverage';

export interface AuditQuestionRef {
  slug: string;
  text: string;
  inclusionRate: number | null;
  rankScore: number | null;
}

export interface AuditCitationUrl {
  url: string;
  label: string;
  responses: number;
}

export interface PageAuditPanelProps {
  brandName: string;
  categoryName: string;
  website: string | null;
  questions: AuditQuestionRef[];
  citationUrls: AuditCitationUrl[];
  focusQuestion?: string | null;
}

interface AuditFetchInfo {
  url: string;
  finalUrl: string;
  status: number;
  contentType: string;
  charset: string;
  bytes: number;
  truncated: boolean;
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

type AuditResponse = AuditSuccess | AuditFailure;

type CodeTab = 'jsonld' | 'faq';

const VERDICT_STYLE: Record<QuestionCoverage['verdict'], string> = {
  covered: 'text-pos-text bg-pos-soft ring-pos-line',
  partial: 'text-warn-text bg-warn-soft ring-warn-line',
  missing: 'text-neg-text bg-neg-soft ring-neg-line',
};
const VERDICT_ICON: Record<QuestionCoverage['verdict'], string> = { covered: '⭕', partial: '⚠️', missing: '❌' };
const VERDICT_TEXT: Record<QuestionCoverage['verdict'], string> = { covered: '커버됨', partial: '부분 커버', missing: '미커버' };

const STATUS_STYLE: Record<'pass' | 'warn' | 'fail', string> = {
  pass: 'bg-pos-soft text-pos-text ring-pos-line',
  warn: 'bg-warn-soft text-warn-text ring-warn-line',
  fail: 'bg-neg-soft text-neg-text ring-neg-line',
};
const STATUS_ICON: Record<'pass' | 'warn' | 'fail', string> = { pass: '✅', warn: '⚠️', fail: '❌' };

function normalizeUrl(raw: string): string {
  const t = raw.trim();
  if (!t) return '';
  if (/^https?:\/\//i.test(t)) return t;
  if (/^[a-z0-9.-]+\.[a-z]{2,}(?::\d+)?(?:\/.*)?$/i.test(t)) return `https://${t}`;
  return t;
}

/** UTF-8 문자열 → base64. AWS WAF가 HTML 마크업이 든 요청 본문을 403으로 막는 호스팅에서도 붙여넣기 진단이 통하게 한다. */
function toBase64Utf8(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(bin);
}

function shortUrlLabel(url: string): string {
  try {
    const u = new URL(url);
    const path = `${u.pathname}${u.search}`.replace(/\/$/, '');
    return `${u.hostname.replace(/^www\./, '')}${path.length > 1 ? path : ''}`;
  } catch {
    return url;
  }
}

export function PageAuditPanel({
  brandName,
  categoryName,
  website,
  questions,
  citationUrls,
  focusQuestion = null,
}: PageAuditPanelProps) {
  const [urlInput, setUrlInput] = useState('');
  const [showHtml, setShowHtml] = useState(false);
  const [htmlInput, setHtmlInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [response, setResponse] = useState<AuditSuccess | null>(null);
  const [source, setSource] = useState<{ kind: 'url' | 'html' | 'sample'; label: string; sample?: 'before' | 'after' } | null>(null);
  const [codeTab, setCodeTab] = useState<CodeTab>('jsonld');
  const [copied, setCopied] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);
  const didInit = useRef(false);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  // GenRank 데이터에서 뽑은 교차 검증 질문: 미언급(0%) 우선 → 질문 수요(랭킹) 높은 순. 최대 8개.
  const gapQuestions = useMemo(() => {
    const usable = questions.filter((q) => q.text && q.text.trim());
    const missed = usable.filter((q) => (q.inclusionRate ?? 0) <= 0.005).sort((a, b) => (b.rankScore ?? 0) - (a.rankScore ?? 0));
    const partial = usable
      .filter((q) => (q.inclusionRate ?? 0) > 0.005 && (q.inclusionRate ?? 0) < 1)
      .sort((a, b) => (a.inclusionRate ?? 0) - (b.inclusionRate ?? 0) || (b.rankScore ?? 0) - (a.rankScore ?? 0));
    const picked = [...missed, ...partial].slice(0, 8);
    if (picked.length === 0) {
      return usable.sort((a, b) => (a.inclusionRate ?? 0) - (b.inclusionRate ?? 0)).slice(0, 6).map((q) => ({ slug: q.slug, text: q.text }));
    }
    const list = picked.map((q) => ({ slug: q.slug, text: q.text }));
    if (focusQuestion) {
      const idx = list.findIndex((q) => q.text === focusQuestion);
      if (idx > 0) {
        const [item] = list.splice(idx, 1);
        list.unshift(item);
      } else if (idx === -1) {
        list.unshift({ slug: 'focus', text: focusQuestion });
        list.pop();
      }
    }
    return list;
  }, [questions, focusQuestion]);

  const contextPayload = useCallback(
    () => ({
      brand: brandName,
      category: categoryName,
      website,
      questions: gapQuestions,
    }),
    [brandName, categoryName, website, gapQuestions],
  );

  const postAudit = useCallback(
    async (payload: Record<string, unknown>, nextSource: { kind: 'url' | 'html' | 'sample'; label: string; sample?: 'before' | 'after' }) => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch('/api/audit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...payload, context: contextPayload() }),
        });
        let data: AuditResponse | null = null;
        try {
          data = (await res.json()) as AuditResponse;
        } catch {
          data = null;
        }
        if (!data) {
          setError(
            res.status === 413
              ? '요청이 너무 큽니다(최대 1MB HTML). HTML을 줄여 다시 시도해 주세요.'
              : res.status === 429
                ? '진단 요청이 너무 많습니다. 1분 뒤 다시 시도해 주세요.'
                : `진단 서버가 ${res.status} 응답을 반환했습니다. 잠시 뒤 다시 시도하거나 내장 샘플로 체험해 보세요.`,
          );
          setSource(nextSource);
          return;
        }
        if (!data.ok) {
          setError(`${data.error.message}${data.error.fallback && data.error.fallback.length > 0 ? ' — 아래 [HTML 소스 직접 붙여넣기] 또는 [내장 샘플]로 바로 이어서 진단할 수 있습니다.' : ''}`);
          setSource(nextSource);
          return;
        }
        setResponse(data);
        setSource(nextSource);
        setCodeTab('jsonld');
      } catch {
        setError('진단 요청에 실패했습니다. 네트워크 상태를 확인한 뒤 다시 시도해 주세요.');
        setSource(nextSource);
      } finally {
        setLoading(false);
      }
    },
    [contextPayload],
  );

  const runSample = useCallback(
    (variant: 'before' | 'after') => {
      void postAudit({ mode: 'sample', sample: variant }, { kind: 'sample', sample: variant, label: variant === 'after' ? '내장 샘플 · 보강한 페이지' : '내장 샘플 · 미보강 페이지' });
    },
    [postAudit],
  );

  const runUrl = useCallback(
    (raw?: string) => {
      const value = normalizeUrl(raw ?? urlInput);
      if (!value) {
        setError('진단할 페이지 주소를 입력해 주세요.');
        return;
      }
      setUrlInput(value);
      void postAudit({ mode: 'url', url: value }, { kind: 'url', label: '실시간 URL 진단' });
    },
    [urlInput, postAudit],
  );

  const runHtml = useCallback(() => {
    if (htmlInput.trim().length < 20) {
      setError('붙여넣은 HTML이 비어 있습니다. 페이지 소스(보기 → 페이지 소스)를 붙여넣어 주세요.');
      return;
    }
    void postAudit(
      { mode: 'html', htmlBase64: toBase64Utf8(htmlInput), url: (source?.kind === 'url' && urlInput) || website || null },
      { kind: 'html', label: '붙여넣은 HTML 진단' },
    );
  }, [htmlInput, source, urlInput, website, postAudit]);

  // 패널 첫 진입 시 내장 샘플(미보강 페이지)을 자동 진단해 빈 화면 없이 바로 체험할 수 있게 한다.
  useEffect(() => {
    if (didInit.current) return;
    didInit.current = true;
    runSample('before');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function copyText(value: string, key: string) {
    let ok = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(value);
        ok = true;
      }
    } catch {
      ok = false;
    }
    if (!ok) {
      try {
        const ta = document.createElement('textarea');
        ta.value = value;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        ok = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        ok = false;
      }
    }
    if (ok) {
      setCopied(key);
      window.setTimeout(() => setCopied((c) => (c === key ? null : c)), 2000);
      showToast('클립보드에 복사되었습니다');
    } else {
      showToast('복사에 실패했습니다 — 코드를 직접 선택해 복사해 주세요');
    }
  }

  function downloadCode(filename: string, text: string) {
    try {
      const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      showToast('파일 저장을 시작하지 못했습니다');
    }
  }

  const chips = useMemo(() => {
    const seen = new Set<string>();
    const out: { url: string; label: string; kind: 'official' | 'citation' }[] = [];
    if (website) {
      seen.add(website);
      out.push({ url: website, label: shortUrlLabel(website), kind: 'official' });
    }
    for (const c of citationUrls) {
      if (seen.has(c.url)) continue;
      seen.add(c.url);
      out.push({ url: c.url, label: c.label, kind: 'citation' });
      if (out.length >= 7) break;
    }
    return out;
  }, [website, citationUrls]);

  const analysis = response?.analysis ?? null;
  const after = response?.after ?? null;
  const activeCode = after ? (codeTab === 'jsonld' ? after.jsonLdCode : after.faqHtml) : '';
  const fileBase = `${brandName || 'page'}-${categoryName || 'audit'}`.replace(/[^\p{L}\p{N}_-]+/gu, '-').slice(0, 40);

  return (
    <div className="space-y-5">
      {/* intro */}
      <div className="rounded-2xl border border-accent/25 bg-gradient-to-br from-accent/[0.09] to-transparent p-4 sm:p-5">
        <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-accent">🔬 Live Page Audit · AEO/GEO Readability</p>
        <h3 className="mt-1.5 font-display text-lg font-bold leading-snug text-fg sm:text-xl">우리 페이지를 AI가 실제로 읽을 수 있는지, 지금 이 순간의 HTML로 진단합니다</h3>
        <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-fg-soft">
          서버가 실제 페이지 HTML을 직접 불러와(8초 타임아웃·최대 1MB) 메타·구조화 데이터(JSON-LD)·
          콘텐츠 구조·전화/주소/영업시간/가격 신호를 실측하고, <strong className="text-fg">GenRank.com에서 이 브랜드가 놓치고 있는 미언급 질문 {gapQuestions.length}개</strong>를
          페이지가 얼마나 커버하는지 질문별로 판정합니다. 이어서 AI 취재노트가 만든 맞춤 JSON-LD + FAQ를 넣었을 때의 <strong className="text-fg">Before → After</strong>를 같은 분석기로 재실행해 예측합니다.
        </p>
      </div>

      {/* launcher */}
      <div className="rounded-2xl border border-line bg-surface/60 p-4 sm:p-5">
        <label htmlFor="audit-url" className="font-mono text-[11px] uppercase tracking-[0.14em] text-fg-muted">
          진단할 페이지 주소 (http/https 공개 도메인)
        </label>
        <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
          <input
            id="audit-url"
            type="url"
            inputMode="url"
            value={urlInput}
            onChange={(event) => setUrlInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') runUrl();
            }}
            placeholder="https://우리업체.example.com"
            className="min-w-0 flex-1 rounded-xl border border-line bg-inset px-3.5 py-2.5 text-sm text-fg outline-none transition-colors placeholder:text-fg-muted/70 focus:border-accent/60"
          />
          <button
            type="button"
            onClick={() => runUrl()}
            disabled={loading}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-accent-strong to-accent px-4 py-2.5 text-sm font-semibold text-white elev-accent transition-all hover:brightness-110 active:scale-[0.98] disabled:opacity-60"
          >
            {loading && source?.kind === 'url' ? '진단 중…' : '🔬 진단 실행'}
          </button>
        </div>

        {chips.length > 0 ? (
          <div className="mt-3">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-fg-muted">GenRank 데이터에서 뽑은 칩 — 클릭하면 바로 진단</p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {chips.map((chip) => (
                <button
                  key={chip.url}
                  type="button"
                  onClick={() => runUrl(chip.url)}
                  disabled={loading}
                  title={chip.url}
                  className="inline-flex max-w-full items-center gap-1.5 rounded-lg border border-line bg-fill-1 px-2.5 py-1.5 text-left text-[11.5px] text-fg-soft transition-colors hover:border-accent/50 hover:bg-accent/10 hover:text-fg disabled:opacity-60"
                >
                  <span aria-hidden="true">{chip.kind === 'official' ? '🌐' : '🔗'}</span>
                  <span className="max-w-[16rem] truncate font-medium text-fg">{chip.label}</span>
                  <span className="shrink-0 text-[10.5px] text-fg-muted">{chip.kind === 'official' ? '공식 사이트' : '인용 URL'}</span>
                </button>
              ))}
            </div>
          </div>
        ) : null}

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowHtml((v) => !v)}
            className={`rounded-xl border px-3 py-1.5 text-[12px] font-medium transition-colors ${showHtml ? 'border-accent/60 bg-accent/15 text-fg' : 'border-line bg-fill-1 text-fg-soft hover:border-line-strong hover:text-fg'}`}
          >
            📋 HTML 소스 직접 붙여넣기
          </button>
          <span className="text-[11px] text-fg-muted">또는</span>
          <button
            type="button"
            onClick={() => runSample('before')}
            disabled={loading}
            className={`rounded-xl border px-3 py-1.5 text-[12px] font-medium transition-colors disabled:opacity-60 ${
              source?.kind === 'sample' && source.sample === 'before' ? 'border-accent/60 bg-accent/15 text-fg' : 'border-line bg-fill-1 text-fg-soft hover:border-line-strong hover:text-fg'
            }`}
          >
            ⚡ 샘플: 미보강 페이지
          </button>
          <button
            type="button"
            onClick={() => runSample('after')}
            disabled={loading}
            className={`rounded-xl border px-3 py-1.5 text-[12px] font-medium transition-colors disabled:opacity-60 ${
              source?.kind === 'sample' && source.sample === 'after' ? 'border-accent/60 bg-accent/15 text-fg' : 'border-line bg-fill-1 text-fg-soft hover:border-line-strong hover:text-fg'
            }`}
          >
            ⚡ 샘플: JSON-LD·FAQ 보강 페이지
          </button>
        </div>

        {showHtml ? (
          <div className="mt-3">
            <label htmlFor="audit-html" className="font-mono text-[11px] uppercase tracking-[0.14em] text-fg-muted">
              페이지 HTML 소스 붙여넣기 (사이트가 봇을 막을 때 · 최대 1MB)
            </label>
            <textarea
              id="audit-html"
              value={htmlInput}
              onChange={(event) => setHtmlInput(event.target.value)}
              spellCheck={false}
              placeholder="브라우저에서 페이지 소스 보기(Ctrl+U) → 전체 선택 → 복사 → 여기에 붙여넣기"
              className="mt-1.5 min-h-[140px] w-full resize-y rounded-xl border border-line bg-inset p-3 font-mono text-[11.5px] leading-relaxed text-fg outline-none transition-colors placeholder:text-fg-muted/70 focus:border-accent/60"
            />
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={runHtml}
                disabled={loading}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-accent-strong to-accent px-3.5 py-2 text-[13px] font-semibold text-white transition-all hover:brightness-110 active:scale-[0.98] disabled:opacity-60"
              >
                {loading && source?.kind === 'html' ? '진단 중…' : '📋 붙여넣은 HTML 진단'}
              </button>
              <span className="tnum font-mono text-[11px] text-fg-muted">{htmlInput.length.toLocaleString('ko-KR')}자</span>
            </div>
          </div>
        ) : null}

        {gapQuestions.length > 0 ? (
          <div className="mt-3 border-t border-line pt-3">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-fg-muted">GenRank 교차 검증 질문 (미언급 우선 · 최대 {gapQuestions.length}개)</p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {gapQuestions.map((q, i) => (
                <span
                  key={`${q.slug}-${i}`}
                  className={`inline-flex max-w-full items-center gap-1 rounded-lg border px-2 py-1 text-[11px] ${
                    i === 0 && focusQuestion && q.text === focusQuestion ? 'border-accent/60 bg-accent/15 text-fg' : 'border-line bg-fill-1 text-fg-soft'
                  }`}
                >
                  <span aria-hidden="true">{i === 0 && focusQuestion && q.text === focusQuestion ? '🎯' : '❓'}</span>
                  <span className="max-w-[18rem] truncate">{q.text}</span>
                </span>
              ))}
            </div>
          </div>
        ) : null}
      </div>

      {error ? (
        <div className="rounded-2xl border border-warn-line bg-warn-soft p-4">
          <p className="text-sm font-semibold text-warn-text">진단을 완료하지 못했습니다</p>
          <p className="mt-1 text-[13px] leading-relaxed text-warn-text">{error}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={() => setShowHtml(true)} className="rounded-xl border border-line bg-surface px-3 py-1.5 text-[12px] font-medium text-fg transition-colors hover:border-line-strong">
              📋 HTML 소스 직접 붙여넣기
            </button>
            <button type="button" onClick={() => runSample('before')} disabled={loading} className="rounded-xl border border-line bg-surface px-3 py-1.5 text-[12px] font-medium text-fg transition-colors hover:border-line-strong disabled:opacity-60">
              ⚡ 내장 샘플로 체험
            </button>
          </div>
        </div>
      ) : null}

      {loading && !response ? <p className="rounded-xl border border-dashed border-line px-3 py-4 text-sm text-fg-soft">페이지를 불러와 분석하는 중…</p> : null}

      {analysis && response ? (
        <>
          {/* result header */}
          <div className="rounded-2xl border border-line bg-surface/60 p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-accent">
                  {source?.kind === 'sample' ? '⚡ 내장 샘플 체험' : response.mode === 'html' ? '📋 붙여넣은 HTML 진단' : '🔬 실시간 URL 진단'} · {source?.label ?? ''}
                </p>
                <h3 className="mt-1 break-words font-display text-lg font-bold leading-snug text-fg sm:text-xl">
                  {analysis.title ?? '제목 없는 페이지'}
                </h3>
                <p className="mt-0.5 break-all font-mono text-[11px] text-fg-muted">
                  {response.mode === 'url' && response.fetch
                    ? `${response.fetch.finalUrl} · HTTP ${response.fetch.status} · ${(response.fetch.bytes / 1024).toFixed(1)}KB${response.fetch.truncated ? ' (1MB에서 잘림)' : ''} · ${(response.fetch.elapsedMs / 1000).toFixed(2)}초 · ${response.fetch.charset}`
                    : response.mode === 'html'
                      ? '붙여넣은 HTML 소스 기준'
                      : 'AI 취재노트 내장 샘플 HTML 기준'}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <ScoreRing score={analysis.score} grade={analysis.grade} />
                <div className="min-w-[8.5rem] space-y-1.5">
                  {analysis.subscores.map((s) => (
                    <div key={s.id}>
                      <div className="flex items-baseline justify-between gap-2 text-[11px]">
                        <span className="text-fg-soft">{s.label}</span>
                        <span className="tnum font-mono text-fg-muted">
                          {s.score}/{s.max}
                        </span>
                      </div>
                      <div className="mt-0.5 h-1.5 w-full overflow-hidden rounded-full bg-track-fill/60">
                        <div className="h-full rounded-full bg-accent" style={{ width: `${Math.round((s.score / s.max) * 100)}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <p className="mt-3 text-[11px] leading-relaxed text-fg-muted">
              점수 = 기본 메타 20 · 구조화 데이터 25 · 콘텐츠 구조 15 · 로컬 신호(전화·주소·영업시간·가격) 15 · GenRank 질문 커버리지 25. AI 6곳의 실제 언급은 GenRank.com {categoryName || '업종'} 4주 데이터와 교차 검증합니다.
            </p>
          </div>

          {/* Before */}
          <div className="rounded-2xl border border-line bg-surface/60 p-4 sm:p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-neg-text">Before · 현재 페이지</p>
                <h3 className="mt-0.5 font-display text-base font-bold text-fg sm:text-lg">AI 크롤러가 지금 이 페이지에서 추출하는 것</h3>
              </div>
              <div className="flex flex-wrap gap-1.5 text-[11px]">
                <span className="tnum rounded-lg bg-pos-soft px-2 py-0.5 font-semibold text-pos-text ring-1 ring-pos-line">통과 {analysis.checks.filter((c) => c.status === 'pass').length}</span>
                <span className="tnum rounded-lg bg-warn-soft px-2 py-0.5 font-semibold text-warn-text ring-1 ring-warn-line">주의 {analysis.checks.filter((c) => c.status === 'warn').length}</span>
                <span className="tnum rounded-lg bg-neg-soft px-2 py-0.5 font-semibold text-neg-text ring-1 ring-neg-line">누락 {analysis.checks.filter((c) => c.status === 'fail').length}</span>
              </div>
            </div>

            <div className="mt-3 rounded-xl border border-line bg-inset p-3">
              <p className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-fg-muted">AI가 읽는 요약 (Extracted Summary)</p>
              <ul className="mt-1.5 space-y-1">
                {analysis.aiSummary.map((line, i) => (
                  <li key={i} className="break-words text-[12.5px] leading-relaxed text-fg-soft">
                    <span className="text-accent">▸</span> {line}
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {analysis.checks
                .filter((c) => c.id !== 'coverage')
                .map((c) => (
                  <div key={c.id} className="flex items-start gap-2 rounded-xl border border-line bg-fill-1 px-3 py-2">
                    <span className="mt-0.5 text-xs" aria-hidden="true">
                      {STATUS_ICON[c.status]}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <span className={`rounded-md px-1.5 py-0.5 text-[11px] font-semibold ring-1 ${STATUS_STYLE[c.status]}`}>{c.label}</span>
                        <span className="tnum font-mono text-[10.5px] text-fg-muted">
                          {c.points}/{c.max}
                        </span>
                      </div>
                      <p className="mt-1 break-words text-[11.5px] leading-relaxed text-fg-soft">{c.detail}</p>
                    </div>
                  </div>
                ))}
            </div>

            {analysis.headings.list.length > 0 ? (
              <div className="mt-3">
                <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-fg-muted">헤딩 구조 (H1~H3)</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {analysis.headings.list.slice(0, 10).map((h, i) => (
                    <span key={i} className="inline-flex max-w-full items-center gap-1 rounded-lg border border-line bg-fill-1 px-2 py-1 text-[11px] text-fg-soft">
                      <span className="rounded bg-fill-2 px-1 font-mono text-[10.5px] text-fg-muted">H{h.level}</span>
                      <span className="max-w-[16rem] truncate">{h.text}</span>
                    </span>
                  ))}
                </div>
              </div>
            ) : null}

            {analysis.jsonLd.mainTypes.length > 0 ? (
              <div className="mt-3">
                <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-fg-muted">발견한 Schema.org 타입</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {analysis.jsonLd.mainTypes.map((t) => (
                    <span key={t} className="rounded-lg border border-data-line bg-data-soft px-2 py-1 font-mono text-[11px] text-data-text">
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            ) : null}
          </div>

          {/* Coverage */}
          <div className="rounded-2xl border border-line bg-surface/60 p-4 sm:p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-accent">GenRank Cross-check</p>
                <h3 className="mt-0.5 font-display text-base font-bold text-fg sm:text-lg">미언급 질문 커버리지 — 이 페이지가 그 질문에 답하고 있나?</h3>
              </div>
              {analysis.coverage.length > 0 ? (
                <div className="flex flex-wrap gap-1.5 text-[11px]">
                  <span className="tnum rounded-lg bg-pos-soft px-2 py-0.5 font-semibold text-pos-text ring-1 ring-pos-line">⭕ {analysis.coverageSummary.covered}</span>
                  <span className="tnum rounded-lg bg-warn-soft px-2 py-0.5 font-semibold text-warn-text ring-1 ring-warn-line">⚠️ {analysis.coverageSummary.partial}</span>
                  <span className="tnum rounded-lg bg-neg-soft px-2 py-0.5 font-semibold text-neg-text ring-1 ring-neg-line">❌ {analysis.coverageSummary.missing}</span>
                </div>
              ) : null}
            </div>
            {analysis.coverage.length === 0 ? (
              <p className="mt-3 text-sm text-fg-soft">GenRank 질문 컨텍스트가 없어 커버리지를 계산하지 못했습니다.</p>
            ) : (
              <ul className="mt-3 space-y-2.5">
                {analysis.coverage.map((c, i) => (
                  <li key={`${c.slug ?? 'q'}-${i}`} className="rounded-xl border border-line bg-fill-1 p-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="break-keep text-[13.5px] font-semibold leading-snug text-fg">“{c.text}”</p>
                      </div>
                      <span className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ${VERDICT_STYLE[c.verdict]}`}>
                        {VERDICT_ICON[c.verdict]} {VERDICT_TEXT[c.verdict]}
                        <span className="tnum font-mono">{c.score}</span>
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-track-fill/60">
                      <div
                        className={`h-full rounded-full ${c.verdict === 'covered' ? 'bg-pos' : c.verdict === 'partial' ? 'bg-warn' : 'bg-neg'}`}
                        style={{ width: `${Math.max(4, c.score)}%` }}
                      />
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {c.keywords.map((k) => {
                        const hit = k.inBody || k.inHeadings || k.inSchema;
                        const low = k.weight < 0.5;
                        return (
                          <span
                            key={k.stem}
                            title={`본문 ${k.inBody ? '✓' : '✗'} · 헤딩 ${k.inHeadings ? '✓' : '✗'} · 스키마 ${k.inSchema ? '✓' : '✗'}${low ? ' · 브랜드·업종 공통어(낮은 가중치)' : ''}`}
                            className={`tnum inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[11px] ${
                              hit ? 'border-pos-line bg-pos-soft text-pos-text' : 'border-neg-line bg-neg-soft text-neg-text'
                            } ${low ? 'opacity-70' : ''}`}
                          >
                            <span aria-hidden="true">{hit ? '●' : '○'}</span>
                            {k.stem}
                          </span>
                        );
                      })}
                    </div>
                    <p className="mt-1.5 text-[11.5px] leading-relaxed text-fg-soft">{c.advice}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* After */}
          {after ? (
            <div className="rounded-2xl border border-pos-line/70 bg-gradient-to-br from-pos-soft/60 via-surface/70 to-transparent p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-pos-text">After · 보강 시뮬레이션</p>
                  <h3 className="mt-0.5 font-display text-base font-bold text-fg sm:text-lg">맞춤 JSON-LD + FAQ를 넣으면 AI가 이렇게 읽습니다</h3>
                  <p className="mt-1 max-w-3xl text-[12.5px] leading-relaxed text-fg-soft">
                    아래 코드를 페이지의 <code className="rounded bg-fill-2 px-1 font-mono text-[11px]">&lt;/body&gt;</code> 직전에 넣은 HTML을 같은 분석기로 다시 실행한 결과입니다(예상치).
                    보강 FAQ {after.faqItems.length}문항 · 치환 필요 자리 <strong className="text-fg">{after.placeholders.length}개</strong>.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <div className="rounded-xl border border-pos-line bg-surface/80 px-3 py-2 text-center">
                    <p className="font-mono text-[10.5px] uppercase tracking-wider text-fg-muted">Before</p>
                    <p className="tnum font-display text-xl font-extrabold text-fg">{after.beforeScore}</p>
                  </div>
                  <span className="font-display text-lg text-pos-text" aria-hidden="true">
                    →
                  </span>
                  <div className="rounded-xl border border-pos-line bg-surface/80 px-3 py-2 text-center">
                    <p className="font-mono text-[10.5px] uppercase tracking-wider text-fg-muted">After</p>
                    <p className="tnum font-display text-xl font-extrabold text-pos-text">{after.afterScore}</p>
                  </div>
                  <span className="tnum rounded-lg bg-pos-soft px-2.5 py-1 text-[12px] font-bold text-pos-text ring-1 ring-pos-line">
                    {after.delta >= 0 ? '+' : ''}
                    {after.delta}점 · 등급 {response.analysis.grade} → {after.after.grade}
                  </span>
                </div>
              </div>

              {after.transitions.length > 0 ? (
                <div className="mt-3 grid gap-1.5 sm:grid-cols-2">
                  {after.transitions.map((t, i) => (
                    <div key={i} className="flex items-center gap-2 rounded-xl border border-line bg-surface/70 px-3 py-2 text-[12px]">
                      <span className={`shrink-0 rounded-md px-1.5 py-0.5 ring-1 ${VERDICT_STYLE[t.before]}`}>
                        {VERDICT_ICON[t.before]} {t.scoreBefore}
                      </span>
                      <span className="text-fg-muted" aria-hidden="true">
                        →
                      </span>
                      <span className={`shrink-0 rounded-md px-1.5 py-0.5 font-semibold ring-1 ${VERDICT_STYLE[t.after]}`}>
                        {VERDICT_ICON[t.after]} {t.scoreAfter}
                      </span>
                      <span className="min-w-0 flex-1 truncate text-fg-soft">{t.text}</span>
                    </div>
                  ))}
                </div>
              ) : null}

              <div className="mt-4 grid gap-4 lg:grid-cols-12">
                <div className="min-w-0 lg:col-span-8">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex gap-1.5" role="tablist" aria-label="보강 코드 종류">
                      <button
                        type="button"
                        role="tab"
                        aria-selected={codeTab === 'jsonld'}
                        onClick={() => setCodeTab('jsonld')}
                        className={`rounded-lg border px-2.5 py-1.5 text-[11.5px] font-semibold transition-colors ${codeTab === 'jsonld' ? 'border-accent/60 bg-accent/15 text-fg' : 'border-line bg-fill-1 text-fg-soft hover:border-line-strong hover:text-fg'}`}
                      >
                        🧩 JSON-LD ({after.jsonLdCode.length.toLocaleString('ko-KR')}자)
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={codeTab === 'faq'}
                        onClick={() => setCodeTab('faq')}
                        className={`rounded-lg border px-2.5 py-1.5 text-[11.5px] font-semibold transition-colors ${codeTab === 'faq' ? 'border-accent/60 bg-accent/15 text-fg' : 'border-line bg-fill-1 text-fg-soft hover:border-line-strong hover:text-fg'}`}
                      >
                        ❓ FAQ HTML ({after.faqHtml.length.toLocaleString('ko-KR')}자)
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => copyText(activeCode, codeTab)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-accent-strong to-accent px-3 py-1.5 text-[12px] font-semibold text-white transition-all hover:brightness-110 active:scale-[0.98]"
                      >
                        {copied === codeTab ? '✓ 복사됨' : '📋 코드 복사'}
                      </button>
                      <button
                        type="button"
                        onClick={() => downloadCode(`${fileBase}-${codeTab === 'jsonld' ? 'jsonld.jsonld' : 'faq.html'}`, activeCode)}
                        className="rounded-xl border border-line bg-fill-2 px-3 py-1.5 text-[12px] font-medium text-fg-soft transition-colors hover:border-line-strong hover:text-fg"
                      >
                        ⬇ 파일 저장
                      </button>
                    </div>
                  </div>
                  <pre
                    tabIndex={0}
                    aria-label={codeTab === 'jsonld' ? '생성된 JSON-LD 코드' : '생성된 FAQ HTML 코드'}
                    className="mt-2 max-h-[320px] w-full max-w-full overflow-auto rounded-xl border border-line bg-inset p-3 font-mono text-[11.5px] leading-relaxed text-fg-soft"
                  >
                    {activeCode}
                  </pre>
                </div>

                <div className="min-w-0 space-y-3 lg:col-span-4">
                  <div className="rounded-xl border border-line bg-surface/70 p-3">
                    <p className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-fg-muted">치환 필요 자리 ({after.placeholders.length})</p>
                    {after.placeholders.length === 0 ? (
                      <p className="mt-1 text-[12px] text-fg-soft">[대괄호] 자리가 없습니다 — 감지된 실제 정보로 채워졌습니다.</p>
                    ) : (
                      <ul className="mt-1.5 flex flex-wrap gap-1.5">
                        {after.placeholders.map((p) => (
                          <li key={p} className="rounded-md border border-warn-line bg-warn-soft px-1.5 py-0.5 font-mono text-[10.5px] text-warn-text">
                            {p}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                  <div className="rounded-xl border border-line bg-surface/70 p-3">
                    <p className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-fg-muted">함께 고칠 메타 제안</p>
                    <dl className="mt-1.5 space-y-1.5 text-[12px] leading-relaxed">
                      <div>
                        <dt className="text-[10.5px] font-semibold text-fg-muted">title</dt>
                        <dd className="break-words text-fg-soft">{after.metaSuggestions.title}</dd>
                      </div>
                      <div>
                        <dt className="text-[10.5px] font-semibold text-fg-muted">meta description</dt>
                        <dd className="break-words text-fg-soft">{after.metaSuggestions.description}</dd>
                      </div>
                      {after.metaSuggestions.canonical ? (
                        <div>
                          <dt className="text-[10.5px] font-semibold text-fg-muted">canonical</dt>
                          <dd className="break-all font-mono text-[11px] text-fg-soft">{after.metaSuggestions.canonical}</dd>
                        </div>
                      ) : null}
                    </dl>
                  </div>
                  <ul className="space-y-1 text-[11px] leading-relaxed text-fg-muted">
                    {after.notes.map((note, i) => (
                      <li key={i}>· {note}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          ) : null}

          <p className="font-mono text-[11px] leading-relaxed text-fg-muted">
            근거: 입력하신 공개 페이지의 HTML 실측 + GenRank.com {categoryName || '업종'} 질문 {gapQuestions.length}개 교차 검증 · 진단 결과는 서버에 저장하지 않습니다.
          </p>
        </>
      ) : null}

      {/* toast */}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-4 z-[70] flex justify-center px-4">
        {toast ? (
          <p className="rounded-full border border-line-strong bg-surface-3/95 px-4 py-2 text-xs font-medium text-fg elev-toast backdrop-blur">{toast}</p>
        ) : null}
      </div>
    </div>
  );
}

function ScoreRing({ score, grade }: { score: number; grade: 'A' | 'B' | 'C' | 'D' }) {
  const radius = 30;
  const circumference = 2 * Math.PI * radius;
  const dash = (Math.max(0, Math.min(100, score)) / 100) * circumference;
  const stroke = grade === 'A' ? 'var(--pos)' : grade === 'B' ? 'var(--accent)' : grade === 'C' ? 'var(--warn)' : 'var(--neg)';
  return (
    <div className="relative h-[84px] w-[84px] shrink-0" role="img" aria-label={`AI 가독성 점수 ${score}점, 등급 ${grade}`}>
      <svg viewBox="0 0 84 84" className="h-full w-full -rotate-90">
        <circle cx="42" cy="42" r={radius} fill="none" stroke="var(--chart-track)" strokeWidth="7" />
        <circle cx="42" cy="42" r={radius} fill="none" stroke={stroke} strokeWidth="7" strokeLinecap="round" strokeDasharray={`${dash} ${circumference - dash}`} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="tnum font-display text-2xl font-extrabold leading-none text-fg">{score}</span>
        <span className="mt-0.5 font-mono text-[10.5px] uppercase tracking-wider text-fg-muted">등급 {grade}</span>
      </div>
    </div>
  );
}
