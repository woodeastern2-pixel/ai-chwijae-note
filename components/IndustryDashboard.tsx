'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import type { IndustryReport } from '@/lib/report/buildIndustry';
import type { CategoryMatrixResponse, CategoryRankingRow } from '@/lib/genrank/types';
import { shortSurfaceLabel, surfaceHex, surfaceLabel } from '@/lib/genrank/labels';
import { GENRANK_LINK_LABEL, entityUrlFor } from '@/lib/genrank/links';
import { dotDate, formatNumber, formatScore, weekLabel } from '@/lib/report/format';
import { issueLabel } from '@/lib/report/notebook';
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

const TABS: { id: TabId; label: string }[] = [
  { id: 'ranking', label: '순위 호외' },
  { id: 'matrix', label: 'AI 6인 교차표' },
  { id: 'citations', label: '취재원 지도' },
  { id: 'questions', label: '질문·진술 기록' },
];

type RankFilter = 'all' | 'up' | 'down' | 'new';

function deltaOf(row: CategoryRankingRow): number | null {
  if (row.previous_rank === null || row.previous_rank === undefined) return null;
  return row.previous_rank - row.rank;
}

function DeltaBadge({ row }: { row: CategoryRankingRow }) {
  const d = deltaOf(row);
  if (d === null) return <span className="rounded-sm bg-data-soft px-1.5 py-0.5 font-mono text-[10px] font-semibold text-data">NEW</span>;
  if (d > 0) return <span className="tnum rounded-sm bg-pos-soft px-1.5 py-0.5 text-[11px] font-bold text-pos">▲ {d}</span>;
  if (d < 0) return <span className="tnum rounded-sm bg-neg-soft px-1.5 py-0.5 text-[11px] font-bold text-neg">▼ {Math.abs(d)}</span>;
  return <span className="rounded-sm bg-fill-2 px-1.5 py-0.5 text-[11px] text-fg-muted">– 유지</span>;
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
    return <p className="rounded-sm border border-dashed border-line px-3 py-4 text-sm text-fg-soft">이번 주 순위 데이터가 없습니다.</p>;
  }

  return (
    <div className="space-y-4">
      {/* podium — 호외 머리기사 3곳 */}
      {query.trim() === '' && filter === 'all' ? (
        <div className="grid gap-3 sm:grid-cols-3">
          {rankings.slice(0, 3).map((row, index) => (
            <div
              key={row.id}
              className={`relative border p-4 ${index === 0 ? 'border-line-strong bg-surface' : 'border-line bg-surface'}`}
            >
              <div className="flex items-start justify-between gap-2">
                <span className={`tnum grid h-9 w-9 place-items-center font-display text-base font-black ${index === 0 ? 'bg-accent text-canvas' : 'bg-fill-2 text-fg-soft'}`}>{row.rank}</span>
                <DeltaBadge row={row} />
              </div>
              <Link href={`/note/${row.id}${demo ? '?demo=1' : ''}`} className="mt-3 block truncate font-display text-[18px] font-bold text-fg hover:text-accent">
                {row.name}
              </Link>
              <p className="tnum mt-1 font-display text-2xl font-black leading-none text-fg">
                {formatScore(row.score)}
                <span className="ml-1 font-sans text-xs font-normal text-fg-muted">점</span>
              </p>
              <div className="mt-3 h-1.5 w-full bg-fill-2">
                <div className={`h-full ${index === 0 ? 'bg-accent' : 'bg-data'}`} style={{ width: `${Math.max((row.score / topScore) * 100, 4)}%` }} />
              </div>
              <a
                href={entityUrlFor(row)}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-block font-mono text-[10.5px] text-fg-muted underline decoration-line underline-offset-2 hover:text-accent hover:decoration-accent"
              >
                {GENRANK_LINK_LABEL}
              </a>
            </div>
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
            className="w-full rounded-sm border border-line bg-surface py-2 pl-9 pr-3 text-[13px] text-fg outline-none transition-colors placeholder:text-fg-muted focus:border-accent"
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
              className={`rounded-sm border px-2.5 py-2 text-xs font-medium transition-colors ${
                filter === id ? 'border-line-strong bg-fg text-canvas' : 'border-line bg-surface text-fg-soft hover:border-line-strong hover:text-fg'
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
        <div className="border border-line-strong bg-surface p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-sm font-bold text-fg">선택한 브랜드 비교 ({selected.length}곳)</h3>
            <button type="button" onClick={() => setCompareIds([])} className="rounded-sm border border-line bg-canvas px-2.5 py-1 text-[11px] text-fg-soft hover:text-fg">
              비교 지우기
            </button>
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {selected.map((row) => {
              const mrow = matrix?.rows.find((r) => r.id === row.id);
              return (
                <div key={row.id} className="rounded-sm border border-line bg-canvas p-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[11px] text-fg-muted">{row.rank}위</p>
                      <p className="truncate text-sm font-semibold text-fg">{row.name}</p>
                    </div>
                    <DeltaBadge row={row} />
                  </div>
                  <p className="tnum mt-2 font-display text-2xl font-black leading-none text-fg">
                    {formatScore(row.score)}
                    <span className="ml-1 font-sans text-xs font-normal text-fg-muted">점</span>
                  </p>
                  <div className="mt-2 h-1.5 w-full bg-fill-2">
                    <div className="h-full bg-data" style={{ width: `${Math.max((row.score / topScore) * 100, 4)}%` }} />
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
                              <span className="h-1.5 w-1.5 shrink-0" style={{ backgroundColor: surfaceHex(s.model_id) }} />
                              {shortSurfaceLabel(s.model_id, s.name)}
                            </span>
                            <div className="h-1.5 flex-1 overflow-hidden bg-fill-2">
                              <div className="h-full bg-data" style={{ width: `${mentions > 0 ? Math.max(rate, 4) : 0}%` }} />
                            </div>
                            <span className="tnum w-8 shrink-0 text-right text-[11px] text-fg-soft">
                              {mentions}/{trials}
                            </span>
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
        <p className="rounded-sm border border-dashed border-line px-3 py-5 text-center text-sm text-fg-soft">조건에 맞는 브랜드가 없습니다. 검색어나 필터를 바꿔 보세요.</p>
      ) : (
        <ol className="overflow-hidden border border-line bg-surface">
          {filtered.map((row) => {
            const width = Math.max((row.score / topScore) * 100, 3);
            const compared = compareIds.includes(row.id);
            return (
              <li
                key={row.id}
                className={`grid grid-cols-[2.2rem_1fr_auto] items-center gap-3 border-b border-line px-3 py-2.5 transition-colors last:border-b-0 ${
                  compared ? 'bg-accent-soft' : 'hover:bg-fill-1'
                }`}
              >
                <span className={`tnum grid h-7 w-7 place-items-center font-display text-sm font-bold ${row.rank <= 3 ? 'bg-accent text-canvas' : 'bg-fill-2 text-fg-soft'}`}>{row.rank}</span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <Link href={`/note/${row.id}${demo ? '?demo=1' : ''}`} className="truncate text-sm font-medium text-fg underline-offset-2 hover:text-accent hover:underline">
                      {row.name}
                    </Link>
                    <a
                      href={entityUrlFor(row)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-mono text-[10.5px] text-fg-muted underline decoration-line underline-offset-2 hover:text-accent hover:decoration-accent"
                    >
                      {GENRANK_LINK_LABEL}
                    </a>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden bg-fill-2">
                    <div className="h-full bg-track-fill" style={{ width: `${width}%` }} />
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
                    className={`rounded-sm border px-2 py-1 text-[11px] font-medium transition-colors ${
                      compared ? 'border-line-strong bg-fg text-canvas' : 'border-line bg-canvas text-fg-soft hover:border-line-strong hover:text-fg'
                    }`}
                  >
                    {compared ? '비교 중' : '+ 비교'}
                  </button>
                </div>
              </li>
            );
          })}
        </ol>
      )}
      <p className="text-[11px] leading-relaxed text-fg-muted">두 곳 이상 [+ 비교]를 누르면 점수·순위 변동·AI별 언급률을 나란히 비교합니다. 브랜드 이름을 누르면 그 브랜드의 주간 취재노트가 열립니다.</p>
    </div>
  );
}

export function IndustryDashboard({ report, demo }: { report: IndustryReport; demo: boolean }) {
  const [tab, setTab] = useState<TabId>('ranking');
  const label = weekLabel(report.weekStart);
  const issue = issueLabel(report.weekStart);
  const surfaces = (report.matrix?.surfaces ?? []).map((s) => ({ model_id: s.model_id, name: s.name, weight: Math.round(s.weight) }));
  const activeQuestions = report.questions.length;

  return (
    <div>
      <div className="border-b border-line-strong bg-surface">
        <div className="mx-auto max-w-6xl px-4 pb-5 pt-4 sm:px-6 sm:pb-7">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <Link
              href="/#industries"
              className="no-print inline-flex items-center gap-1.5 rounded-sm border border-line bg-canvas px-2.5 py-1.5 text-xs font-medium text-fg-soft transition-colors hover:border-line-strong hover:text-fg"
            >
              ← AI 취재노트 1면
            </Link>
            <div className="flex flex-wrap items-center gap-2">
              {demo ? <span className="rounded-sm border border-data-line bg-data-soft px-2.5 py-1 font-mono text-[11px] font-semibold text-data-text">데모 · 저장된 {label} 스냅샷</span> : null}
              <PrintButton />
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 border-b border-line pb-2 font-mono text-[11px] uppercase tracking-[0.14em] text-accent">
            <span>업종 취재지도 · 순위 호외</span>
            <span className="text-fg-muted">|</span>
            <span className="text-fg-soft">
              {issue} ({dotDate(report.weekStart)}) · {report.nameEn}
            </span>
            <a
              href={report.genrankLinks.category}
              target="_blank"
              rel="noopener noreferrer"
              className="ml-auto font-semibold normal-case tracking-normal text-accent underline decoration-accent/50 underline-offset-4 hover:decoration-accent"
            >
              {GENRANK_LINK_LABEL}
            </a>
          </div>

          <h1 className="mt-3 font-display text-[32px] font-black leading-[1.1] tracking-tight text-fg sm:text-5xl">{report.name}</h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-fg-soft">
            AI 6곳이 이 업종 질문에 답할 때 <strong className="text-fg">누가 언급되고, 무엇을 읽고 인용하는지</strong>를 한 화면에 모은 취재지도입니다. 브랜드 이름을 누르면 그 브랜드의 주간
            취재노트가 열립니다.
          </p>

          <div className="mt-4 grid grid-cols-2 gap-0 border border-line sm:grid-cols-4">
            <div className="border-b border-r border-line bg-surface-2 px-3 py-2.5 sm:border-b-0">
              <p className="font-mono text-[10.5px] uppercase tracking-wider text-fg-muted">순위 브랜드</p>
              <p className="tnum mt-1 font-display text-2xl font-black leading-none text-fg">{formatNumber(report.totalBrands)}곳</p>
            </div>
            <div className="border-b border-line px-3 py-2.5 sm:border-b-0 sm:border-r">
              <p className="font-mono text-[10.5px] uppercase tracking-wider text-fg-muted">측정 질문(활성)</p>
              <p className="tnum mt-1 font-display text-2xl font-black leading-none text-fg">{formatNumber(report.questionCount)}개</p>
            </div>
            <div className="border-r border-line px-3 py-2.5">
              <p className="font-mono text-[10.5px] uppercase tracking-wider text-fg-muted">지역 질문</p>
              <p className="tnum mt-1 font-display text-2xl font-black leading-none text-fg">{formatNumber(report.categoryListItem?.regional_questions ?? 0)}개</p>
            </div>
            <div className="px-3 py-2.5">
              <p className="font-mono text-[10.5px] uppercase tracking-wider text-fg-muted">측정 주</p>
              <p className="tnum mt-1 font-display text-xl font-black leading-none text-fg">{label}</p>
              <p className="tnum mt-1 font-mono text-[11px] text-fg-muted">{dotDate(report.weekStart)} 에디션</p>
            </div>
          </div>

          <div className="mt-4 space-y-2">
            <AttributionBar weekStart={report.weekStart} methodologyVersion={report.methodologyVersion} next={report.methodology?.next ?? null} genrankHref={report.genrankLinks.category} />
            <FreshnessNote freshness={report.freshness} />
            {report.warnings.length > 0 ? (
              <p className="rounded-sm border border-warn-line bg-warn-soft px-3 py-2 text-xs leading-relaxed text-warn-text">일부 데이터를 불러오지 못했습니다 — {report.warnings.join(' ')}</p>
            ) : null}
          </div>
        </div>
      </div>

      {/* sticky tabs */}
      <div className="sticky top-[50px] z-30 border-b border-line-strong bg-canvas/95">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div role="tablist" aria-label="업종 취재지도 탭" className="flex gap-0 overflow-x-auto no-scrollbar">
            {TABS.map((t) => {
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  id={`ind-tab-${t.id}`}
                  aria-selected={active}
                  aria-controls={`ind-panel-${t.id}`}
                  onClick={() => setTab(t.id)}
                  className={`inline-flex shrink-0 items-center whitespace-nowrap border-b-2 px-3 py-2.5 text-[13px] font-bold transition-colors ${
                    active ? 'border-accent text-fg' : 'border-transparent text-fg-soft hover:bg-fill-1 hover:text-fg'
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        {tab === 'ranking' ? (
          <section id="ind-panel-ranking" role="tabpanel" aria-labelledby="ind-tab-ranking" className="space-y-4">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-fg-muted">Ranking extra · 순위 호외</p>
              <h2 className="mt-1 font-display text-[22px] font-black text-fg sm:text-[26px]">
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
          <section id="ind-panel-matrix" role="tabpanel" aria-labelledby="ind-tab-matrix" className="space-y-4">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-fg-muted">Cross table · AI 6인 교차표</p>
              <h2 className="mt-1 font-display text-[22px] font-black text-fg sm:text-[26px]">같은 질문인데, AI마다 꼽는 브랜드가 다르다</h2>
              <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-fg-soft">
                상위 10곳이 각 AI 서비스 답변에서 언급된 횟수입니다(최근 4주, 서피스당 20회 질문). 칸이 진할수록 그 AI가 자주 언급했습니다.
              </p>
            </div>
            {report.matrix ? (
              <SurfaceMatrix surfaces={surfaces} rows={report.matrix.rows} linkToNotes />
            ) : (
              <p className="rounded-sm border border-dashed border-line px-3 py-4 text-sm text-fg-soft">이번 주 AI별 언급표를 불러오지 못했습니다.</p>
            )}
          </section>
        ) : null}

        {tab === 'citations' ? (
          <section id="ind-panel-citations" role="tabpanel" aria-labelledby="ind-tab-citations" className="space-y-4">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-fg-muted">Citation map · 취재원 지도</p>
              <h2 className="mt-1 font-display text-[22px] font-black text-fg sm:text-[26px]">AI는 이 업종에서 어디를 읽었나</h2>
              <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-fg-soft">{report.name} 답변들이 이번 주 가장 많이 인용한 사이트와 페이지, 그리고 출처 유형 분포입니다.</p>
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
                  근거: GenRank.com <code className="rounded-sm bg-fill-2 px-1">/categories/{report.key}/citations</code> · {label} ({dotDate(report.citations.week_start ?? report.weekStart)})
                </p>
              </>
            ) : (
              <p className="rounded-sm border border-dashed border-line px-3 py-4 text-sm text-fg-soft">이번 주 인용 출처 데이터를 불러오지 못했습니다.</p>
            )}
          </section>
        ) : null}

        {tab === 'questions' ? (
          <section id="ind-panel-questions" role="tabpanel" aria-labelledby="ind-tab-questions" className="space-y-6">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-fg-muted">Question transcripts · 질문·진술 기록</p>
              <h2 className="mt-1 font-display text-[22px] font-black text-fg sm:text-[26px]">AI가 이 업종에서 받는 질문</h2>
              <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-fg-soft">
                GenRank.com 질문 랭킹 점수(검색 수요 + AI 추정) 순으로 정렬했습니다. ‘정식 순위 공개’는 4주 동안 충분한 업체가 언급되고 AI 두 곳 이상이 같은 업체를 언급해 공개 게이트를 통과한 질문입니다.
              </p>
            </div>
            {report.topQuestionResult ? (
              <div className="space-y-3">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-fg-muted">Top question · 실제 답변</p>
                  <h3 className="mt-1 font-display text-lg font-bold text-fg sm:text-xl">대표 질문 “{report.topQuestionResult.text}”의 이번 주 실제 답변</h3>
                  <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-fg-soft">AI 6곳이 실제로 어떤 순서로 브랜드 이름을 언급하고 어디를 인용했는지 원문과 함께 봅니다. AI 칩을 눌러 서비스별 답변을 비교해 보세요.</p>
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
          <div className="rounded-sm border border-line bg-surface p-4 text-xs leading-relaxed text-fg-muted">
            <p>
              <strong className="text-fg-soft">데이터 안내</strong> · 모든 숫자는 {label} ({dotDate(report.weekStart)}) 에디션의 GenRank.com API v2 응답입니다. 측정 창: 최근 4주 · Methodology{' '}
              {report.methodologyVersion}.
            </p>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
              <a href={report.genrankLinks.category} target="_blank" rel="noopener noreferrer" className="font-semibold text-accent underline decoration-accent/40 underline-offset-2 hover:decoration-accent">
                {GENRANK_LINK_LABEL}
              </a>
              <Link href="/#industries" className="font-semibold text-fg-soft underline underline-offset-2 hover:text-fg">
                다른 업종 취재지도 보기 →
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
