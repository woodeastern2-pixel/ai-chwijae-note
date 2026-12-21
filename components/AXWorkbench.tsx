'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { AxContext } from '@/lib/ax/context';
import { DRAFT_FORMATS, buildPrompt, generateDraft, targetLabel, type DraftFormat, type DraftTarget } from '@/lib/ax/drafts';
import { Disclaimer } from './Disclaimer';

interface AXWorkbenchProps {
  ctx: AxContext;
  initialRequest?: { target: DraftTarget; nonce: number } | null;
}

type CopiedState = 'none' | 'draft' | 'prompt';

/**
 * "AI 액션 워크벤치": every prescription card / question gap can spawn a ready-to-edit
 * Naver blog draft, FAQ text, JSON-LD schema, or AEO checklist — generated 100% locally
 * from the note's GenRank data (works in the API-key-free demo), plus a copyable AI prompt.
 */
export function AXWorkbench({ ctx, initialRequest = null }: AXWorkbenchProps) {
  const [open, setOpen] = useState(false);
  const [target, setTarget] = useState<DraftTarget | null>(null);
  const [format, setFormat] = useState<DraftFormat>('blog');
  const [draftText, setDraftText] = useState('');
  const [draftTitle, setDraftTitle] = useState('');
  const [draftFile, setDraftFile] = useState('draft.txt');
  const [copied, setCopied] = useState<CopiedState>('none');
  const [toast, setToast] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const toastTimer = useRef<number | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  const openDraft = useCallback(
    (nextTarget: DraftTarget, nextFormat?: DraftFormat) => {
      const fmt = nextFormat ?? format;
      const res = generateDraft(ctx, nextTarget, fmt);
      setTarget(nextTarget);
      setFormat(fmt);
      setDraftText(res.text);
      setDraftTitle(res.title);
      setDraftFile(res.filename);
      setCopied('none');
      setOpen(true);
      window.setTimeout(() => textareaRef.current?.focus({ preventScroll: true }), 60);
    },
    [ctx, format],
  );

  useEffect(() => {
    if (initialRequest?.target) {
      openDraft(initialRequest.target, 'blog');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialRequest?.nonce]);

  async function copyToClipboard(value: string): Promise<boolean> {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(value);
        return true;
      }
    } catch {
      // fall through to legacy path
    }
    try {
      const ta = document.createElement('textarea');
      ta.value = value;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  }

  async function handleCopyDraft() {
    const ok = await copyToClipboard(draftText);
    if (ok) {
      setCopied('draft');
      window.setTimeout(() => setCopied((c) => (c === 'draft' ? 'none' : c)), 2000);
      showToast('초안이 클립보드에 복사되었습니다');
    } else {
      showToast('복사에 실패했습니다 — 본문을 직접 선택해 복사해 주세요');
    }
  }

  async function handleCopyPrompt(nextTarget: DraftTarget) {
    const prompt = buildPrompt(ctx, nextTarget);
    const ok = await copyToClipboard(prompt);
    if (ok) {
      setCopied('prompt');
      window.setTimeout(() => setCopied((c) => (c === 'prompt' ? 'none' : c)), 2000);
      showToast('AI 프롬프트가 복사되었습니다 — ChatGPT·Claude에 붙여넣어 보세요');
    } else {
      showToast('복사에 실패했습니다 — 다시 시도해 주세요');
    }
  }

  function switchFormat(nextFormat: DraftFormat) {
    if (!target) {
      setFormat(nextFormat);
      return;
    }
    const res = generateDraft(ctx, target, nextFormat);
    setFormat(nextFormat);
    setDraftText(res.text);
    setDraftTitle(res.title);
    setDraftFile(res.filename);
    setCopied('none');
  }

  function resetDraft() {
    if (!target) return;
    const res = generateDraft(ctx, target, format);
    setDraftText(res.text);
    setCopied('none');
  }

  function downloadDraft() {
    try {
      const blob = new Blob([draftText], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = draftFile;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      showToast('다운로드를 시작하지 못했습니다');
    }
  }

  const gapQuestions = [...ctx.questions].filter((q) => q.inclusionRate < 1).sort((a, b) => a.inclusionRate - b.inclusionRate).slice(0, 6);
  const activeFormat = DRAFT_FORMATS.find((f) => f.id === format) ?? DRAFT_FORMATS[0];
  const hasActions = ctx.actions.length > 0;

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      {/* left: prescription cards + question gaps */}
      <div className="space-y-4 lg:col-span-7">
        <div className="rounded-2xl border border-accent/25 bg-gradient-to-br from-accent/[0.09] to-transparent p-4">
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-accent">✨ AX Action Workbench</p>
          <h3 className="mt-1.5 font-display text-lg font-bold leading-snug text-fg sm:text-xl">처방을 누르면 바로 쓸 수 있는 초안이 나옵니다</h3>
          <p className="mt-1.5 text-sm leading-relaxed text-fg-soft">
            각 카드의 <strong className="text-fg">관찰</strong>(GenRank.com 응답의 사실)과 <strong className="text-fg">추천 행동</strong>(가설)을 근거로 네이버 블로그 초안 · 공식 FAQ ·
            JSON-LD 구조화 데이터 · AI 검색 최적화 체크리스트를 이 브랜드의 실제 수치(부족한 출처 유형, 1위가 인용된 도메인, 미언급 질문)로 조합해 만듭니다. API 키 없이 데모에서도
            동작합니다.
          </p>
        </div>

        {!hasActions ? (
          <p className="rounded-xl border border-dashed border-line px-4 py-5 text-sm text-fg-soft">
            이 업종의 이번 주 데이터가 부족해 처방 카드를 만들지 못했습니다. 왼쪽의 인용 출처 맵을 먼저 확인해 보세요.
          </p>
        ) : null}

        {ctx.actions.map((card, index) => {
          const active = target?.kind === 'card' && target.id === card.id;
          return (
            <article
              key={card.id}
              className={`print-break-avoid rounded-2xl border p-4 transition-colors sm:p-5 ${
                active ? 'border-accent/55 bg-accent/[0.07]' : 'border-line bg-surface/60'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="bg-gradient-to-r from-cyan-300 to-accent bg-clip-text font-display text-3xl font-extrabold leading-none text-transparent">
                    0{index + 1}
                  </span>
                  <span className="rounded-full border border-line-strong bg-white/[0.05] px-2.5 py-1 text-[11px] font-semibold text-fg-soft">{card.badge}</span>
                </div>
                <span className="font-mono text-[11px] text-fg-muted">처방 {index + 1} / {ctx.actions.length}</span>
              </div>
              <h4 className="mt-2.5 font-display text-[17px] font-bold leading-snug text-fg sm:text-lg">{card.title}</h4>

              <div className="mt-3 rounded-xl border-l-2 border-line-strong bg-white/[0.025] px-3.5 py-2.5">
                <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-fg-muted">관찰 · Observed</p>
                <ul className="mt-1.5 space-y-1">
                  {card.observation.map((line, i) => (
                    <li key={i} className="text-[13px] leading-relaxed text-fg-soft">
                      {line}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-2.5 rounded-xl border-l-2 border-data bg-data/[0.07] px-3.5 py-2.5">
                <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-data">추천 행동 · This week</p>
                <p className="mt-1.5 text-sm font-semibold leading-relaxed text-fg">{card.action}</p>
                {card.actionDetail && card.actionDetail.length > 0 ? (
                  <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs leading-relaxed text-fg-soft">
                    {card.actionDetail.map((detail, i) => (
                      <li key={i}>{detail}</li>
                    ))}
                  </ul>
                ) : null}
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => openDraft({ kind: 'card', id: card.id })}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-accent-strong to-accent px-3.5 py-2 text-[13px] font-semibold text-white shadow-[0_10px_30px_-12px_rgba(99,102,241,0.9)] transition-all hover:brightness-110 active:scale-[0.98]"
                >
                  ✨ AI 맞춤 초안 생성
                </button>
                <button
                  type="button"
                  onClick={() => handleCopyPrompt({ kind: 'card', id: card.id })}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-white/[0.04] px-3.5 py-2 text-[13px] font-medium text-fg-soft transition-colors hover:border-line-strong hover:text-fg"
                >
                  📋 프롬프트 복사
                </button>
                <span className="text-[11px] text-fg-muted">블로그 · FAQ · JSON-LD · 체크리스트</span>
              </div>

              <div className="mt-3 space-y-1.5 border-t border-line pt-2.5 text-[11px] leading-relaxed text-fg-muted">
                <p className="break-words font-mono">{card.evidence}</p>
                {card.links && card.links.length > 0 ? (
                  <p className="flex flex-wrap gap-x-3 gap-y-1">
                    {card.links.map((link) => {
                      let href: string | null = null;
                      try {
                        const parsed = new URL(link.url);
                        if (parsed.protocol === 'http:' || parsed.protocol === 'https:') href = parsed.toString();
                      } catch {
                        href = null;
                      }
                      return href ? (
                        <a key={link.url} href={href} target="_blank" rel="noopener noreferrer nofollow" className="font-semibold text-accent underline underline-offset-2">
                          {link.label} ↗
                        </a>
                      ) : null;
                    })}
                  </p>
                ) : null}
              </div>
            </article>
          );
        })}

        {gapQuestions.length > 0 ? (
          <section className="rounded-2xl border border-line bg-surface/60 p-4 sm:p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-display text-base font-bold text-fg">질문 갭 — 아직 모든 AI가 부르지 않는 질문</h3>
              <span className="font-mono text-[11px] text-fg-muted">언급률 낮은 순</span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-fg-soft">
              질문마다 [✨ 초안 생성]을 누르면 그 질문에 정면으로 답하는 블로그·FAQ·JSON-LD가 만들어집니다.
            </p>
            <ul className="mt-3 space-y-2">
              {gapQuestions.map((q) => (
                <li key={q.slug} className="rounded-xl border border-line bg-white/[0.02] p-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[13px] font-semibold leading-snug text-fg">“{q.text}”</p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px]">
                        <span className={`tnum rounded-md px-1.5 py-0.5 font-bold ${q.inclusionRate > 0 ? 'bg-amber-400/15 text-amber-200' : 'bg-rose-500/15 text-rose-300'}`}>
                          우리 언급률 {Math.round(q.inclusionRate * 100)}%
                        </span>
                        {q.missedSurfaces.length > 0 ? (
                          <span className="text-fg-muted">빠진 AI: {q.missedSurfaces.join(', ')}</span>
                        ) : null}
                      </div>
                    </div>
                    <div className="flex shrink-0 flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => openDraft({ kind: 'question', slug: q.slug })}
                        className="rounded-lg border border-accent/40 bg-accent/15 px-2.5 py-1.5 text-xs font-semibold text-fg transition-colors hover:bg-accent/25"
                      >
                        ✨ 초안 생성
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCopyPrompt({ kind: 'question', slug: q.slug })}
                        className="rounded-lg border border-line bg-white/[0.04] px-2.5 py-1.5 text-xs font-medium text-fg-soft transition-colors hover:border-line-strong hover:text-fg"
                      >
                        프롬프트
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <Disclaimer />
      </div>

      {/* right: draft viewer (sticky panel on desktop, bottom drawer on mobile) */}
      <div
        className={`${
          open
            ? 'fixed inset-x-0 bottom-0 z-50 max-h-[86vh] overflow-y-auto rounded-t-3xl border-t border-line-strong bg-surface-2 p-4 shadow-[0_-24px_80px_rgba(0,0,0,0.85)]'
            : 'hidden'
        } lg:static lg:col-span-5 lg:block lg:max-h-none lg:overflow-visible lg:rounded-2xl lg:border lg:border-line lg:bg-surface/60 lg:p-4 lg:shadow-none lg:sticky lg:top-[9.5rem] lg:self-start`}
      >
        <div className="flex items-center justify-between gap-2">
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-accent">✨ 생성된 초안</p>
          {open ? (
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-lg border border-line px-2 py-1 text-[11px] text-fg-soft hover:text-fg lg:hidden"
              aria-label="초안 닫기"
            >
              ✕ 닫기
            </button>
          ) : null}
        </div>

        {target ? (
          <>
            <h3 className="mt-1.5 font-display text-base font-bold leading-snug text-fg">{draftTitle || targetLabel(ctx, target)}</h3>
            <p className="mt-1 line-clamp-1 text-[11px] text-fg-muted">
              {activeFormat.icon} {activeFormat.label} · {activeFormat.hint}
            </p>

            <div className="mt-3 grid grid-cols-2 gap-1.5" role="tablist" aria-label="초안 형식">
              {DRAFT_FORMATS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  role="tab"
                  aria-selected={format === f.id}
                  onClick={() => switchFormat(f.id)}
                  className={`rounded-lg border px-2 py-1.5 text-left text-[11.5px] font-medium leading-tight transition-colors ${
                    format === f.id ? 'border-accent/60 bg-accent/15 text-fg' : 'border-line bg-white/[0.03] text-fg-soft hover:border-line-strong hover:text-fg'
                  }`}
                >
                  <span aria-hidden="true">{f.icon}</span> {f.label}
                </button>
              ))}
            </div>

            <textarea
              ref={textareaRef}
              value={draftText}
              onChange={(event) => setDraftText(event.target.value)}
              spellCheck={false}
              aria-label="생성된 초안 (편집 가능)"
              className="mt-3 min-h-[380px] w-full resize-y rounded-xl border border-line bg-canvas/70 p-3 text-[12.5px] leading-relaxed text-fg outline-none transition-colors focus:border-accent/60"
            />

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCopyDraft}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-accent-strong to-accent px-3.5 py-2 text-[13px] font-semibold text-white transition-all hover:brightness-110 active:scale-[0.98]"
              >
                {copied === 'draft' ? '✓ 복사됨' : '📋 초안 복사'}
              </button>
              <button
                type="button"
                onClick={downloadDraft}
                className="rounded-xl border border-line bg-white/[0.04] px-3 py-2 text-xs font-medium text-fg-soft transition-colors hover:border-line-strong hover:text-fg"
              >
                ⬇ 파일 저장
              </button>
              <button
                type="button"
                onClick={resetDraft}
                className="rounded-xl border border-line bg-white/[0.04] px-3 py-2 text-xs font-medium text-fg-soft transition-colors hover:border-line-strong hover:text-fg"
              >
                ↺ 초기화
              </button>
              <span className="tnum ml-auto font-mono text-[11px] text-fg-muted">{draftText.length.toLocaleString('ko-KR')}자</span>
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-fg-muted">
              초안은 자유롭게 편집할 수 있고, [대괄호] 자리를 실제 정보로 바꾼 뒤 발행하세요. 형식을 바꾸면 새 초안으로 다시 생성됩니다.
            </p>
          </>
        ) : (
          <div className="mt-3 rounded-xl border border-dashed border-line bg-white/[0.02] p-5 text-center">
            <p className="text-3xl" aria-hidden="true">✨</p>
            <p className="mt-2 text-sm font-semibold text-fg">처방 카드를 고르고 초안을 생성해 보세요</p>
            <p className="mt-1.5 text-xs leading-relaxed text-fg-soft">
              왼쪽에서 [✨ AI 맞춤 초안 생성]을 누르면 이 패널에 바로 쓸 수 있는 초안이 나타납니다. 오른쪽 위 형식 탭으로 같은 처방을 네 가지 산출물로 바꿔 만들 수 있습니다.
            </p>
            <ul className="mt-3 space-y-1.5 text-left text-[12px] text-fg-soft">
              {DRAFT_FORMATS.map((f) => (
                <li key={f.id} className="flex items-center gap-2 rounded-lg border border-line bg-white/[0.02] px-2.5 py-1.5">
                  <span aria-hidden="true">{f.icon}</span>
                  <span className="font-medium text-fg">{f.label}</span>
                  <span className="ml-auto text-[11px] text-fg-muted">{f.hint}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* toast */}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-4 z-[70] flex justify-center px-4">
        {toast ? (
          <p className="rounded-full border border-line-strong bg-surface-3/95 px-4 py-2 text-xs font-medium text-fg shadow-[0_16px_50px_rgba(0,0,0,0.7)] backdrop-blur">
            {toast}
          </p>
        ) : null}
      </div>
    </div>
  );
}
