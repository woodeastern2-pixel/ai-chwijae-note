'use client';

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import Link from 'next/link';
import { DraftText, PenCircleCheck, PenIcon, PenMissingBar, PenTextMark, type PenTextMarkKind } from '@/components/redpen/PenMarks';
import { DerivedCards, DerivedChips } from '@/components/redpen/DerivedMetrics';
import { InlineAuditSlim } from '@/components/redpen/InlineAuditSlim';
import { SheetActions } from '@/components/redpen/SheetActions';
import {
  NOTEBOOK_KEY,
  NOTEBOOK_SYNC_EVENT,
  getDraftProgress,
  parseNotebook,
  saveChecklistItem,
  saveDraftProgress,
  serializeNotebook,
  type DraftProgressEntry,
} from '@/lib/report/notebook';
import { evaluateDraft, type DraftEvaluation } from '@/lib/report/draftCheck';
import {
  redpenChecklistItem,
  redpenItemId,
  redpenSummary,
  splitExcerpt,
  type PenTone,
  type RedPenBrand,
  type RedPenSheet,
  type RedPenSurfaceLine,
} from '@/lib/report/redpen';
import { dotDate, formatNumber, formatScore, weekLabel } from '@/lib/report/format';

type Mode = 'original' | 'redpen' | 'draft';

/** v6.1 — 스위치는 한 단어만. 탭 안 부제·하단 설명 문장은 두지 않는다. */
const MODES: { id: Mode; label: string }[] = [
  { id: 'original', label: '원본' },
  { id: 'redpen', label: '빨간펜' },
  { id: 'draft', label: '고친 초안' },
];

const MEMO_BORDER: Record<PenTone, string> = {
  pos: 'border-pos-line',
  neg: 'border-accent',
  warn: 'border-warn-line',
  data: 'border-data-line',
};

/**
 * v6.3 빨간펜 드로잉 타임라인(ms).
 * 기계적인 95ms 등간격을 버리고 '읽고 긋는' 리듬으로 바꿨다.
 * - 화면에 들어온 카드부터 0 → 140 → 280ms 시차로 그어진다(IntersectionObserver).
 * - 화면 밖 카드는 잠가 두었다가 스크롤로 들어오는 순간 그 카드부터 다시 0 → 140 → 280ms.
 * - 오른쪽 메모는 펜이 획의 70% 를 그은 순간 툭 붙는다(획이 끝나기를 기다리지 않는다).
 */
const PEN_STAGGER_MS = 140;
const NOTE_AT_DRAW_RATIO = 0.7;
const MARK_DRAW_MS: Record<PenTextMarkKind, number> = { circle: 560, underline: 360, strike: 380 };
const BAR_DRAW_MS = 480;
const FALLBACK_DRAW_MS = 360; // 통계 줄 등 원문 획 없이 메모 아이콘만 그어질 때
/** 카드마다 펜이 놓인 각도(deg)를 미세하게 흔들어 손글씨 느낌을 준다. */
const PEN_TILTS = [-1.6, 1.2, -0.9, 1.5, -1.1, 0.8];

function Chevron() {
  return (
    <svg aria-hidden="true" viewBox="0 0 12 12" className="h-3 w-3 shrink-0 transition-transform duration-200 group-open:rotate-180">
      <path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

interface RedPenDeskProps {
  brands: RedPenBrand[];
  weekStart: string;
  methodologyVersion: string;
  nextEdition?: { version: string; effective_from: string } | null;
  /** home = 브랜드 탭 + 질문 드롭다운 · note = 브랜드 상세 페이지 안에 삽입 */
  variant?: 'home' | 'note';
  initialBrandId?: string;
  initialQuestionSlug?: string;
  initialMode?: Mode;
  /** 저장된 주간 스냅샷으로 연 화면인지 (교정지 안 현장검증 링크에 demo=1 전달) */
  demo?: boolean;
  /** note 변형: 교정지 안 슬림 진단에서 '전체 진단 열기'를 누르면 상세 페이지의 현장검증 탭으로 전환 */
  onOpenAudit?: () => void;
}

function NotebookBadge({
  hydrated,
  previous,
  current,
}: {
  hydrated: boolean;
  previous: DraftProgressEntry | null;
  current: { rank: number | null; mentions4w: number; trials4w: number; matched: number; total: number };
}) {
  if (!hydrated) return null;
  const base = 'inline-flex items-center gap-1 rounded-sm border px-1.5 py-0.5 font-mono text-[10px] leading-none';
  const rankText = current.rank !== null ? `${current.rank}위` : '순위 밖';
  if (!previous) {
    return (
      <span data-notebook-badge="first" className={`${base} border-data-line bg-data-soft text-data-text`}>
        수첩 첫 기록 저장됨 · {rankText} · 언급 {formatNumber(current.mentions4w)}/{formatNumber(current.trials4w)}회 · 충족도 {current.matched}/{current.total}
      </span>
    );
  }
  const rankDelta = previous.rank !== null && current.rank !== null ? previous.rank - current.rank : null;
  const mentionDelta = current.mentions4w - previous.mentions4w;
  const matchedDelta = current.matched - previous.matched;
  const changed = (rankDelta !== null && rankDelta !== 0) || mentionDelta !== 0 || matchedDelta !== 0;
  if (!changed) {
    return (
      <span data-notebook-badge="same" className={`${base} border-line bg-fill-1 text-fg-muted`}>
        수첩 지난 열람과 같음 · {rankText} · 언급 {formatNumber(current.mentions4w)}회 · 충족도 {current.matched}/{current.total}
      </span>
    );
  }
  return (
    <span data-notebook-badge="changed" className={`${base} border-accent-line bg-accent-soft text-accent`}>
      수첩 지난 열람 대비
      {rankDelta !== null && rankDelta !== 0 ? ` · 순위 ${previous.rank}→${current.rank} ${rankDelta > 0 ? `▲${rankDelta}` : `▼${Math.abs(rankDelta)}`}` : null}
      {mentionDelta !== 0 ? ` · 언급 ${formatNumber(previous.mentions4w)}→${formatNumber(current.mentions4w)}` : null}
      {matchedDelta !== 0 ? ` · 충족도 ${previous.matched}/${previous.total}→${current.matched}/${current.total}` : null}
    </span>
  );
}

function LineRow({ line, redpen, index, revealDelay }: {
  line: RedPenSurfaceLine;
  redpen: boolean;
  index: number;
  /** 화면에 들어온 순간 정해지는 지연(ms). null 이면 아직 화면 밖 — 획과 메모를 잠가 둔다. */
  revealDelay: number | null;
}) {
  const revealed = revealDelay !== null;
  const delay = revealDelay ?? 0;
  const statsOnly = line.status === 'stats' || line.status === 'none';
  const rate = line.trials4w > 0 ? Math.round((line.mentions4w / line.trials4w) * 100) : 0;
  const mark = line.mark;
  const missed = redpen && mark !== null && mark.tone === 'neg';
  const tilt = PEN_TILTS[index % PEN_TILTS.length];

  // 원문 위에 긋는 빨간펜: 1위로 꼽혔으면 동그라미 · 언급됐지만 순위가 낮으면 밑줄 · 누락이면 1위 경쟁사 이름에 취소선
  const textMark: PenTextMarkKind | null =
    redpen && line.excerpt && line.targetName && !statsOnly
      ? line.mentionsUs
        ? line.usRank === 1 || line.usRank === null
          ? 'circle'
          : 'underline'
        : 'strike'
      : null;
  const hit = textMark && line.targetName ? splitExcerpt(line.excerpt, [line.targetName]) : null;
  const drawMs = Math.max(textMark ? MARK_DRAW_MS[textMark] : 0, missed ? BAR_DRAW_MS : 0, FALLBACK_DRAW_MS);
  // 오른쪽 여백 판정 메모는 획이 70% 쯤 그어질 때 툭 붙는다.
  const noteDelay = delay + Math.round(drawMs * NOTE_AT_DRAW_RATIO);

  return (
    <li
      data-pen-row={index}
      className={`relative px-4 py-5 sm:px-6 sm:py-6${redpen && !revealed ? ' pen-pending' : ''}`}
      style={{ '--pen-tilt': `${tilt}deg` } as CSSProperties}
    >
      {missed ? <PenMissingBar delay={delay} /> : null}
      <div className="grid gap-x-6 gap-y-2.5 sm:grid-cols-[minmax(0,1fr)_12.5rem]">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="grid h-5 min-w-5 place-items-center border border-line-strong px-1 font-mono text-[10.5px] font-bold leading-none text-fg">
              {line.glyph}
            </span>
            <span className="font-display text-[15px] font-bold leading-none text-fg">{line.aiName}</span>
          </div>

          {!statsOnly ? (
            line.excerpt ? (
              <p className="mt-3 break-keep text-[15px] leading-[1.85] text-fg-soft">
                {hit && textMark ? (
                  <>
                    {hit.before}
                    <span
                      className={`pen-marked${textMark === 'circle' ? ' pen-circled' : ''}`}
                      data-mark={textMark}
                    >
                      {hit.hit}
                      <PenTextMark kind={textMark} delay={delay} tilt={tilt} />
                    </span>
                    {hit.after}
                  </>
                ) : (
                  line.excerpt
                )}
                {line.excerptTruncated ? ' …' : ''}
              </p>
            ) : (
              <p className="mt-3 text-[13px] text-fg-muted">응답 원문이 기록되지 않았습니다.</p>
            )
          ) : (
            <div className="mt-3.5 flex items-center gap-3">
              <div className="h-1.5 w-[11.5rem] max-w-[55%] overflow-hidden bg-fill-2">
                <div className="h-full bg-data" style={{ width: `${rate}%` }} />
              </div>
              <span className="tnum text-[12.5px] text-fg-soft">
                {line.mentions4w}/{line.trials4w}회 ({rate}%)
              </span>
            </div>
          )}
        </div>

        {/* 여백 주석 — 빨간펜 모드에서는 핵심 메모 한 줄만, 원본 모드에서는 짧은 판정만 */}
        {mark ? (
          redpen ? (
            <aside
              className={`pen-note border-l-2 pl-3.5 sm:mt-0 ${MEMO_BORDER[mark.tone]}`}
              style={{ '--pen-delay': `${noteDelay}ms` } as CSSProperties}
            >
              <div className="flex items-start gap-2">
                <PenIcon kind={mark.kind} delay={noteDelay + 30} size={18} />
                <p className="break-keep font-display text-[13.5px] font-bold leading-snug text-fg">{mark.label}</p>
              </div>
            </aside>
          ) : (
            <p className="break-keep font-mono text-[11.5px] leading-snug text-fg-soft sm:text-right">
              {line.mentionsUs
                ? `꼽았다${line.usRank ? ` · ${line.usRank}위` : ''}`
                : line.status === 'ok'
                  ? '빼먹음'
                  : line.status === 'stats'
                    ? `4주 ${line.mentions4w}회`
                    : '응답 없음'}
            </p>
          )
        ) : (
          <div className="hidden sm:block" />
        )}
      </div>

      {/* 작은 칩(언급한 브랜드·인용 도메인·4주 횟수·판정 근거)은 기본 숨김 — 필요할 때만 펼친다 */}
      {!statsOnly ? (
        <details className="group mt-3">
          <summary className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-[0.12em] text-fg-muted transition-colors hover:text-fg">
            출처·순위 보기 <Chevron />
          </summary>
          <div className="mt-2 space-y-1.5 border-l-2 border-line pl-3.5 text-[12px] leading-relaxed text-fg-soft">
            {redpen && mark ? <p>{mark.note}</p> : null}
            <p className="tnum font-mono text-[11px] text-fg-muted">
              최근 4주 언급 {line.mentions4w}/{line.trials4w}회
              {line.resultWeekStart ? ` · ${weekLabel(line.resultWeekStart)} 응답 원문` : ''}
            </p>
            <p>
              <span className="mr-1 font-mono text-[11px] text-fg-muted">언급한 브랜드</span>
              {line.entities.length > 0 ? (
                <>
                  {line.entities.slice(0, 5).map((e) => (
                    <span
                      key={`${e.name}-${e.rank}`}
                      className={`mr-1 inline-block ${
                        e.isUs ? 'font-semibold text-fg' : 'text-fg-soft'
                      }`}
                    >
                      {e.name}
                      {e.rank > 0 ? <span className="tnum font-mono text-[11px] text-fg-muted"> {e.rank}위</span> : null}
                    </span>
                  ))}
                  {line.entities.length > 5 ? <span className="text-fg-muted">외 {line.entities.length - 5}곳</span> : null}
                </>
              ) : (
                <span className="text-fg-muted">없음 — 브랜드 이름 없는 답변</span>
              )}
            </p>
            <p>
              <span className="mr-1 font-mono text-[11px] text-fg-muted">인용</span>
              {line.citations.length > 0 ? (
                <>
                  {line.citations.slice(0, 6).map((c) => (
                    <span key={c.domain} className="mr-1.5 inline-block">
                      {c.domain}
                      {c.count > 1 ? <span className="tnum font-mono text-[11px] text-fg-muted"> ×{c.count}</span> : null}
                    </span>
                  ))}
                  {line.citations.length > 6 ? <span className="text-fg-muted">외 {line.citations.length - 6}곳</span> : null}
                </>
              ) : (
                <span className="text-fg-muted">없음</span>
              )}
            </p>
          </div>
        </details>
      ) : null}
    </li>
  );
}

function SheetBody({
  sheet,
  mode,
  onCopy,
  onSave,
  copied,
  saved,
  brandId,
  showDeskLink,
  draftText,
  onDraftChange,
  evaluation,
  autoEvaluation,
}: {
  sheet: RedPenSheet;
  mode: Mode;
  onCopy: () => void;
  onSave: () => void;
  copied: boolean;
  saved: boolean;
  brandId: string;
  showDeskLink: boolean;
  draftText: string;
  onDraftChange: (text: string) => void;
  evaluation: DraftEvaluation;
  autoEvaluation: DraftEvaluation;
}) {
  const redpen = mode === 'redpen';
  const listRef = useRef<HTMLOListElement>(null);
  // 카드 index → 그 카드가 화면에 들어온 순간의 시작 지연(ms). 없으면 아직 화면 밖.
  const [reveal, setReveal] = useState<Record<number, number>>({});

  // v6.3 — 화면에 보이는 상위 카드부터 차례로 깨운다. 아래 카드는 스크롤로 들어올 때 같은 리듬으로.
  useEffect(() => {
    if (!redpen) return;
    const root = listRef.current;
    if (!root) return;
    const rows = Array.from(root.querySelectorAll<HTMLElement>('[data-pen-row]'));
    if (rows.length === 0) return;
    const assign = (targets: HTMLElement[]) => {
      setReveal((prev) => {
        const fresh = targets.filter((el) => prev[Number(el.dataset.penRow)] === undefined);
        if (fresh.length === 0) return prev;
        const next = { ...prev };
        fresh.forEach((el, i) => {
          next[Number(el.dataset.penRow)] = i * PEN_STAGGER_MS;
        });
        return next;
      });
    };
    if (typeof IntersectionObserver === 'undefined') {
      assign(rows);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        const entering = entries
          .filter((e) => e.isIntersecting)
          .map((e) => e.target as HTMLElement)
          .sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top);
        if (entering.length === 0) return;
        entering.forEach((el) => io.unobserve(el));
        assign(entering);
      },
      { threshold: 0.15, rootMargin: '0px 0px -10% 0px' },
    );
    rows.forEach((r) => io.observe(r));
    return () => io.disconnect();
  }, [redpen]);

  if (mode === 'draft') {
    return (
      <div className="border-t border-line px-4 py-5 sm:px-6 sm:py-6">
        {/* 상단 — 실시간 초안 충족도 카운터 */}
        <div className="flex flex-wrap items-end justify-between gap-x-3 gap-y-1">
          <p data-draft-score className="break-keep font-mono text-[12px] text-fg-soft">
            초안 충족도:{' '}
            <span className="tnum">{autoEvaluation.matched}/{autoEvaluation.total}</span>
            <span aria-hidden="true"> → </span>
            <strong className="tnum font-display text-[17px] font-black leading-none text-accent">
              {evaluation.matched}/{evaluation.total}
            </strong>
          </p>
          <p className="font-mono text-[10.5px] text-fg-muted">
            자동 초안 {autoEvaluation.matched}/{autoEvaluation.total} → 지금 고친 초안 {evaluation.matched}/{evaluation.total}
          </p>
        </div>
        <p className="mt-1 break-keep text-[11px] leading-relaxed text-fg-muted">{evaluation.basisNote}</p>

        <div className="mt-2.5 border border-line-strong bg-canvas p-4 sm:p-5">
          <p className="break-keep font-display text-[16px] font-bold leading-snug text-fg sm:text-[17px]">Q. {sheet.questionText}</p>
          <label htmlFor={`rp-draft-${brandId}`} className="sr-only">
            고친 초안 편집
          </label>
          <textarea
            id={`rp-draft-${brandId}`}
            data-draft-editor
            aria-label="고친 초안 편집"
            spellCheck={false}
            value={draftText}
            onChange={(event) => onDraftChange(event.target.value)}
            className="mt-2.5 min-h-[128px] w-full resize-y rounded-sm border border-line bg-surface px-3 py-2.5 text-[14.5px] leading-[1.9] text-fg outline-none transition-colors focus:border-accent"
          />
        </div>

        <ul data-draft-checklist className="mt-3 divide-y divide-line/70 border border-line bg-canvas">
          {evaluation.items.map((item, i) => (
            <li
              key={item.id}
              data-criterion={item.id}
              data-matched={item.matched ? 'true' : 'false'}
              className="flex items-start gap-2.5 px-3 py-2"
            >
              <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center">
                {item.matched ? (
                  <PenCircleCheck key={`o-${item.id}`} delay={i * 70} size={20} tilt={PEN_TILTS[i % PEN_TILTS.length] * 1.4} />
                ) : (
                  <PenIcon key={`x-${item.id}`} kind="cross" delay={i * 50} size={18} />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-baseline gap-x-2 text-[12.5px] leading-snug">
                  <span className="font-semibold text-fg">{item.label}</span>
                  <span
                    className={`break-all font-mono text-[11px] ${
                      item.matched
                        ? 'text-fg-soft'
                        : 'text-neg-text line-through decoration-[var(--pen-ink)] decoration-2'
                    }`}
                  >
                    {item.alternatives.length > 1 ? item.alternatives.join(' · ') : item.target}
                  </span>
                  <span className="sr-only">{item.matched ? '충족' : '미충족'}</span>
                </p>
                <p className="mt-0.5 break-keep text-[11px] leading-snug text-fg-muted">{item.hint}</p>
              </div>
            </li>
          ))}
        </ul>
        {evaluation.placeholders.length > 0 ? (
          <p className="mt-1.5 break-all font-mono text-[10.5px] text-fg-muted">
            남은 자리표시자: {evaluation.placeholders.join(' ')}
          </p>
        ) : (
          <p className="mt-1.5 font-mono text-[10.5px] text-pos-text">자리표시자 0개 — 실제 정보로 모두 채웠습니다.</p>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onCopy}
            aria-label="초안 문장 복사"
            className="rounded-sm bg-fg px-4 py-2 text-[13.5px] font-semibold text-canvas transition-colors hover:bg-accent-strong"
          >
            {copied ? (
              <span className="pen-copy-feedback">
                <svg aria-hidden="true" viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none">
                  <path
                    className="pen-stroke"
                    pathLength={1}
                    style={{ '--pen-delay': '0ms', '--pen-dur': '0.38s' } as CSSProperties}
                    d="M2.6 8.4 L6.4 12.2 L13.4 4.2"
                    stroke="currentColor"
                    strokeWidth="1.9"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                복사됨 — 붙여넣으세요
              </span>
            ) : (
              '문장 복사'
            )}
          </button>
          <button
            type="button"
            onClick={onSave}
            aria-label="교정수첩에 저장"
            aria-pressed={saved}
            className={`rounded-sm border px-4 py-2 text-[13.5px] font-semibold transition-colors ${
              saved ? 'border-accent bg-accent-soft text-accent' : 'border-accent text-accent hover:bg-accent-soft'
            }`}
          >
            {saved ? '교정수첩에 저장됨' : '교정수첩에 저장'}
          </button>
        </div>

        <details className="group mt-4">
          <summary className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-[0.12em] text-fg-muted transition-colors hover:text-fg">
            근거 더 보기 <Chevron />
          </summary>
          <div className="mt-2 space-y-1.5 border-l-2 border-line pl-3.5 text-[12px] leading-relaxed text-fg-soft">
            <ul className="space-y-1">
              {sheet.draft.basis.map((b) => (
                <li key={b} className="flex gap-2">
                  <span className="mt-[0.5rem] h-1 w-1 shrink-0 bg-accent" aria-hidden="true" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
            <p className="text-fg-muted">
              {sheet.draft.caution} 저장은 이 브라우저의 localStorage에만 남습니다.
            </p>
            {saved && showDeskLink ? (
              <p>
                <Link
                  href={`/note/${encodeURIComponent(brandId)}?demo=1`}
                  className="font-semibold text-accent underline decoration-accent/40 underline-offset-4"
                >
                  교정지 탭 마감표에서 보기 →
                </Link>
              </p>
            ) : null}
          </div>
        </details>
      </div>
    );
  }

  return (
    <div className="border-t border-line">
      {sheet.source === 'stats' ? (
        <p className="border-b border-line bg-surface-2/60 px-4 py-2 text-[12px] leading-relaxed text-fg-soft sm:px-6">
          이 질문은 이번 주 응답 원문이 노트에 실려 있지 않아 <strong className="text-fg">최근 4주 언급 통계</strong>로 첨삭합니다.
        </p>
      ) : null}
      <ol ref={listRef} className="divide-y divide-line/70">
        {sheet.lines.map((line, i) => (
          <LineRow
            key={line.modelId}
            line={line}
            redpen={redpen}
            index={i}
            revealDelay={redpen ? (reveal[i] ?? null) : 0}
          />
        ))}
      </ol>
    </div>
  );
}

function QuestionSelect({ brand, value, onChange }: { brand: RedPenBrand; value: string; onChange: (slug: string) => void }) {
  return (
    <div className="relative min-w-0 sm:w-[20rem] sm:shrink-0">
      <label htmlFor="rp-question" className="sr-only">
        질문 선택
      </label>
      <select
        id="rp-question"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-label="질문 선택"
        className="h-8 w-full appearance-none truncate rounded-sm border border-line bg-canvas pl-2.5 pr-7 text-[12.5px] font-medium text-fg outline-none transition-colors hover:border-line-strong focus:border-accent"
      >
        {brand.sheets.map((s) => (
          <option key={s.questionSlug} value={s.questionSlug} className="bg-surface text-fg">
            {s.chipLabel} · {s.questionText}
          </option>
        ))}
      </select>
      <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-fg-muted">
        <Chevron />
      </span>
    </div>
  );
}

export function RedPenDesk({
  brands,
  weekStart,
  methodologyVersion,
  nextEdition = null,
  variant = 'home',
  initialBrandId,
  initialQuestionSlug,
  initialMode,
  demo = false,
  onOpenAudit,
}: RedPenDeskProps) {
  const [brandId, setBrandId] = useState<string>(() => {
    if (initialBrandId && brands.some((b) => b.id === initialBrandId)) return initialBrandId;
    return brands[0]?.id ?? '';
  });
  const brand = brands.find((b) => b.id === brandId) ?? brands[0];

  const [questionByBrand, setQuestionByBrand] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      brands.map((b) => [
        b.id,
        b.id === initialBrandId && initialQuestionSlug && b.sheets.some((s) => s.questionSlug === initialQuestionSlug)
          ? initialQuestionSlug
          : b.defaultQuestionSlug,
      ]),
    ),
  );
  const [mode, setMode] = useState<Mode>(initialMode ?? 'redpen');
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState(false);

  const sheet =
    brand?.sheets.find((s) => s.questionSlug === questionByBrand[brand.id]) ?? brand?.sheets[0] ?? null;

  /* ---------- v7: 고친 초안 실시간 재첨삭 + 수첩 지난 열람 비교 ---------- */
  const sheetKey = brand && sheet ? `${brand.id}|${sheet.questionSlug}` : '';
  const [draftByKey, setDraftByKey] = useState<Record<string, string>>({});
  const [hydratedKey, setHydratedKey] = useState<string | null>(null);
  const [previousRecord, setPreviousRecord] = useState<DraftProgressEntry | null>(null);

  const draftText = sheet ? (draftByKey[sheetKey] ?? sheet.draft.a) : '';
  const autoEvaluation = useMemo(
    () => (sheet ? evaluateDraft(sheet.draft.a, sheet.criteria, sheet.questionText) : null),
    [sheet],
  );
  const evaluation = useMemo(
    () => (sheet ? evaluateDraft(draftText, sheet.criteria, sheet.questionText) : null),
    [sheet, draftText],
  );

  // 질문/브랜드가 바뀌면: 그 질문의 수첩 마지막 기록을 읽어 '지난 열람' 기준으로 잡고, 저장해 둔 고친 초안 본문을 복원한다.
  useEffect(() => {
    if (!brand || !sheet) return;
    let state = parseNotebook(null);
    try {
      state = parseNotebook(window.localStorage.getItem(NOTEBOOK_KEY));
    } catch {
      state = parseNotebook(null);
    }
    const prev = getDraftProgress(state, brand.id, sheet.questionSlug);
    setPreviousRecord(prev);
    if (prev?.text) {
      setDraftByKey((map) => ({ ...map, [sheetKey]: prev.text }));
    }
    setHydratedKey(sheetKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sheetKey]);

  // 고친 초안·충족도가 바뀔 때마다 마지막 기록을 수첩(localStorage)에 남긴다 — 다음에 열면 변동 배지로 보인다.
  useEffect(() => {
    if (!brand || !sheet || !evaluation || hydratedKey !== sheetKey) return;
    try {
      const state = parseNotebook(window.localStorage.getItem(NOTEBOOK_KEY));
      const next = saveDraftProgress(state, {
        brandId: brand.id,
        brandSlug: brand.slug,
        brandName: brand.name,
        snapshot: brand.snapshot,
        questionSlug: sheet.questionSlug,
        matched: evaluation.matched,
        total: evaluation.total,
        text: draftText,
      });
      window.localStorage.setItem(NOTEBOOK_KEY, serializeNotebook(next.state));
      window.dispatchEvent(new Event(NOTEBOOK_SYNC_EVENT));
    } catch {
      // private mode / storage disabled — 이 화면 안에서는 그대로 동작한다.
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sheetKey, hydratedKey, evaluation?.matched, evaluation?.total, draftText]);

  // 모드가 바뀔 때: 클릭 순간의 높이를 잡아 둔 뒤 새 패널 높이로 부드럽게 늘리고 줄인다.
  const panelKey = `${brand?.id ?? ''}|${sheet?.questionSlug ?? ''}|${mode}`;
  const panelWrapRef = useRef<HTMLDivElement>(null);
  const heightLockRef = useRef<number | null>(null);

  useLayoutEffect(() => {
    const el = panelWrapRef.current;
    const from = heightLockRef.current;
    heightLockRef.current = null;
    if (!el || from === null) return;
    const to = el.scrollHeight;
    if (Math.abs(to - from) < 1) return;
    el.style.transition = 'none';
    el.style.height = `${from}px`;
    el.style.overflow = 'hidden';
    void el.offsetHeight;
    el.style.transition = 'height 0.34s cubic-bezier(0.32, 0.72, 0, 1)';
    el.style.height = `${to}px`;
    let finished = false;
    let timer = 0;
    const onEnd = (event: TransitionEvent) => {
      if (event.target === el && event.propertyName === 'height') finish();
    };
    const finish = () => {
      if (finished) return;
      finished = true;
      el.style.transition = '';
      el.style.height = '';
      el.style.overflow = '';
      el.removeEventListener('transitionend', onEnd);
      window.clearTimeout(timer);
    };
    el.addEventListener('transitionend', onEnd);
    timer = window.setTimeout(finish, 600);
  }, [panelKey]);

  // 질문·브랜드가 바뀌면 복사/저장 표시를 초기화하고, 이미 저장된 초안인지 localStorage 에서 확인한다.
  const itemKey = brand && sheet ? `${brand.id}|${sheet.questionSlug}` : '';
  useEffect(() => {
    setCopied(false);
    if (!brand || !sheet) {
      setSaved(false);
      return;
    }
    try {
      const state = parseNotebook(window.localStorage.getItem(NOTEBOOK_KEY));
      const has = Boolean(state.brands[brand.id]?.checklist.some((i) => i.id === redpenItemId(sheet.questionSlug)));
      setSaved(has);
    } catch {
      setSaved(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [itemKey]);

  if (!brand || !sheet || !evaluation || !autoEvaluation) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <p className="text-sm text-fg-soft">빨간펜 첨삭할 응답 데이터가 아직 없습니다. 다른 브랜드를 검색해 보세요.</p>
      </section>
    );
  }

  const gap = brand.rivalScore !== null && brand.score !== null ? Number((brand.rivalScore - brand.score).toFixed(1)) : null;
  const Heading = variant === 'home' ? 'h1' : 'h2';
  const summary = redpenSummary(sheet);
  const hydrated = hydratedKey === sheetKey;
  const auditQuestions = brand.sheets.map((s) => ({
    slug: s.questionSlug,
    text: s.questionText,
    inclusionRate: s.inclusionRate,
    rankScore: null,
  }));

  async function handleCopy() {
    if (!sheet) return;
    const text = mode === 'draft' ? `Q. ${sheet.questionText}\nA. ${draftText}` : sheet.draft.copyText;
    let ok = false;
    try {
      await navigator.clipboard.writeText(text);
      ok = true;
    } catch {
      ok = false;
    }
    if (!ok) {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        ok = document.execCommand('copy');
        ta.remove();
      } catch {
        ok = false;
      }
    }
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    }
  }

  function handleSave() {
    if (!sheet || !brand || !evaluation) return;
    try {
      const state = parseNotebook(window.localStorage.getItem(NOTEBOOK_KEY));
      const next = saveChecklistItem(state, {
        brandId: brand.id,
        brandSlug: brand.slug,
        brandName: brand.name,
        snapshot: brand.snapshot,
        item: redpenChecklistItem(sheet, { matched: evaluation.matched, total: evaluation.total }),
      });
      window.localStorage.setItem(NOTEBOOK_KEY, serializeNotebook(next));
      window.dispatchEvent(new Event(NOTEBOOK_SYNC_EVENT));
      setSaved(true);
    } catch {
      setSaved(false);
    }
  }

  function chooseQuestion(slug: string) {
    if (!brand) return;
    setQuestionByBrand((prev) => ({ ...prev, [brand.id]: slug }));
  }

  // 모드 클릭 순간의 패널 높이를 잡아 둔 뒤 바꾼다 — 화면이 덜컥 줄거나 늘지 않도록.
  function selectMode(next: Mode) {
    if (next === mode) return;
    const el = panelWrapRef.current;
    if (el && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      heightLockRef.current = el.getBoundingClientRect().height;
    }
    setMode(next);
  }

  return (
    <section aria-label="AI 답변 빨간펜 첨삭기" className={variant === 'home' ? 'border-b border-line-strong' : ''}>
      {/* ---------- 2. 브랜드 & 질문 한 줄 바 (home) ---------- */}
      {variant === 'home' ? (
        <div className="no-print border-b border-line bg-surface">
          <div className="mx-auto flex max-w-3xl flex-col gap-1.5 px-4 py-2 sm:flex-row sm:items-center sm:gap-3 sm:px-6">
            <nav aria-label="브랜드 선택" className="flex min-w-0 flex-1 items-center gap-0.5 overflow-x-auto no-scrollbar">
              {brands.map((b) => {
                const active = b.id === brand.id;
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setBrandId(b.id)}
                    aria-pressed={active}
                    className={`shrink-0 border-b-2 px-2 py-1.5 text-[13px] font-semibold leading-none transition-colors sm:px-2.5 sm:text-[13.5px] ${
                      active ? 'border-accent text-fg' : 'border-transparent text-fg-muted hover:text-fg'
                    }`}
                  >
                    {b.name}
                  </button>
                );
              })}
            </nav>
            <QuestionSelect brand={brand} value={sheet.questionSlug} onChange={chooseQuestion} />
          </div>
        </div>
      ) : null}

      {/* ---------- 3. 중앙 교정지 한 장 ---------- */}
      <div className={variant === 'home' ? 'mx-auto max-w-3xl px-4 pb-8 pt-5 sm:px-6 sm:pb-10 sm:pt-8' : 'mx-auto w-full max-w-3xl pb-2'}>
        {variant === 'note' ? (
          <div className="no-print mb-3 flex items-center justify-end gap-2">
            <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-fg-muted">질문</span>
            <QuestionSelect brand={brand} value={sheet.questionSlug} onChange={chooseQuestion} />
          </div>
        ) : null}

        <article className="border border-line-strong bg-surface">
          <header className="px-4 pt-4 sm:px-6 sm:pt-5">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-accent">
              교정지 · {brand.name} ·{' '}
              {sheet.source === 'result'
                ? `${weekLabel(sheet.resultWeekStart ?? weekStart)} 응답 원문`
                : '최근 4주 언급 통계'}
            </p>
            <Heading className="mt-1.5 break-keep font-display text-[22px] font-black leading-snug tracking-tight text-fg sm:text-[28px]">
              “{sheet.questionText}”
            </Heading>

            {/* 심플한 3단 스위치 — 빨간 인디케이터가 원본 ↔ 빨간펜 ↔ 고친 초안 사이를 미끄러진다 */}
            <div
              role="tablist"
              aria-label="첨삭 단계"
              className="relative mt-3 grid grid-cols-3 border border-line-strong bg-surface-2 p-0.5"
            >
              <span
                aria-hidden="true"
                className="mode-indicator pointer-events-none absolute bottom-0.5 left-0.5 top-0.5 w-[calc((100%-0.25rem)/3)] bg-accent"
                style={{ transform: `translateX(${Math.max(0, MODES.findIndex((m) => m.id === mode)) * 100}%)` }}
              />
              {MODES.map((m) => {
                const active = mode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => selectMode(m.id)}
                    className={`relative z-10 py-1.5 text-[13px] font-bold leading-none transition-colors duration-200 sm:text-[13.5px] ${
                      active ? 'text-canvas' : 'text-fg-soft hover:text-fg'
                    }`}
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>
          </header>

          {/* 한 줄 요약 + 파생 지표 칩 + 수첩 배지 · 접힌 근거(파생 카드·첨삭 마크·HHI·사각지대·브랜드 순위) */}
          <div className="mt-3 border-t border-line px-4 py-2.5 sm:px-6">
            <details className="group">
              <summary data-sheet-summary className="flex items-start justify-between gap-3">
                <span className="min-w-0">
                  <span className="block break-keep text-[13px] font-medium leading-snug text-fg-soft">{summary}</span>
                  <span className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1">
                    <DerivedChips derived={sheet.derived} />
                    <NotebookBadge
                      hydrated={hydrated}
                      previous={previousRecord}
                      current={{
                        rank: brand.snapshot.rank,
                        mentions4w: brand.snapshot.mentions4w,
                        trials4w: brand.snapshot.trials4w,
                        matched: evaluation.matched,
                        total: evaluation.total,
                      }}
                    />
                  </span>
                </span>
                <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[11px] uppercase tracking-[0.1em] text-fg-muted transition-colors group-hover:text-fg">
                  근거 더 보기
                  <Chevron />
                </span>
              </summary>
              <div className="mt-2.5 space-y-3 border-l-2 border-line pl-3.5">
                <DerivedCards derived={sheet.derived} brandName={brand.name} rivalName={brand.rivalName} />
                <div className="space-y-2">
                  {sheet.marks.map((m, i) => (
                    <div key={m.id} className="flex items-start gap-2">
                      <PenIcon kind={m.kind} delay={i * 80} size={16} />
                      <p className="break-keep text-[12.5px] leading-relaxed text-fg-soft">
                        <strong className="font-semibold text-fg">{m.label}</strong> — {m.note}
                      </p>
                    </div>
                  ))}
                  <p className="tnum break-keep font-mono text-[11px] leading-relaxed text-fg-muted">
                    4주 언급률 {(sheet.inclusionRate * 100).toFixed(1)}% · {brand.name} {brand.categoryName}{' '}
                    {brand.rank !== null ? `${brand.rank}위` : '순위 밖'}
                    {brand.totalBrands ? ` / ${formatNumber(brand.totalBrands)}곳` : ''}
                    {brand.score !== null ? ` · ${formatScore(brand.score)}점` : ''}
                    {brand.rivalName && gap !== null
                      ? ` · ${brand.rivalRank === 1 ? '1위' : `${brand.rivalRank}위`} ${brand.rivalName}와 ${formatScore(Math.abs(gap))}점 차`
                      : ''}
                  </p>
                </div>
              </div>
            </details>
          </div>

          <div ref={panelWrapRef}>
            <div key={panelKey} className="pen-panel">
              <SheetBody
                sheet={sheet}
                mode={mode}
                onCopy={handleCopy}
                onSave={handleSave}
                copied={copied}
                saved={saved}
                brandId={brand.id}
                showDeskLink={variant === 'home'}
                draftText={draftText}
                onDraftChange={(text) => setDraftByKey((map) => ({ ...map, [sheetKey]: text }))}
                evaluation={evaluation}
                autoEvaluation={autoEvaluation}
              />
            </div>
          </div>

          {/* v7 — 교정지 안 슬림 현장검증 진입점: /api/audit 실시간 URL 진단 */}
          <InlineAuditSlim
            brandId={brand.id}
            brandName={brand.name}
            categoryName={brand.categoryName}
            website={brand.website}
            questions={auditQuestions}
            demo={demo}
            onOpenFull={onOpenAudit}
          />

          <footer className="border-t border-line bg-surface-2/50 px-4 py-2 font-mono text-[11px] text-fg-muted sm:px-6">
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
              <span>
                출처: GenRank.com · {weekLabel(sheet.resultWeekStart ?? weekStart)} ({dotDate(sheet.resultWeekStart ?? weekStart)}) · Methodology {methodologyVersion}
                {nextEdition ? ` · 다음 에디션 ${dotDate(nextEdition.effective_from)} · v${nextEdition.version}` : ''} · 관찰=API 응답 사실, 초안=가설
              </span>
              <span className="flex items-center gap-3">
                <a
                  href={sheet.links.question}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-accent underline decoration-accent/50 underline-offset-4 hover:decoration-accent"
                >
                  GenRank 원문 ↗
                </a>
                <a
                  href={brand.entityUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline decoration-line underline-offset-4 hover:text-fg"
                >
                  브랜드 페이지 ↗
                </a>
                {brand.categoryUrl ? (
                  <a
                    href={brand.categoryUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hidden underline decoration-line underline-offset-4 hover:text-fg sm:inline"
                  >
                    업종 원문 ↗
                  </a>
                ) : null}
              </span>
            </div>
            <div className="mt-1 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-line/60 pt-1">
              <SheetActions brand={brand} sheet={sheet} draftText={draftText} evaluation={evaluation} />
              <span className="text-[10.5px] text-fg-muted">공유 URL — 주소창의 ?brand=…&amp;q=… 로 같은 교정지를 다시 엽니다</span>
            </div>
          </footer>
        </article>
      </div>
    </section>
  );
}
