'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import type { IndustryReport } from '@/lib/report/buildIndustry';
import type { CategoryMatrixResponse, CategoryRankingRow } from '@/lib/genrank/types';
import { shortSurfaceLabel, surfaceHex, surfaceLabel } from '@/lib/genrank/labels';
import { dotDate, formatNumber, formatScore, weekLabel } from '@/lib/report/format';
import { AttributionBar } from '@/components/AttributionBar';
import { FreshnessNote } from '@/components/FreshnessNote';
import { PrintButton } from '@/components/PrintButton';
import { Disclaimer } from '@/components/Disclaimer';
import { SurfaceMatrix } from '@/components/SurfaceMatrix';
import { CitationTypes } from '@/components/CitationTypes';
import { CitationDomains } from '@/components/CitationDomains';
import { SurfacePaths } from '@/components/SurfacePaths';
import { IndustryQuestions } from '@/components/IndustryQuestions';
import { AIAnswerInspector } from '@/components/AIAnswerInspector';

type TabId = 'ranking' | 'matrix' | 'citations' | 'questions';

const TABS: { id: TabId; icon: string; label: string }[] = [
  { id: 'ranking', icon: '🏆', label: '랭킹 보드' },
  { id: 'matrix', icon: '⚡', label: 'AI 언급 히트맵' },
  { id: 'citations', icon: '🔗', label: '인용 출처 지도' },
  { id: 'questions', icon: '💬', label: '질문 & 실제 답변' },
];

type RankFilter = 'all' | 'up' | 'down' | 'new';

function deltaOf(row: CategoryRankingRow): number | null {
  if (row.previous_rank === null || row.previous_rank === undefined) return null;
  return row.previous_rank - row.rank;
}

function DeltaBadge({ row }: { row: CategoryRankingRow }) {
  const d = deltaOf(row);
  if (d === null) return <span className="rounded-md bg-cyan-400/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-data">NEW</span>;
  if (d > 0) return <span className="tnum rounded-md bg-emerald-400/10 px-1.5 py-0.5 text-[11px] font-bold text-pos">▲ {d}</span>;
  if (d < 0) return <span className="tnum rounded-md bg-rose-500/10 px-1.5 py-0.5 text-[11px] font-bold text-neg">▼ {Math.abs(d)}</span>;
  return <span className="rounded-md bg-white/[0.05] px-1.5 py-0.5 text-[11px] text-fg-muted">– 유지</span>;
}

function RankingsBoard({ rankings, matrix, demo }: { rankings: CategoryRankingRow[]; matrix: CategoryMatrixResponse | null; demo: boolean }) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<RankFilter>('all');
  const [compareIds, setCompareIds] = useState<string[]>([]);

  const topScore = Math.max(...rankings.map((r) => r.score), 1);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rankings.filter((row) => {
      if (q && !row.name.toLowerCase().includes(q)) return false;
      const d = deltaOf(row);
      if (filter === 'up') return d !== null && d > 0;
      if (filter === 'down') return d !== null && d < 0;
      if (filter === 'new') return d === null;
      return true;
    });
  }, [rankings, query, filter]);

  const selected = compareIds
    .map((id) => rankings.find((r) => r.id === id))
    .filter((r): r is CategoryRankingRow => Boolean(r));
  const surfaces = matrix?.surfaces ?? [];

  function toggleCompare(id: string) {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 3) return [...prev.slice(1), id];
      return [...prev, id];
    });
  }

  if (rankings.length === 0) {
    return <p className="rounded-xl border border-dashed border-line px-3 py-4 text-sm text-fg-soft">이번 주 순위 데이터가 없습니다.</p>;
  }

  return (
    <div className="space-y-4">
      {/* podium */}
      {query.trim() === '' && filter === 'all' ? (
        <div className="grid gap-3 sm:grid-cols-3">
          {rankings.slice(0, 3).map((row, index) => (
            <Link
              key={row.id}
              href={`/note/${row.id}${demo ? '?demo=1' : ''}`}
              className={`group relative overflow-hidden rounded-2xl border p-4 transition-all hover:-translate-y-0.5 ${
                index === 0 ? 'border-accent/45 bg-gradient-to-br from-accent/[0.16] to-surface/70' : 'border-line bg-surface/60 hover:border-line-strong'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <span className={`grid h-9 w-9 place-items-center rounded-xl font-display text-base font-extrabold ${index === 0 ? 'bg-gradient-to-br from-accent-strong to-accent text-white' : 'bg-white/[0.07] text-fg-soft'}`}>
                  {row.rank}
                </span>
                <DeltaBadge row={row} />
              </div>
              <p className="mt-3 truncate font-display text-[17px] font-bold text-fg group-hover:text-data">{row.name}</p>
              <p className="tnum mt-1 font-display text-2xl font-extrabold leading-none text-fg">
                {formatScore(row.score)}
                <span className="ml-1 font-sans text-xs font-normal text-fg-muted">점</span>
              </p>
              <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                <div className="h-full rounded-full bg-gradient-to-r from-accent to-data" style={{ width: `${Math.max((row.score / topScore) * 100, 4)}%` }} />
              </div>
            </Link>
          ))}
        </div>
      ) : null}

      {/* controls */}
      <div className="flex flex-wrap items-center gap-2">
        <label className="relative min-w-[190px] flex-1 sm:max-w-xs">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-fg-muted" aria-hidden="true">
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
              <circle cx="11" cy="11" r="7" />
              <path d="M20 20l-3.5-3.5" strokeLinecap="round" />
            </svg>
          </span>
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="브랜드 이름으로 필터"
            aria-label="브랜드 이름으로 필터"
            className="w-full rounded-xl border border-line bg-surface/70 py-2 pl-9 pr-3 text-[13px] text-fg outline-none transition-colors placeholder:text-fg-muted focus:border-accent/60"
          />
        </label>
        <div className="flex flex-wrap gap-1" role="group" aria-label="순위 변동 필터">
          {(
            [
              ['all', '전체'],
              ['up', '▲ 상승'],
              ['down', '▼ 하락'],
              ['new', 'NEW'],
            ] as [RankFilter, string][]
          ).map(([id, text]) => (
            <button
              key={id}
              type="button"
              onClick={() => setFilter(id)}
              aria-pressed={filter === id}
              className={`rounded-lg border px-2.5 py-2 text-xs font-medium transition-colors ${
                filter === id ? 'border-accent/60 bg-accent/15 text-fg' : 'border-line bg-white/[0.03] text-fg-soft hover:border-line-strong hover:text-fg'
              }`}
            >
              {text}
            </button>
          ))}
        </div>
        <span className="tnum ml-auto font-mono text-[11px] text-fg-muted">
          {filtered.length}곳 · 비교 {selected.length}/3
        </span>
      </div>

      {/* compare panel */}
      {selected.length >= 2 ? (
        <div className="rounded-2xl border border-accent/35 bg-accent/[0.07] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-sm font-bold text-fg">선택한 브랜드 비교 ({selected.length}곳)</h3>
            <button type="button" onClick={() => setCompareIds([])} className="rounded-lg border border-line bg-white/[0.04] px-2.5 py-1 text-[11px] text-fg-soft hover:text-fg">
              비교 지우기
            </button>
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {selected.map((row) => {
              const mrow = matrix?.rows.find((r) => r.id === row.id);
              return (
                <div key={row.id} className="rounded-xl border border-line bg-surface/75 p-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[11px] text-fg-muted">{row.rank}위</p>
                      <p className="truncate text-sm font-semibold text-fg">{row.name}</p>
                    </div>
                    <DeltaBadge row={row} />
                  </div>
                  <p className="tnum mt-2 font-display text-2xl font-extrabold leading-none text-fg">
                    {formatScore(row.score)}
                    <span className="ml-1 font-sans text-xs font-normal text-fg-muted">점</span>
                  </p>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                    <div className="h-full rounded-full bg-gradient-to-r from-accent to-data" style={{ width: `${Math.max((row.score / topScore) * 100, 4)}%` }} />
                  </div>
                  {mrow && surfaces.length > 0 ? (
                    <ul className="mt-3 space-y-1.5">
                      {surfaces.map((s) => {
                        const cell = mrow.cells.find((c) => c.model_id === s.model_id);
                        const mentions = cell?.mentions ?? 0;
                        const trials = cell?.trials ?? 0;
                        const rate = trials > 0 ? (mentions / trials) * 100 : 0;
                        return (
                          <li key={s.model_id} className="flex items-center gap-2" title={`${surfaceLabel(s.model_id, s.name)}: ${mentions}/${trials}`}>
                            <span className="flex w-16 shrink-0 items-center gap-1 truncate text-[11px] text-fg-soft">
                              <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: surfaceHex(s.model_id) }} />
                              {shortSurfaceLabel(s.model_id, s.name)}
                            </span>
                            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/[0.06]">
                              <div className="h-full rounded-full bg-data" style={{ width: `${mentions > 0 ? Math.max(rate, 4) : 0}%` }} />
                            </div>
                            <span className="tnum w-8 shrink-0 text-right text-[11px] text-fg-soft">{mentions}/{trials}</span>
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    <p className="mt-2 text-[11px] text-fg-muted">AI별 언급 데이터가 이 목록에 없습니다.</p>
                  )}
                </div>
              );
            })}
          </div>
          <p className="mt-2 text-[11px] text-fg-muted">막대 = AI별 언급률(언급/질문, 최근 4주). 가중치가 높은 AI(예: ChatGPT)의 언급이 순위 점수에 크게 반영됩니다.</p>
        </div>
      ) : null}

      {/* full board */}
      {filtered.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line px-3 py-5 text-center text-sm text-fg-soft">조건에 맞는 브랜드가 없습니다. 검색어나 필터를 바꿔 보세요.</p>
      ) : (
        <ol className="overflow-hidden rounded-2xl border border-line bg-surface/60">
          {filtered.map((row) => {
            const width = Math.max((row.score / topScore) * 100, 3);
            const compared = compareIds.includes(row.id);
            return (
              <li
                key={row.id}
                className={`grid grid-cols-[2.2rem_1fr_auto] items-center gap-3 border-b border-line px-3 py-2.5 transition-colors last:border-b-0 ${
                  compared ? 'bg-accent/[0.12]' : 'hover:bg-white/[0.03]'
                }`}
              >
                <span className={`tnum grid h-7 w-7 place-items-center rounded-lg font-display text-sm font-bold ${row.rank <= 3 ? 'bg-gradient-to-br from-accent-strong to-accent text-white' : 'bg-white/[0.05] text-fg-soft'}`}>
                  {row.rank}
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link href={`/note/${row.id}${demo ? '?demo=1' : ''}`} className="truncate text-sm font-medium text-fg underline-offset-2 hover:text-data hover:underline">
                      {row.name}
                    </Link>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                    <div className="h-full rounded-full bg-white/25" style={{ width: `${width}%` }} />
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="tnum font-display text-sm font-bold text-fg">{formatScore(row.score)}</span>
                  <DeltaBadge row={row} />
                  <button
                    type="button"
                    onClick={() => toggleCompare(row.id)}
                    aria-pressed={compared}
                    aria-label={`${row.name} 비교에 ${compared ? '빼기' : '추가'}`}
                    className={`rounded-lg border px-2 py-1 text-[11px] font-medium transition-colors ${
                      compared ? 'border-accent/60 bg-accent/20 text-fg' : 'border-line bg-white/[0.03] text-fg-soft hover:border-line-strong hover:text-fg'
                    }`}
                  >
                    {compared ? '✓ 비교' : '+ 비교'}
                  </button>
                </div>
              </li>
            );
          })}
        </ol>
      )}
      <p className="text-[11px] leading-relaxed text-fg-muted">
        두 곳 이상 [+ 비교]를 누르면 점수·순위 변동·AI별 언급률을 나란히 비교합니다. 브랜드 이름을 누르면 그 브랜드의 주간 취재노트가 열립니다.
      </p>
    </div>
  );
}

export function IndustryDashboard({ report, demo }: { report: IndustryReport; demo: boolean }) {
  const [tab, setTab] = useState<TabId>('ranking');
  const label = weekLabel(report.weekStart);
  const surfaces = (report.matrix?.surfaces ?? []).map((s) => ({ model_id: s.model_id, name: s.name, weight: Math.round(s.weight) }));
  const activeQuestions = report.questions.length;

  return (
    <div>
      <div className="relative overflow-hidden border-b border-line">
        <div className="pointer-events-none absolute inset-0 bg-aurora opacity-70" aria-hidden="true" />
        <div className="relative mx-auto max-w-6xl px-4 pb-6 pt-5 sm:px-6 sm:pb-8">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <Link
              href="/#industries"
              className="no-print inline-flex items-center gap-1.5 rounded-lg border border-line bg-white/[0.03] px-2.5 py-1.5 text-xs font-medium text-fg-soft transition-colors hover:border-line-strong hover:text-fg"
            >
              ← AI 취재노트 홈
            </Link>
            <div className="flex flex-wrap items-center gap-2">
              {demo ? (
                <span className="rounded-full border border-cyan-400/30 bg-cyan-400/10 px-2.5 py-1 text-[11px] font-semibold text-cyan-200">
                  데모 · 저장된 {label} 스냅샷
                </span>
              ) : null}
              <PrintButton />
            </div>
          </div>

          <p className="mt-5 font-mono text-[11px] uppercase tracking-[0.18em] text-accent">
            업종별 취재지도 · {label} · {report.nameEn}
          </p>
          <h1 className="mt-1.5 font-display text-[32px] font-extrabold leading-[1.1] tracking-tight text-fg sm:text-5xl">{report.name}</h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-fg-soft">
            AI 6곳이 이 업종 질문에 답할 때 <strong className="text-fg">누가 불리고, 무엇을 읽고 인용하는지</strong>를 한 화면에 모은 지도입니다. 브랜드 이름을 누르면 그 브랜드의 주간
            취재노트가 열립니다.
          </p>

          <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <div className="rounded-xl border border-accent/35 bg-gradient-to-br from-accent/[0.16] to-surface/60 px-3 py-2.5">
              <p className="font-mono text-[11px] uppercase tracking-wider text-fg-muted">순위 브랜드</p>
              <p className="tnum mt-1 font-display text-2xl font-extrabold leading-none text-fg">{formatNumber(report.totalBrands)}곳</p>
            </div>
            <div className="rounded-xl border border-line bg-surface/60 px-3 py-2.5">
              <p className="font-mono text-[11px] uppercase tracking-wider text-fg-muted">측정 질문(활성)</p>
              <p className="tnum mt-1 font-display text-2xl font-extrabold leading-none text-fg">{formatNumber(report.questionCount)}개</p>
            </div>
            <div className="rounded-xl border border-line bg-surface/60 px-3 py-2.5">
              <p className="font-mono text-[11px] uppercase tracking-wider text-fg-muted">지역 질문</p>
              <p className="tnum mt-1 font-display text-2xl font-extrabold leading-none text-fg">{formatNumber(report.categoryListItem?.regional_questions ?? 0)}개</p>
            </div>
            <div className="rounded-xl border border-line bg-surface/60 px-3 py-2.5">
              <p className="font-mono text-[11px] uppercase tracking-wider text-fg-muted">측정 주</p>
              <p className="tnum mt-1 font-display text-xl font-extrabold leading-none text-fg">{label}</p>
              <p className="tnum mt-1 font-mono text-[11px] text-fg-muted">{dotDate(report.weekStart)} 에디션</p>
            </div>
          </div>

          <div className="mt-4 space-y-2">
            <AttributionBar
              weekStart={report.weekStart}
              methodologyVersion={report.methodologyVersion}
              next={report.methodology?.next ?? null}
              genrankHref={report.genrankLinks.category}
            />
            <FreshnessNote freshness={report.freshness} />
            {report.warnings.length > 0 ? (
              <p className="rounded-lg border border-amber-400/30 bg-amber-400/10 px-3 py-2 text-xs leading-relaxed text-amber-200">
                일부 데이터를 불러오지 못했습니다 — {report.warnings.join(' ')}
              </p>
            ) : null}
          </div>
        </div>
      </div>

      {/* sticky tabs */}
      <div className="sticky top-14 z-30 border-b border-line bg-canvas/85 backdrop-blur-xl">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div role="tablist" aria-label="업종 대시보드 탭" className="flex gap-1 overflow-x-auto py-2.5 no-scrollbar">
            {TABS.map((t) => {
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setTab(t.id)}
                  className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-1.5 text-[13px] font-semibold transition-all ${
                    active ? 'bg-fg text-canvas shadow-[0_8px_24px_-10px_rgba(255,255,255,0.5)]' : 'text-fg-soft hover:bg-white/[0.06] hover:text-fg'
                  }`}
                >
                  <span aria-hidden="true">{t.icon}</span>
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        {tab === 'ranking' ? (
          <section className="space-y-4">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-fg-muted">Ranking board</p>
              <h2 className="mt-1 font-display text-xl font-bold text-fg sm:text-2xl">
                {label} {report.name} 순위 Top {report.rankings.length}
              </h2>
              <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-fg-soft">
                직전 에디션 대비 순위 변동(▲ 상승·▼ 하락·NEW)을 함께 표시합니다. 점수는 같은 업종·같은 주 안에서만 비교할 수 있습니다. 검색·필터로 좁히거나 [+ 비교]로 최대 3곳을 나란히 비교해 보세요.
              </p>
            </div>
            <RankingsBoard rankings={report.rankings} matrix={report.matrix} demo={demo} />
            {report.previousWeek ? (
              <p className="font-mono text-[11px] text-fg-muted">
                직전 에디션: {dotDate(report.previousWeek)} · Methodology {report.methodologyVersion}
              </p>
            ) : null}
          </section>
        ) : null}

        {tab === 'matrix' ? (
          <section className="space-y-4">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-fg-muted">Mention heatmap</p>
              <h2 className="mt-1 font-display text-xl font-bold text-fg sm:text-2xl">같은 질문인데, 부르는 AI마다 다른 브랜드</h2>
              <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-fg-soft">
                상위 10곳이 각 AI 서비스 답변에서 불린 횟수입니다(최근 4주, 서피스당 20회 질문). 칸이 밝을수록 그 AI가 자주 불렀습니다.
              </p>
            </div>
            {report.matrix ? (
              <SurfaceMatrix surfaces={surfaces} rows={report.matrix.rows} linkToNotes />
            ) : (
              <p className="rounded-xl border border-dashed border-line px-3 py-4 text-sm text-fg-soft">이번 주 AI별 언급표를 불러오지 못했습니다.</p>
            )}
          </section>
        ) : null}

        {tab === 'citations' ? (
          <section className="space-y-4">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-fg-muted">Citation map</p>
              <h2 className="mt-1 font-display text-xl font-bold text-fg sm:text-2xl">AI는 이 업종에서 어디를 읽었나</h2>
              <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-fg-soft">
                {report.name} 답변들이 이번 주 가장 많이 인용한 사이트와 페이지, 그리고 출처 유형 분포입니다.
              </p>
            </div>
            {report.citations ? (
              <>
                <CitationTypes types={report.citations.types} answers={report.citations.answers} />
                <div className="space-y-2.5">
                  <h3 className="font-display text-base font-bold text-fg">이번 주 많이 인용된 사이트와 페이지</h3>
                  <CitationDomains domains={report.citations.domains} limit={10} />
                </div>
                {surfaces.length > 0 ? (
                  <div className="space-y-2.5">
                    <h3 className="font-display text-base font-bold text-fg">AI 서비스별 취재 경로</h3>
                    <SurfacePaths surfaces={surfaces} citations={report.citations} />
                  </div>
                ) : null}
                <p className="font-mono text-[11px] leading-relaxed text-fg-muted">
                  근거: GenRank.com <code className="rounded bg-white/[0.06] px-1">/categories/{report.key}/citations</code> · {label} ({dotDate(report.citations.week_start ?? report.weekStart)})
                </p>
              </>
            ) : (
              <p className="rounded-xl border border-dashed border-line px-3 py-4 text-sm text-fg-soft">이번 주 인용 출처 데이터를 불러오지 못했습니다.</p>
            )}
          </section>
        ) : null}

        {tab === 'questions' ? (
          <section className="space-y-6">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-fg-muted">Questions</p>
              <h2 className="mt-1 font-display text-xl font-bold text-fg sm:text-2xl">AI가 이 업종에서 받는 질문</h2>
              <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-fg-soft">
                GenRank.com 질문 랭킹 점수(검색 수요 + AI 추정) 순으로 정렬했습니다. ‘정식 순위 공개’는 4주 동안 충분한 업체가 언급되고 AI 두 곳 이상이 같은 업체를 언급해 공개 게이트를 통과한 질문입니다.
              </p>
            </div>
            {report.topQuestionResult ? (
              <div className="space-y-3">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-fg-muted">Top question · 실제 답변</p>
                  <h3 className="mt-1 font-display text-lg font-bold text-fg sm:text-xl">대표 질문 “{report.topQuestionResult.text}”의 이번 주 실제 답변</h3>
                  <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-fg-soft">
                    AI 6곳이 실제로 어떤 순서로 브랜드 이름을 부르고 어디를 인용했는지 원문과 함께 봅니다. AI 칩을 눌러 서비스별 답변을 비교해 보세요.
                  </p>
                </div>
                <AIAnswerInspector results={[report.topQuestionResult]} entityName="" highlightEntity={false} />
              </div>
            ) : null}
            <div className="space-y-2.5">
              <h3 className="font-display text-base font-bold text-fg">질문 랭킹 {activeQuestions}개</h3>
              <IndustryQuestions questions={report.questions} />
            </div>
          </section>
        ) : null}

        <div className="mt-8 space-y-3">
          <Disclaimer />
          <div className="rounded-2xl border border-line bg-surface/50 p-4 text-xs leading-relaxed text-fg-muted">
            <p>
              <strong className="text-fg-soft">데이터 안내</strong> · 모든 숫자는 {label} ({dotDate(report.weekStart)}) 에디션의 GenRank.com API v2 응답입니다. 측정 창: 최근 4주 · Methodology{' '}
              {report.methodologyVersion}.
            </p>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
              <a href={report.genrankLinks.category} target="_blank" rel="noopener noreferrer" className="font-semibold text-accent underline decoration-accent/40 underline-offset-2 hover:decoration-accent">
                GenRank.com에서 {report.name} 순위 보기 ↗
              </a>
              <Link href="/#industries" className="font-semibold text-fg-soft underline underline-offset-2 hover:text-fg">
                다른 업종 지도 보기 →
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
