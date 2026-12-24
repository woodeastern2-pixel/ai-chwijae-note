import type { RedPenDerived } from '@/lib/report/redpen';
import { Sparkline } from '@/components/charts/Sparkline';
import { dotDate, formatNumber } from '@/lib/report/format';

/**
 * v7 파생 지표 3종 — GenRank.com API 응답 밖의 새 계산.
 *  - DerivedChips: 교정지 요약 줄에 붙는 딱 1줄 핵심 지표 (펼치지 않아도 보인다)
 *  - DerivedCards: 「근거 더 보기」를 펼치면 나오는 시각 카드(바·스파크라인)
 */
export function DerivedChips({ derived }: { derived: RedPenDerived }) {
  const { consistency, sourceBattle, weekly } = derived;
  const weeklyText = weekly.rankDelta === null
    ? weekly.latest
      ? `${weekly.latest.rank}위`
      : '기록 없음'
    : weekly.rankDelta === 0
      ? `변동 없음(${weekly.latest?.rank}위)`
      : `${weekly.rankDelta > 0 ? '▲' : '▼'}${Math.abs(weekly.rankDelta)}`;
  return (
    <span data-derived-chips className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[11px] leading-none text-fg-muted">
      <span className="inline-flex items-center gap-1">
        <span>일관성</span>
        <strong className="tnum text-fg">{consistency.score}</strong>
      </span>
      <span aria-hidden="true" className="text-line">
        ·
      </span>
      <span className="inline-flex items-center gap-1">
        <span>출처 쟁탈</span>
        <strong className="tnum text-fg">{sourceBattle.count}곳</strong>
      </span>
      <span aria-hidden="true" className="text-line">
        ·
      </span>
      <span className="inline-flex items-center gap-1">
        <span>주간</span>
        <strong className="tnum text-fg">{weeklyText}</strong>
      </span>
    </span>
  );
}

export function DerivedCards({
  derived,
  brandName,
  rivalName,
}: {
  derived: RedPenDerived;
  brandName: string;
  rivalName: string | null;
}) {
  const { consistency, sourceBattle, weekly } = derived;
  const maxAnswers = sourceBattle.top.reduce((m, b) => Math.max(m, b.answers), 0) || 1;

  return (
    <div data-derived-cards className="grid gap-2.5 sm:grid-cols-3">
      {/* 1. AI 일관성 지수 */}
      <section data-derived-card="consistency" className="border border-line bg-canvas p-3">
        <div className="flex items-baseline justify-between gap-2">
          <h4 className="font-display text-[13px] font-bold text-fg">AI 일관성 지수</h4>
          <span className="tnum font-mono text-[11px] text-fg-muted">0~100</span>
        </div>
        <p className="mt-1.5 flex items-baseline gap-1">
          <strong className="tnum font-display text-[28px] font-black leading-none text-fg">{consistency.score}</strong>
          <span className="font-mono text-[11px] text-fg-muted">/ 100</span>
        </p>
        <p className="mt-1.5 break-keep text-[11.5px] leading-snug text-fg-soft">{consistency.majority}</p>
        <ul className="mt-2 space-y-1">
          {consistency.categories.map((c) => (
            <li key={c.label} className="flex items-center gap-2">
              <span className="w-[4.5rem] shrink-0 truncate text-[11px] text-fg-soft">{c.label}</span>
              <span className="h-1.5 min-w-0 flex-1 overflow-hidden bg-fill-2">
                <span className="block h-full bg-accent" style={{ width: `${Math.round(c.share * 100)}%` }} />
              </span>
              <span className="tnum w-6 shrink-0 text-right font-mono text-[11px] text-fg-muted">{c.count}</span>
            </li>
          ))}
        </ul>
        <p className="mt-2 break-keep font-mono text-[10.5px] leading-relaxed text-fg-muted">{consistency.formula}</p>
      </section>

      {/* 2. 출처 쟁탈전 */}
      <section data-derived-card="source" className="border border-line bg-canvas p-3">
        <div className="flex items-baseline justify-between gap-2">
          <h4 className="font-display text-[13px] font-bold text-fg">출처 쟁탈전</h4>
          <span className="tnum font-mono text-[11px] text-fg-muted">{sourceBattle.count}곳</span>
        </div>
        <p className="mt-1.5 break-keep text-[11.5px] leading-snug text-fg-soft">
          {sourceBattle.count > 0
            ? `${rivalName ? `1위 ${rivalName} ` : '경쟁사 '}답변에만 인용되고, 우리 답변에는 한 번도 없는 도메인입니다.`
            : '경쟁사만 인용받는 도메인이 이번 주에는 없습니다.'}
        </p>
        {sourceBattle.top.length > 0 ? (
          <ul className="mt-2 space-y-1.5">
            {sourceBattle.top.map((b) => (
              <li key={b.domain}>
                <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                  <span className="min-w-0 break-all font-medium text-[11.5px] text-fg">{b.domain}</span>
                  <span className="tnum shrink-0 font-mono text-[10.5px] text-fg-muted">
                    {b.answers}회 · {b.typeLabel}
                  </span>
                </div>
                <span className="mt-0.5 block h-1.5 w-full overflow-hidden bg-fill-2">
                  <span className="block h-full bg-data" style={{ width: `${Math.round((b.answers / maxAnswers) * 100)}%` }} />
                </span>
              </li>
            ))}
          </ul>
        ) : null}
        <p className="mt-2 flex flex-wrap gap-x-2 gap-y-1 font-mono text-[10.5px] text-fg-muted">
          {sourceBattle.rivalEntityUrl ? (
            <a
              href={sourceBattle.rivalEntityUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-accent underline decoration-accent/40 underline-offset-4 hover:decoration-accent"
            >
              {sourceBattle.rivalName ?? '경쟁사'} GenRank 원문 ↗
            </a>
          ) : null}
          {sourceBattle.categoryUrl ? (
            <a
              href={sourceBattle.categoryUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="underline decoration-line underline-offset-4 hover:text-fg"
            >
              업종 인용 원문 ↗
            </a>
          ) : null}
        </p>
      </section>

      {/* 3. 주간 변화폭 */}
      <section data-derived-card="weekly" className="border border-line bg-canvas p-3">
        <div className="flex items-baseline justify-between gap-2">
          <h4 className="font-display text-[13px] font-bold text-fg">주간 변화폭</h4>
          <span className="tnum font-mono text-[11px] text-fg-muted">4주 추이</span>
        </div>
        <p className="mt-1.5 break-keep text-[11.5px] font-semibold leading-snug text-fg">{weekly.headline}</p>
        {weekly.spark.length > 1 ? (
          <div className="mt-2 flex items-end justify-between gap-2">
            <Sparkline values={weekly.spark} width={120} height={34} stroke="var(--accent)" />
            <span className="tnum text-right font-mono text-[10.5px] leading-tight text-fg-muted">
              <span className="block whitespace-nowrap">
                {weekly.bestRank !== null ? `최고 ${weekly.bestRank}위` : ''}
                {weekly.worstRank !== null ? ` · 최저 ${weekly.worstRank}위` : ''}
              </span>
              <span className="block whitespace-nowrap">
                {weekly.points.length > 0
                  ? `${dotDate(weekly.points[0].weekStart)} ~ ${dotDate(weekly.points[weekly.points.length - 1].weekStart)}`
                  : ''}
              </span>
            </span>
          </div>
        ) : (
          <p className="mt-2 text-[11px] text-fg-muted">4주 순위 추이가 없어 표시할 항목이 없습니다.</p>
        )}
        <p className="tnum mt-2 break-keep font-mono text-[10.5px] leading-relaxed text-fg-muted">
          {weekly.inclusionRate4w !== null
            ? `4주 포함률 ${(weekly.inclusionRate4w * 100).toFixed(1)}%${weekly.windowFrom && weekly.windowTo ? ` (${dotDate(weekly.windowFrom)} ~ ${dotDate(weekly.windowTo)})` : ''} · `
            : ''}
          {weekly.note}
        </p>
      </section>
    </div>
  );
}

/** 화면·테스트 공용: 파생 지표 한 줄 요약 문자열 */
export function derivedSummaryText(derived: RedPenDerived): string {
  const { consistency, sourceBattle, weekly } = derived;
  return `일관성 ${consistency.score} · 출처 쟁탈 ${sourceBattle.count}곳 · ${weekly.headline}`;
}

export { formatNumber };
