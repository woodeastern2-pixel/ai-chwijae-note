'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import type { NoteReport } from '@/lib/report/buildNote';
import { buildAxContext, buildDeskBriefing, type DeskChip } from '@/lib/ax/context';
import type { DraftTarget } from '@/lib/ax/drafts';
import { DEMO_MANIFEST } from '@/lib/demo';
import { dotDate, formatNumber, formatScore, josa, pct, truncate, weekLabel } from '@/lib/report/format';
import { typeTotals } from '@/lib/report/rules';
import { typeHex, typeLabel, typeExample } from '@/lib/genrank/labels';
import { GENRANK_LINK_LABEL, categoryUrl, entityUrlFor } from '@/lib/genrank/links';
import { buildNewsroom } from '@/lib/report/newsroom';
import { buildChecklist, issueLabel, snapshotFromReport } from '@/lib/report/notebook';
import { AttributionBar } from '@/components/AttributionBar';
import { FreshnessNote } from '@/components/FreshnessNote';
import { PrintButton } from '@/components/PrintButton';
import { CategoryTabs } from '@/components/CategoryTabs';
import { Disclaimer } from '@/components/Disclaimer';
import { AIAnswerInspector } from '@/components/AIAnswerInspector';
import { AXWorkbench } from '@/components/AXWorkbench';
import { RankingsTable } from '@/components/RankingsTable';
import { SurfaceMatrix } from '@/components/SurfaceMatrix';
import { CitationTypes } from '@/components/CitationTypes';
import { CitationDomains } from '@/components/CitationDomains';
import { SurfacePaths } from '@/components/SurfacePaths';
import { SourceList } from '@/components/SourceList';
import { QuestionCards } from '@/components/QuestionCards';
import { ScoreGauge } from '@/components/charts/ScoreGauge';
import { RadarChart } from '@/components/charts/RadarChart';
import { TrendChart } from '@/components/charts/TrendChart';
import { SourceGapChart } from '@/components/charts/SourceGapChart';
import { SurfaceCompare } from '@/components/charts/SurfaceCompare';
import { Sparkline } from '@/components/charts/Sparkline';
import { DonutChart } from '@/components/charts/DonutChart';
import { QuestionHeadToHead } from '@/components/QuestionHeadToHead';
import { PageAuditPanel } from '@/components/PageAuditPanel';
import { LeadStory } from '@/components/newsroom/LeadStory';
import { NewsroomBriefing } from '@/components/newsroom/NewsroomBriefing';
import { WeekNotebook } from '@/components/notebook/WeekNotebook';

type TabId = 'front' | 'cross' | 'duel' | 'sources' | 'desk' | 'audit';

const TABS: { id: TabId; label: string; sub: string }[] = [
  { id: 'front', label: '1면 · 취재 요약', sub: '톱기사·발견' },
  { id: 'cross', label: '교차취재 · AI 6인', sub: '답변 인스펙터' },
  { id: 'duel', label: '1:1 대조 · 승패', sub: '역전 후보' },
  { id: 'sources', label: '취재원 · 인용 출처', sub: '도메인·유형' },
  { id: 'desk', label: '교정지 · 초안·마감표', sub: '초안·체크리스트' },
  { id: 'audit', label: '현장검증 · 페이지 진단', sub: '실시간 URL·HTML' },
];

const READING_NOTES: { title: string; body: string }[] = [
  {
    title: '관찰과 추천을 나눠 읽으세요',
    body: '카드의 "관찰"은 GenRank.com API 응답에 있는 사실이고, "추천 행동"과 생성된 초안은 그 사실에서 출발한 가설입니다. 인용과 추천 사이의 인과관계를 보장하지 않습니다.',
  },
  {
    title: 'AI 추천은 품질 순위가 아닙니다',
    body: 'AI 6곳이 같은 질문에 답한 내용을 정리한 GenRank.com의 지수이며, 위에 표시된 측정 주(2026-52주)와 방법론 버전(Methodology 7.2)의 결과입니다.',
  },
  {
    title: '매주 일요일 새 에디션',
    body: 'GenRank.com의 한국어 지수는 매주 일요일 00:00(KST)에 새로 측정됩니다. 이 노트는 새 에디션이 나오면 같은 주소에서 최신 숫자로 다시 열립니다.',
  },
];

function toneClass(tone: DeskChip['tone']) {
  switch (tone) {
    case 'neg':
      return 'border-neg-line bg-neg-soft text-neg-text';
    case 'pos':
      return 'border-pos-line bg-pos-soft text-pos-text';
    case 'warn':
      return 'border-warn-line bg-warn-soft text-warn-text';
    case 'data':
    default:
      return 'border-data-line bg-data-soft text-data-text';
  }
}

function KpiChip({ label, value, sub, children }: { label: string; value: string; sub?: string; children?: React.ReactNode }) {
  return (
    <div className="flex shrink-0 items-center gap-2.5 border-r border-line px-3 py-1 last:border-r-0">
      <div>
        <p className="font-mono text-[10.5px] uppercase leading-none tracking-wider text-fg-muted">{label}</p>
        <p className="tnum mt-1 flex items-baseline gap-1 font-display text-[15px] font-bold leading-none text-fg">
          {value}
          {sub ? <span className="font-sans text-[11px] font-normal text-fg-muted">{sub}</span> : null}
        </p>
      </div>
      {children}
    </div>
  );
}

function Panel({
  title,
  eyebrow,
  className = '',
  children,
  aside,
}: {
  title: string;
  eyebrow?: string;
  className?: string;
  children: React.ReactNode;
  aside?: React.ReactNode;
}) {
  return (
    <section className={`rounded-sm border border-line bg-surface p-4 sm:p-5 ${className}`}>
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2 border-b border-line pb-2">
        <div>
          {eyebrow ? <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-fg-muted">{eyebrow}</p> : null}
          <h3 className="mt-0.5 font-display text-[16px] font-bold leading-snug text-fg">{title}</h3>
        </div>
        {aside}
      </div>
      {children}
    </section>
  );
}

export function NoteDashboard({ report, demo }: { report: NoteReport; demo: boolean }) {
  const [tab, setTab] = useState<TabId>('front');
  const [axRequest, setAxRequest] = useState<{ target: DraftTarget; nonce: number } | null>(null);
  const [auditFocus, setAuditFocus] = useState<string | null>(null);
  const [auditVisited, setAuditVisited] = useState(false);

  // "현장검증" 탭은 한 번 열면 탭을 오가도 진단 결과를 유지한다(숨김 처리만).
  useEffect(() => {
    if (tab === 'audit') setAuditVisited(true);
  }, [tab]);

  const ctx = useMemo(() => buildAxContext(report), [report]);
  const insight = useMemo(() => buildDeskBriefing(ctx), [ctx]);
  const newsroom = useMemo(() => buildNewsroom(report), [report]);
  const notebookSnapshot = useMemo(() => snapshotFromReport(report), [report]);
  const notebookChecklist = useMemo(() => buildChecklist(report), [report]);

  const {
    entity,
    category,
    categories,
    weekStart,
    methodologyVersion,
    freshness,
    warnings,
    surfaces,
    ourCells,
    rival,
    rivalCells,
    trend,
    ourSources,
    rivalSources,
    citations,
    questions,
    questionResults,
    actions,
    matrixRows,
    rankings,
    scoreSummary,
    coMentions,
  } = report;

  const label = weekLabel(weekStart);
  const issue = issueLabel(weekStart);
  const zeroState = !report.hasCategoryMentions;
  const calledCount = ourCells.filter((c) => c.mentions > 0).length;
  const surfaceCount = surfaces.length;
  const gap = rival && report.ourScore !== null ? rival.gap : null;
  const ourTypeTotals = typeTotals(ourSources);
  const sortedOurTypes = Object.entries(ourTypeTotals).sort((a, b) => b[1] - a[1]);
  const ourDomains = new Set(ourSources.map((s) => s.domain));
  const sharedDomains = rivalSources.filter((s) => ourDomains.has(s.domain)).slice(0, 6);
  const rivalOnlyDomains = rivalSources.filter((s) => !ourDomains.has(s.domain)).slice(0, 6);
  const rankSpark = trend.map((p) => (p.total > 1 ? (p.total - p.rank) / (p.total - 1) : 0.5));
  const rankDelta = report.ourPreviousRank !== null && report.ourRank !== null ? report.ourPreviousRank - report.ourRank : null;
  const rivalTag = rival ? (rival.rank === 1 ? '1위' : `${rival.rank}위`) : '1위';
  const brandUrl = entityUrlFor({ slug: entity.slug, name: entity.name });

  function openAx(target: DraftTarget) {
    setAxRequest({ target, nonce: Date.now() });
    setTab('desk');
  }

  const categoriesForType = citations
    ? [...citations.types]
        .map((t) => ({ type: t.type, responses: t.by_model.reduce((sum, m) => sum + m.responses, 0) }))
        .filter((t) => t.responses > 0)
        .sort((a, b) => b.responses - a.responses)
    : [];

  // "현장검증" 원클릭 칩: 실제 AI 답변이 인용한 URL + 업종 인용 URL (응답 수 많은 순).
  const auditCitationChips = useMemo(() => {
    const map = new Map<string, { url: string; label: string; responses: number }>();
    for (const r of questionResults) {
      for (const s of r.surfaces) {
        for (const c of s.citations) {
          if (!/^https?:\/\//i.test(c.url)) continue;
          const cur = map.get(c.url);
          if (cur) cur.responses += 1;
          else map.set(c.url, { url: c.url, label: c.title ? `${c.domain} — ${truncate(c.title, 24)}` : c.domain, responses: 1 });
        }
      }
    }
    for (const d of citations?.domains ?? []) {
      for (const u of d.urls) {
        if (!/^https?:\/\//i.test(u.url)) continue;
        const cur = map.get(u.url);
        if (cur) cur.responses += u.responses;
        else map.set(u.url, { url: u.url, label: u.title ? `${d.domain} — ${truncate(u.title, 24)}` : d.domain, responses: u.responses });
      }
    }
    return [...map.values()].sort((a, b) => b.responses - a.responses).slice(0, 6);
  }, [questionResults, citations]);

  const auditQuestions = useMemo(
    () => questions.map((q) => ({ slug: q.slug, text: q.text, inclusionRate: q.inclusionRate, rankScore: q.rankScore })),
    [questions],
  );

  function openAudit(questionText?: string) {
    setAuditFocus(questionText ?? null);
    setTab('audit');
  }

  return (
    <div>
      {/* ---------- masthead / note header ---------- */}
      <div className="border-b border-line-strong bg-surface">
        <div className="mx-auto max-w-6xl px-4 pb-5 pt-4 sm:px-6 sm:pb-7">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <Link
              href="/"
              className="no-print inline-flex items-center gap-1.5 rounded-sm border border-line bg-canvas px-2.5 py-1.5 text-xs font-medium text-fg-soft transition-colors hover:border-line-strong hover:text-fg"
            >
              ← 다른 브랜드 찾기
            </Link>
            <div className="flex flex-wrap items-center gap-2">
              {demo ? (
                <span className="rounded-sm border border-data-line bg-data-soft px-2.5 py-1 font-mono text-[11px] font-semibold text-data-text">
                  데모 · 저장된 {label} 스냅샷
                </span>
              ) : null}
              <Link
                href={`/industry/${category?.key ?? DEMO_MANIFEST.industries[0].key}${demo ? '?demo=1' : ''}`}
                className="no-print rounded-sm border border-line bg-canvas px-2.5 py-1.5 text-xs font-medium text-fg-soft transition-colors hover:border-line-strong hover:text-fg"
              >
                업종 취재지도 ↗
              </Link>
              <PrintButton />
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 border-b border-line pb-2 font-mono text-[11px] uppercase tracking-[0.14em] text-accent">
            <span>AI 취재노트</span>
            <span className="text-fg-muted">|</span>
            <span className="text-fg-soft">
              {issue} ({dotDate(weekStart)}) · {category ? `${category.name} 편` : '업종 미분류'}
            </span>
            <span className="ml-auto flex flex-wrap gap-x-3 gap-y-1 normal-case tracking-normal">
              <a href={brandUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-accent underline decoration-accent/50 underline-offset-4 hover:decoration-accent">
                {GENRANK_LINK_LABEL}
              </a>
              {category ? (
                <a href={categoryUrl(category.key)} target="_blank" rel="noopener noreferrer" className="text-fg-muted underline decoration-line underline-offset-4 hover:text-fg">
                  업종 원문 ↗
                </a>
              ) : null}
            </span>
          </div>

          <div className="mt-4 grid gap-5 md:grid-cols-[1fr_auto] md:items-start">
            <div className="min-w-0">
              <h1 className="break-words font-display text-[34px] font-black leading-[1.1] tracking-tight text-fg sm:text-[48px]">{entity.name}</h1>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-fg-soft">
                {entity.type ? (
                  <span className="mr-2 rounded-sm border border-line-strong bg-fill-1 px-1.5 py-0.5 font-mono text-[11px] text-fg-soft">{entity.type}</span>
                ) : null}
                {entity.description ?? ''}
              </p>
              {entity.aliases.length > 1 ? <p className="mt-1.5 text-[11px] text-fg-muted">다른 이름: {entity.aliases.slice(1, 5).join(' · ')}</p> : null}
              <div className="mt-3.5">
                <CategoryTabs entityId={entity.id} categories={categories} currentKey={category?.key ?? null} demo={demo} />
              </div>
              {report.categoryMissing ? (
                <p className="mt-2 text-xs text-warn-text">
                  요청한 업종({report.categoryRequested})은 이 브랜드의 순위 업종이 아니어서 {category?.name} 노트를 보여 드립니다.
                </p>
              ) : null}
            </div>

            <div className="w-fit border border-line bg-canvas px-4 py-3 md:justify-self-end">
              <span className="block font-display text-[26px] font-black leading-none tracking-tight text-fg">{label}</span>
              <span className="tnum mt-1.5 block font-mono text-[11px] text-fg-soft">{dotDate(weekStart)} 에디션</span>
              <span className="mt-0.5 block font-mono text-[11px] text-fg-muted">Methodology {methodologyVersion}</span>
              {report.methodology?.next ? (
                <span className="mt-1.5 block border-t border-line pt-1.5 font-mono text-[11px] text-fg-muted">
                  다음 에디션 {dotDate(report.methodology.next.effective_from)} · v{report.methodology.next.version}
                </span>
              ) : null}
            </div>
          </div>

          <div className="mt-4 space-y-2">
            <AttributionBar weekStart={weekStart} methodologyVersion={methodologyVersion} next={report.methodology?.next ?? null} genrankHref={report.genrankLinks.entity} />
            <div className="flex flex-wrap items-center gap-2">
              <FreshnessNote freshness={freshness} />
            </div>
            {warnings.length > 0 ? (
              <p className="rounded-sm border border-warn-line bg-warn-soft px-3 py-2 text-xs leading-relaxed text-warn-text">일부 데이터를 불러오지 못했습니다 — {warnings.join(' ')}</p>
            ) : null}
          </div>
        </div>
      </div>

      {/* ---------- sticky KPI strip + editor's tabs ---------- */}
      <div className="sticky top-14 z-30 border-b border-line-strong bg-canvas/95">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex items-center gap-0 overflow-x-auto py-1.5 no-scrollbar" aria-label="핵심 지표">
            <KpiChip label="업종 순위" value={report.ourRank !== null ? `${report.ourRank}위` : '—'} sub={report.totalBrands ? `/ ${formatNumber(report.totalBrands)}곳` : undefined}>
              <div className="flex flex-col items-end gap-0.5">
                {rankDelta !== null && rankDelta !== 0 ? (
                  <span className={`tnum text-[11px] font-bold ${rankDelta > 0 ? 'text-pos' : 'text-neg'}`}>{rankDelta > 0 ? `▲ ${rankDelta}` : `▼ ${Math.abs(rankDelta)}`}</span>
                ) : rankDelta === 0 ? (
                  <span className="text-[11px] text-fg-muted">– 유지</span>
                ) : null}
                {rankSpark.length > 1 ? <Sparkline values={rankSpark} width={56} height={18} stroke="var(--chart-cyan)" /> : null}
              </div>
            </KpiChip>
            <KpiChip label="GenRank 점수" value={report.ourScore !== null ? formatScore(report.ourScore) : '—'} sub="점" />
            <KpiChip label="4주 언급률" value={`${pct(scoreSummary.mentions_4w, scoreSummary.trials_4w)}%`} sub={`${formatNumber(scoreSummary.mentions_4w)}/${formatNumber(scoreSummary.trials_4w)}회`} />
            <KpiChip label="불러준 AI" value={surfaceCount > 0 ? `${calledCount}/${surfaceCount}` : '—'} sub="곳" />
            {rival ? (
              <KpiChip
                label={rival.rank === 1 ? '1위와 격차' : `${rival.rank}위와 격차`}
                value={gap !== null ? (gap > 0 ? `-${formatScore(gap)}` : `+${formatScore(Math.abs(gap))}`) : '—'}
                sub={`점 · ${rival.name}`}
              />
            ) : null}
          </div>

          <div
            role="tablist"
            aria-label="브랜드 취재노트 탭"
            className="flex gap-0 overflow-x-auto border-t border-line no-scrollbar"
          >
            {TABS.map((t) => {
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  id={`tab-${t.id}`}
                  aria-selected={active}
                  aria-controls={`panel-${t.id}`}
                  onClick={() => setTab(t.id)}
                  className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap border-b-2 px-3 py-2.5 text-[13px] font-bold transition-colors ${
                    active ? 'border-accent text-fg' : 'border-transparent text-fg-soft hover:bg-fill-1 hover:text-fg'
                  }`}
                >
                  {t.label}
                  <span className={`hidden font-mono text-[10.5px] font-normal xl:inline ${active ? 'text-accent' : 'text-fg-muted'}`}>{t.sub}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* ---------- tab panels ---------- */}
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        {tab === 'front' ? (
          <div id="panel-front" role="tabpanel" aria-labelledby="tab-front" className="space-y-5">
            {zeroState ? (
              <section className="rounded-sm border border-warn-line bg-warn-soft p-5 sm:p-6">
                <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-warn-text">아직 AI 답변에 이름이 없습니다</p>
                <h2 className="mt-2 font-display text-xl font-bold leading-snug text-fg sm:text-2xl">
                  {report.entityHasAnyMentions
                    ? `‘${category?.name}’ 업종 AI 답변에서는 ${josa(entity.name, '이/가')} 아직 불리지 않았습니다`
                    : `아직 AI 답변에 ${josa(entity.name, '이/가')} 나오지 않았습니다`}
                </h2>
                <p className="mt-2 max-w-3xl text-sm leading-relaxed text-fg-soft">
                  GenRank.com은 최근 4주 동안 AI 답변에 이름이 나온 브랜드만 순위에 올립니다. 소상공인 대부분이 아직 이 상태입니다. 그래서 여기서는 막연한 조언 대신,{' '}
                  <strong className="text-fg">같은 업종 {rival ? `1위 ${josa(rival.name, '와/과')} ` : ''}AI가 실제로 인용한 출처·페이지·질문</strong>을 먼저 보여 드립니다. 이번 주에 고칠 페이지 세 장도
                  여기서 출발합니다.
                </p>
                <p className="tnum mt-2 text-xs text-fg-muted">
                  ※ 최근 4주 언급 {formatNumber(scoreSummary.mentions_4w)}/{formatNumber(scoreSummary.trials_4w)}회 · 등장 질문 {scoreSummary.questions}개 · {label} 에디션 기준
                </p>
              </section>
            ) : null}

            {/* 1면 톱기사 */}
            <LeadStory
              lead={newsroom.lead}
              entityName={entity.name}
              categoryName={category?.name ?? ''}
              issue={issue}
              editionDate={dotDate(weekStart)}
              demo={demo}
            />

            {/* 데스크 브리핑 + 핵심 앵커 */}
            <section className="flex flex-col gap-3 border border-line bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-accent">{insight.eyebrow}</p>
                <p className="mt-1 font-display text-[16px] font-bold leading-snug text-fg">{insight.headline}</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {insight.chips.map((chip) => (
                    <span key={chip.label} className={`inline-flex items-center gap-1.5 rounded-sm border px-2 py-0.5 text-[11.5px] ${toneClass(chip.tone)}`}>
                      <span className="opacity-75">{chip.label}</span>
                      <strong className="font-semibold">{chip.value}</strong>
                    </span>
                  ))}
                </div>
              </div>
              <div className="flex shrink-0 flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setTab('duel')}
                  className="rounded-sm border border-line-strong bg-canvas px-3 py-2 text-[13px] font-semibold text-fg transition-colors hover:bg-fill-2"
                >
                  1:1 대조 · 승패 보기 →
                </button>
                {insight.primaryActionId ? (
                  <button
                    type="button"
                    onClick={() => openAx({ kind: 'card', id: insight.primaryActionId as string })}
                    className="rounded-sm bg-fg px-3 py-2 text-[13px] font-semibold text-canvas transition-colors hover:bg-accent-strong"
                  >
                    {insight.primaryActionLabel}
                  </button>
                ) : null}
              </div>
            </section>

            {/* 교차취재 브리핑 (단독 보도 · 진술 엇갈림 · 취재원 집중도 · 공동 출연) */}
            <NewsroomBriefing newsroom={newsroom} entityName={entity.name} rivalName={rival?.name ?? null} ourSources={ourSources} />

            {/* 데이터판 — 차트 */}
            {!zeroState ? (
              <div className="grid gap-4 lg:grid-cols-12">
                <Panel className="lg:col-span-4" eyebrow="Score" title="원형 스코어 게이지">
                  <ScoreGauge
                    score={report.ourScore}
                    maxScore={rival ? Math.max(rival.score, report.ourScore ?? 0) : report.ourScore}
                    rank={report.ourRank}
                    total={report.totalBrands}
                    categoryName={category?.name ?? ''}
                    rivalName={rival?.name ?? null}
                    gap={gap}
                  />
                  <p className="mt-3 text-center text-[11px] text-fg-muted">바깥 링 = 비교 브랜드 점수 대비 우리 점수. 같은 업종·같은 주에서만 비교할 수 있습니다.</p>
                </Panel>

                <Panel className="lg:col-span-4" eyebrow="Radar" title="AI 6곳 언급률 레이더">
                  {surfaceCount > 0 && ourCells.length > 0 ? (
                    <RadarChart surfaces={surfaces} ourCells={ourCells} rivalCells={rivalCells} ourName={entity.name} rivalName={rival?.name ?? null} />
                  ) : (
                    <p className="text-sm text-fg-soft">AI별 언급표를 불러오지 못해 레이더를 그리지 못했습니다.</p>
                  )}
                </Panel>

                <Panel className="lg:col-span-4" eyebrow="Trend" title="4주 순위 추이" aside={<span className="font-mono text-[11px] text-fg-muted">위로 갈수록 상위</span>}>
                  <TrendChart trend={trend} />
                  <p className="mt-2 text-[11px] leading-relaxed text-fg-muted">최근 4개 에디션의 업종 순위입니다. 점은 그 주 순위, 아래 숫자는 그 주 전체 브랜드 수입니다.</p>
                </Panel>

                <Panel className="lg:col-span-5" eyebrow="Surfaces" title={`AI별 언급 — 우리 vs ${rival ? rival.name : '비교 브랜드'}`}>
                  <SurfaceCompare surfaces={surfaces} ourCells={ourCells} rivalCells={rivalCells} rivalTag={rivalTag} rivalName={rival?.name ?? null} />
                </Panel>

                <Panel
                  className="lg:col-span-7"
                  eyebrow="Source gap"
                  title={rival ? `${rivalTag} ${josa(rival.name, '와/과')} 우리의 출처 유형 갭` : '출처 유형 갭 비교'}
                  aside={<span className="font-mono text-[11px] text-fg-muted">최근 4주</span>}
                >
                  {rivalSources.length > 0 ? (
                    <SourceGapChart ourSources={ourSources} rivalSources={rivalSources} ourName={entity.name} rivalName={rival?.name ?? ''} rivalTag={rivalTag} />
                  ) : (
                    <p className="rounded-sm border border-dashed border-line px-3 py-4 text-sm text-fg-soft">비교 브랜드의 인용 출처를 불러오지 못해 출처 유형 비교를 그리지 못했습니다.</p>
                  )}

                  {rivalSources.length > 0 ? (
                    <div className="mt-4 grid gap-3 sm:grid-cols-2">
                      <div className="rounded-sm border border-line bg-fill-1 p-3">
                        <h4 className="text-[13px] font-semibold text-fg">
                          {rival ? `${rival.rank}위 ${rival.name}` : '1위'}만 인용받은 곳 <span className="font-normal text-fg-muted">(우리에겐 없음)</span>
                        </h4>
                        <ul className="mt-2 flex flex-wrap gap-1.5">
                          {rivalOnlyDomains.length > 0 ? (
                            rivalOnlyDomains.map((s) => (
                              <li key={s.domain} className="inline-flex items-center gap-1.5 rounded-sm border border-neg-line bg-neg-soft px-2 py-1 text-[11px]">
                                <span className="font-medium text-fg">{s.domain}</span>
                                <span className="tnum text-fg-muted">{s.answers}회</span>
                                <span className="rounded-sm border border-line px-1 text-[10px] text-fg-soft">{typeLabel(s.type)}</span>
                              </li>
                            ))
                          ) : (
                            <li className="text-xs text-fg-muted">1위만 인용받은 도메인이 없습니다.</li>
                          )}
                        </ul>
                      </div>
                      <div className="rounded-sm border border-line bg-fill-1 p-3">
                        <h4 className="text-[13px] font-semibold text-fg">둘 다 인용받는 공통 출처</h4>
                        <ul className="mt-2 flex flex-wrap gap-1.5">
                          {sharedDomains.length > 0 ? (
                            sharedDomains.map((s) => (
                              <li key={s.domain} className="inline-flex items-center gap-1.5 rounded-sm border border-pos-line bg-pos-soft px-2 py-1 text-[11px]">
                                <span className="font-medium text-fg">{s.domain}</span>
                                <span className="tnum text-fg-muted">1위 {s.answers}회</span>
                              </li>
                            ))
                          ) : (
                            <li className="text-xs text-fg-muted">겹치는 인용 도메인이 없습니다.</li>
                          )}
                        </ul>
                      </div>
                    </div>
                  ) : null}
                </Panel>
              </div>
            ) : (
              <div className="grid gap-4 lg:grid-cols-12">
                <Panel className="lg:col-span-5" eyebrow="Benchmark" title={`${category?.name} 이번 주 순위 Top ${rankings.length || 10}`}>
                  <RankingsTable rankings={rankings} ourId={entity.id} demo={demo} />
                </Panel>
                <Panel className="lg:col-span-7" eyebrow="Citations" title="이 업종 AI 답변이 가장 많이 읽는 출처 유형">
                  {categoriesForType.length > 0 ? (
                    <DonutChart
                      centerLabel={categoriesForType.reduce((sum, t) => sum + t.responses, 0).toLocaleString('ko-KR')}
                      centerSub="인용 응답"
                      segments={categoriesForType.map((t) => ({ key: t.type, label: `${typeLabel(t.type)} · ${typeExample(t.type)}`, value: t.responses, color: typeHex(t.type) }))}
                    />
                  ) : (
                    <p className="text-sm text-fg-soft">이번 주 인용 유형 데이터를 불러오지 못했습니다.</p>
                  )}
                </Panel>
              </div>
            )}

            {/* action preview — 이번 주에 고칠 페이지 3장 */}
            {actions.length > 0 ? (
              <section className="space-y-3">
                <div className="flex flex-wrap items-end justify-between gap-2 border-b border-line-strong pb-2">
                  <div>
                    <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-fg-muted">This week · 3 prescriptions</p>
                    <h2 className="mt-1 font-display text-[22px] font-black text-fg">{zeroState ? '이 업종에서 먼저 시작할 페이지 3장' : '이번 주에 고칠 페이지 3장'}</h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTab('desk')}
                    className="rounded-sm border border-line bg-canvas px-3 py-1.5 text-xs font-semibold text-fg-soft transition-colors hover:border-line-strong hover:text-fg"
                  >
                    교정지 · 초안 마감표에서 전체 보기 →
                  </button>
                </div>
                <div className="grid gap-3 lg:grid-cols-3">
                  {actions.slice(0, 3).map((card, index) => (
                    <article key={card.id} className="flex flex-col rounded-sm border border-line bg-surface p-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-2xl font-bold leading-none text-accent">0{index + 1}</span>
                        <span className="rounded-sm border border-line-strong bg-fill-1 px-2 py-0.5 text-[11px] font-semibold text-fg-soft">{card.badge}</span>
                      </div>
                      <h3 className="mt-2.5 font-display text-[16px] font-bold leading-snug text-fg">{card.title}</h3>
                      <p className="mt-2 line-clamp-4 flex-1 text-[13px] leading-relaxed text-fg-soft">{card.action}</p>
                      <button
                        type="button"
                        onClick={() => openAx({ kind: 'card', id: card.id })}
                        className="mt-3 inline-flex items-center justify-center rounded-sm bg-fg px-3 py-2 text-[13px] font-semibold text-canvas transition-colors hover:bg-accent-strong"
                      >
                        AI 맞춤 초안 생성
                      </button>
                    </article>
                  ))}
                </div>
              </section>
            ) : null}

            {!zeroState && rankings.length > 0 ? (
              <Panel eyebrow="Rankings" title={`${category?.name} 이번 주 순위 Top ${rankings.length}`}>
                <RankingsTable rankings={rankings} ourId={entity.id} demo={demo} />
              </Panel>
            ) : null}

            <section className="grid gap-3 md:grid-cols-3">
              {READING_NOTES.map((note, index) => (
                <div key={note.title} className="rounded-sm border border-line bg-surface p-4">
                  <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-accent">약속 0{index + 1}</p>
                  <h3 className="mt-1.5 font-display text-[15px] font-bold text-fg">{note.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-fg-soft">{note.body}</p>
                </div>
              ))}
            </section>
            <Disclaimer />
          </div>
        ) : null}

        {tab === 'cross' ? (
          <div id="panel-cross" role="tabpanel" aria-labelledby="tab-cross" className="space-y-6">
            <section className="space-y-3">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-fg-muted">Cross-check · AI 6인 진술 인스펙터</p>
                <h2 className="mt-1 font-display text-[22px] font-black text-fg sm:text-[26px]">AI 6곳이 실제로 우리를 어떻게 소개했나</h2>
                <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-fg-soft">
                  질문을 고르고, AI 칩을 눌러 서비스마다 <strong className="text-fg">몇 번째로 우리를 불렀는지</strong>, <strong className="text-fg">어떤 URL을 근거로 읽었는지</strong>,{' '}
                  <strong className="text-fg">답변을 실제로 어떻게 썼는지</strong>를 나란히 비교해 보세요.
                </p>
              </div>
              <AIAnswerInspector results={questionResults} entityName={zeroState ? '' : entity.name} highlightEntity={!zeroState} />
            </section>

            <section className="space-y-3">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-fg-muted">Questions</p>
                <h2 className="mt-1 font-display text-[22px] font-black text-fg sm:text-[26px]">
                  {zeroState ? 'AI가 이 업종에서 자주 받는 질문과 실제 답변' : '지금 우리가 불리고 있는 질문 미리보기'}
                </h2>
                <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-fg-soft">
                  {zeroState
                    ? '아직 우리가 불리지 않아도, 이 업종에서 AI가 어떤 질문을 받고 어떤 브랜드를 부르는지 먼저 알아 두면 준비할 페이지가 보입니다.'
                    : '이 업종에서 측정 중인 질문입니다. 우리가 불린 질문을 앞에 두었고, 질문별 AI 언급 칩으로 어디서 빠졌는지 바로 보입니다.'}
                </p>
              </div>
              <QuestionCards questions={questions} surfaces={surfaces} limit={12} hasMentions={!zeroState} />
            </section>

            {matrixRows && matrixRows.length > 0 ? (
              <section className="space-y-3">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-fg-muted">Mention matrix</p>
                  <h2 className="mt-1 font-display text-[22px] font-black text-fg">업종 AI별 언급 교차표</h2>
                  <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-fg-soft">
                    {category?.name} 상위 10곳(우리 행 고정)이 각 AI 서비스 답변에서 불린 횟수입니다. 칸이 진할수록 그 AI가 자주 불렀습니다. 출처: GenRank.com · {label}
                  </p>
                </div>
                <SurfaceMatrix surfaces={surfaces} rows={matrixRows} ourId={entity.id} rivalId={rival?.id} />
              </section>
            ) : null}
          </div>
        ) : null}

        {tab === 'duel' ? (
          <div id="panel-duel" role="tabpanel" aria-labelledby="tab-duel" className="space-y-4">
            <div className="border-b border-line-strong pb-2">
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-accent">1:1 대조 · Head-to-Head</p>
              <h2 className="mt-1 font-display text-[22px] font-black text-fg sm:text-[26px]">질문별로 누가 이겼는지 1:1로 대조한다</h2>
            </div>
            <QuestionHeadToHead
              ourName={entity.name}
              ourQuestions={questions}
              surfaces={surfaces}
              rival={rival}
              rivalQuestions={report.rivalQuestions}
              contenders={report.contenders}
              demo={demo}
              onDraft={(slug) => openAx({ kind: 'question', slug })}
              onAudit={(text) => openAudit(text)}
            />
          </div>
        ) : null}

        {tab === 'desk' ? (
          <div id="panel-desk" role="tabpanel" aria-labelledby="tab-desk" className="space-y-5">
            <div className="border-b border-line-strong pb-2">
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-accent">교정지 · Correction Desk</p>
              <h2 className="mt-1 font-display text-[22px] font-black text-fg sm:text-[26px]">이번 주 마감표를 체크하고, 초안을 뽑는다</h2>
              <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-fg-soft">
                체크리스트는 브라우저에만 저장되고, 다음에 이 브랜드를 다시 열면 마지막 스냅샷과 현재 순위·언급률을 비교해 보여 줍니다. 처방 카드를 누르면 네이버 블로그·FAQ·JSON-LD·체크리스트 초안이 바로 나옵니다.
              </p>
            </div>

            <WeekNotebook
              brandId={entity.id}
              brandSlug={entity.slug}
              brandName={entity.name}
              snapshot={notebookSnapshot}
              checklist={notebookChecklist}
              weekStart={weekStart}
              trend={trend.map((p) => ({ week_start: p.week_start, rank: p.rank, total: p.total }))}
            />

            <AXWorkbench ctx={ctx} initialRequest={axRequest} />
          </div>
        ) : null}

        {auditVisited ? (
          <div id="panel-audit" role="tabpanel" aria-labelledby="tab-audit" className={tab === 'audit' ? '' : 'hidden'}>
            <PageAuditPanel
              brandName={entity.name}
              categoryName={category?.name ?? ''}
              website={entity.website}
              questions={auditQuestions}
              citationUrls={auditCitationChips}
              focusQuestion={auditFocus}
            />
          </div>
        ) : null}

        {tab === 'sources' ? (
          <div id="panel-sources" role="tabpanel" aria-labelledby="tab-sources" className="space-y-6">
            {!zeroState ? (
              <section className="space-y-3">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-fg-muted">Our citations</p>
                  <h2 className="mt-1 font-display text-[22px] font-black text-fg">우리를 언급한 답변이 인용한 출처</h2>
                  <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-fg-soft">
                    최근 4주 동안 우리를 부른 AI 답변이 실제로 근거로 삼은 도메인입니다. 유형(포털·리뷰·중개·공공·언론…) 분류는 GenRank.com 기준입니다.
                  </p>
                </div>
                {sortedOurTypes.length > 0 ? (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="mr-1 font-mono text-[11px] uppercase tracking-wider text-fg-muted">우리 답변의 출처 유형 분포</span>
                    {sortedOurTypes.map(([type, count]) => (
                      <span key={type} className="inline-flex items-center gap-1.5 rounded-sm border border-line bg-surface px-2.5 py-1 text-xs">
                        <span className="h-2 w-2" style={{ backgroundColor: typeHex(type) }} />
                        <span className="text-fg-soft">{typeLabel(type)}</span>
                        <strong className="tnum text-fg">{count}</strong>
                      </span>
                    ))}
                  </div>
                ) : null}
                <SourceList sources={ourSources} limit={10} emptyText="우리를 언급한 답변에서 인용된 출처가 아직 없습니다." />
                <p className="font-mono text-[11px] leading-relaxed text-fg-muted">
                  근거: GenRank.com <code className="rounded-sm bg-fill-2 px-1">/entities/{'{id}'}/graph</code> · 최근 4주
                  {report.windowFrom ? ` (${dotDate(report.windowFrom)} ~ ${dotDate(report.windowTo)})` : ''} · 브랜드별 인용은 도메인 단위로만 제공됩니다.
                </p>
                {coMentions.length > 0 ? (
                  <div className="rounded-sm border border-line bg-surface p-4">
                    <h3 className="font-display text-[15px] font-bold text-fg">같이 불린 브랜드</h3>
                    <p className="mb-2.5 mt-0.5 text-xs text-fg-soft">같은 답변에서 함께 이름이 나온 브랜드입니다. (내 노트를 여는 브랜드 후보이기도 합니다)</p>
                    <ul className="flex flex-wrap gap-2">
                      {coMentions.map((mention) => (
                        <li key={mention.id}>
                          <Link
                            href={`/note/${mention.id}${demo ? '?demo=1' : ''}`}
                            className="inline-flex items-center gap-2 rounded-sm border border-line bg-canvas px-3 py-1.5 text-[13px] text-fg transition-colors hover:border-line-strong"
                          >
                            <span className="font-medium">{mention.name}</span>
                            <span className="tnum text-[11px] text-fg-muted">
                              {mention.answers}개 답변 · AI {mention.surfaces}곳
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </section>
            ) : null}

            <section className="space-y-3">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-fg-muted">Category citation map</p>
                <h2 className="mt-1 font-display text-[22px] font-black text-fg">이 업종에서 실제로 인용된 페이지, 그리고 AI마다 다른 취재 경로</h2>
                <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-fg-soft">
                  {category?.name} 답변이 이번 주 가장 많이 참고한 사이트와 페이지입니다. 아래로 내려가면 AI 서비스마다 주로 읽는 출처 유형과 도메인이 어떻게 다른지 보입니다.
                </p>
              </div>
              {citations ? (
                <>
                  <CitationTypes types={citations.types} answers={citations.answers} />
                  <div className="space-y-2.5">
                    <h3 className="font-display text-base font-bold text-fg">이번 주 많이 인용된 사이트와 페이지</h3>
                    <CitationDomains domains={citations.domains} limit={10} />
                  </div>
                  <div className="space-y-2.5">
                    <h3 className="font-display text-base font-bold text-fg">AI 서비스별 취재 경로</h3>
                    <p className="text-xs leading-relaxed text-fg-soft">서피스별 이번 주 답변 수와 출처 인용 수, 그리고 그 서피스가 많이 인용한 출처 유형·도메인입니다.</p>
                    <SurfacePaths surfaces={surfaces} citations={citations} />
                  </div>
                  <p className="font-mono text-[11px] leading-relaxed text-fg-muted">
                    근거: GenRank.com <code className="rounded-sm bg-fill-2 px-1">/categories/{category?.key}/citations</code> · {label} ({dotDate(citations.week_start ?? weekStart)}). 페이지 URL·제목은 업종 단위
                    인용이며, 브랜드별 URL은 GenRank API가 제공하지 않아 브랜드 섹션에서는 도메인 단위로 보여 드립니다.
                  </p>
                </>
              ) : (
                <p className="rounded-sm border border-dashed border-line px-3 py-4 text-sm text-fg-soft">이번 주 {category?.name} 업종의 인용 출처 데이터를 불러오지 못했습니다. 잠시 뒤 다시 열어 주세요.</p>
              )}
            </section>
            <Disclaimer />
          </div>
        ) : null}
      </div>
    </div>
  );
}
