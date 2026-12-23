'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  KIND_LABEL,
  NOTEBOOK_KEY,
  daysToNextEdition,
  diffSnapshots,
  issueLabel,
  nextEditionDate,
  parseNotebook,
  progressOf,
  recordVisit,
  serializeNotebook,
  toggleCheck,
  trendDelta,
  type BrandSnapshot,
  type ChecklistItem,
  type NotebookState,
} from '@/lib/report/notebook';
import { dotDate, formatNumber, formatScore } from '@/lib/report/format';

interface WeekNotebookProps {
  brandId: string;
  brandSlug: string;
  brandName: string;
  snapshot: BrandSnapshot;
  checklist: ChecklistItem[];
  weekStart: string;
  trend: { week_start: string; rank: number; total: number }[];
}

function save(state: NotebookState) {
  try {
    window.localStorage.setItem(NOTEBOOK_KEY, serializeNotebook(state));
  } catch {
    // private mode / storage disabled — the checklist still works for this view
  }
}

/**
 * 교정지 탭 「주간 마감표」 — 브랜드별 이번 주 발행/수정할 취재원·초안·페이지 체크리스트와
 * 마지막 열람 스냅샷 대비 변화(diff)를 localStorage에 저장·비교한다.
 */
export function WeekNotebook({ brandId, brandSlug, brandName, snapshot, checklist, weekStart, trend }: WeekNotebookProps) {
  const [state, setState] = useState<NotebookState | null>(null);
  const signature = `${brandId}|${weekStart}|${snapshot.rank ?? 'x'}|${snapshot.score ?? 'x'}|${checklist.map((c) => c.id).join(',')}`;

  useEffect(() => {
    let stored: NotebookState;
    try {
      stored = parseNotebook(window.localStorage.getItem(NOTEBOOK_KEY));
    } catch {
      stored = parseNotebook(null);
    }
    const result = recordVisit(stored, {
      id: brandId,
      slug: brandSlug,
      name: brandName,
      snapshot,
      checklist,
      now: new Date(),
    });
    save(result.state);
    setState(result.state);
    // signature changes only when the brand/week/checklist changes — prevents a save→setState→effect loop.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature]);

  const notebook = state?.brands[brandId] ?? null;
  const items = notebook?.checklist ?? checklist.map((item) => ({ ...item, done: false, updatedAt: null }));
  const progress = progressOf(items);
  const diff = useMemo(() => (notebook ? diffSnapshots(notebook.previousSnapshot, notebook.snapshot) : null), [notebook]);
  const trendDiff = useMemo(() => trendDelta(trend), [trend]);
  const days = daysToNextEdition(weekStart);
  const nextDate = nextEditionDate(weekStart);

  function onToggle(itemId: string) {
    setState((prev) => {
      if (!prev) return prev;
      const next = toggleCheck(prev, brandId, itemId);
      save(next);
      return next;
    });
  }

  return (
    <section aria-label="주간 마감표" className="rounded-sm border border-line-strong bg-surface">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line-strong px-4 py-3 sm:px-5">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-accent">주간 마감표 · Weekly Deadline Desk</p>
          <h3 className="mt-0.5 font-display text-[19px] font-black leading-snug text-fg">
            {issueLabel(weekStart)} {brandName} 마감 체크리스트
          </h3>
        </div>
        <div className="text-right">
          <p className="tnum font-display text-[20px] font-black text-fg">
            {progress.done}/{progress.total}
            <span className="ml-1 font-sans text-[12px] font-normal text-fg-muted">완료 · {progress.percent}%</span>
          </p>
          <p className="tnum font-mono text-[11px] text-fg-muted">
            다음 에디션 {dotDate(nextDate)} · D-{days}
          </p>
        </div>
      </div>

      <div className="h-1.5 w-full bg-fill-2">
        <div className="h-full bg-accent transition-[width]" style={{ width: `${progress.percent}%` }} />
      </div>

      <div className="grid gap-0 lg:grid-cols-[1fr_18rem]">
        <ul className="divide-y divide-line">
          {items.map((item) => (
            <li key={item.id} className="flex items-start gap-3 px-4 py-3 sm:px-5">
              <input
                id={`nb-${item.id}`}
                type="checkbox"
                checked={item.done}
                onChange={() => onToggle(item.id)}
                aria-label={`${item.title} 완료`}
                className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-[var(--accent)]"
              />
              <label htmlFor={`nb-${item.id}`} className="min-w-0 flex-1 cursor-pointer">
                <span className="flex flex-wrap items-center gap-1.5">
                  <span
                    className={`rounded-sm border px-1.5 py-0.5 font-mono text-[10.5px] font-semibold ${
                      item.kind === 'source'
                        ? 'border-neg-line bg-neg-soft text-neg-text'
                        : item.kind === 'draft'
                          ? 'border-accent-line bg-accent-soft text-accent'
                          : 'border-data-line bg-data-soft text-data-text'
                    }`}
                  >
                    {KIND_LABEL[item.kind]}
                  </span>
                  <span className={`break-keep text-[14px] font-semibold leading-snug ${item.done ? 'text-fg-muted line-through' : 'text-fg'}`}>{item.title}</span>
                </span>
                <span className="mt-1 block text-[12px] leading-relaxed text-fg-soft">{item.detail}</span>
              </label>
            </li>
          ))}
        </ul>

        <aside className="border-t border-line bg-surface-2 px-4 py-4 sm:px-5 lg:border-l lg:border-t-0">
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-fg-muted">재방문 변화 추적</p>
          {!notebook || !diff ? (
            <p className="mt-2 text-[12px] text-fg-muted">수첩을 펼치는 중…</p>
          ) : !diff.hasPrevious ? (
            <p className="mt-2 text-[12px] leading-relaxed text-fg-soft">
              첫 열람 — {issueLabel(notebook.snapshot.weekStart)} 스냅샷을 수첩에 저장했다. 다음 에디션이 나오면 같은 주소에서 순위·언급률 변화를 비교해 보여 준다.
            </p>
          ) : diff.weekChanged ? (
            <div className="mt-2 space-y-1.5 text-[12px] leading-relaxed text-fg-soft">
              <p className="font-semibold text-fg">
                {issueLabel(diff.previousWeekStart ?? '')} → {issueLabel(notebook.snapshot.weekStart)} 변화
              </p>
              <p className="tnum">
                순위 {notebook.previousSnapshot?.rank ?? '—'}위 → {notebook.snapshot.rank ?? '—'}위{' '}
                {diff.rankDelta !== null && diff.rankDelta !== 0 ? (
                  <strong className={diff.rankDelta > 0 ? 'text-pos' : 'text-neg'}>
                    ({diff.rankDelta > 0 ? `▲ ${diff.rankDelta}` : `▼ ${Math.abs(diff.rankDelta)}`})
                  </strong>
                ) : (
                  <span className="text-fg-muted">(변동 없음)</span>
                )}
              </p>
              <p className="tnum">
                점수 {formatScore(notebook.previousSnapshot?.score ?? null)} → {formatScore(notebook.snapshot.score)}{' '}
                {diff.scoreDelta !== null && diff.scoreDelta !== 0 ? (
                  <strong className={diff.scoreDelta > 0 ? 'text-pos' : 'text-neg'}>
                    ({diff.scoreDelta > 0 ? `+${diff.scoreDelta}` : diff.scoreDelta})
                  </strong>
                ) : null}
              </p>
              <p className="tnum">
                언급률 {formatNumber(notebook.previousSnapshot?.mentions4w ?? 0)}/{formatNumber(notebook.previousSnapshot?.trials4w ?? 0)} →{' '}
                {formatNumber(notebook.snapshot.mentions4w)}/{formatNumber(notebook.snapshot.trials4w)}
                {diff.rateDeltaPp !== null && diff.rateDeltaPp !== 0 ? (
                  <strong className={diff.rateDeltaPp > 0 ? 'text-pos' : 'text-neg'}>
                    {' '}({diff.rateDeltaPp > 0 ? `+${diff.rateDeltaPp}` : diff.rateDeltaPp}%p)
                  </strong>
                ) : null}
              </p>
            </div>
          ) : (
            <div className="mt-2 space-y-1.5 text-[12px] leading-relaxed text-fg-soft">
              <p>
                저장된 스냅샷({issueLabel(notebook.snapshot.weekStart)} · {notebook.snapshot.rank ?? '—'}위 · 점수 {formatScore(notebook.snapshot.score)})과 현재 값은 같다 — 같은 주 안에서는
                변동이 없다.
              </p>
              {trendDiff ? (
                <p className="tnum">
                  직전 에디션({dotDate(trendDiff.previousWeekStart)}) 대비 순위{' '}
                  {trendDiff.rankDelta === 0 ? (
                    <span className="text-fg-muted">변동 없음</span>
                  ) : (
                    <strong className={trendDiff.rankDelta !== null && trendDiff.rankDelta > 0 ? 'text-pos' : 'text-neg'}>
                      {trendDiff.rankDelta !== null && trendDiff.rankDelta > 0 ? `▲ ${trendDiff.rankDelta}` : `▼ ${Math.abs(trendDiff.rankDelta ?? 0)}`}
                    </strong>
                  )}
                </p>
              ) : null}
            </div>
          )}
          <p className="mt-3 font-mono text-[10px] leading-relaxed text-fg-muted">
            브라우저에만 저장 — 키 ai-chwijae-note:notebook:v1 · 방문 {notebook?.visits ?? 0}회 · 열람 주차 {notebook?.openedWeeks.length ?? 0}개
          </p>
        </aside>
      </div>
    </section>
  );
}
