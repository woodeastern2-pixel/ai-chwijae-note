import { typeLabel } from '../genrank/labels';
import type { TrendPoint } from '../genrank/types';

/**
 * AI 취재노트 v7 — GenRank.com API 응답 밖의 「파생 지표」 3종 순수 함수.
 *
 * API가 그대로 주지 않는 계산이지만, 재료는 100% GenRank.com 응답(응답 원문·언급 순위·인용 출처·4주 추이)이다.
 * 지어낸 숫자·추정치는 없으며, 계산식은 화면에 그대로 공개한다.
 *
 *   1. computeConsistency   — AI 일관성 지수(0~100): 6개 AI 판정의 분산/엔트로피 기반 합의도
 *   2. computeSourceBattle — 출처 쟁탈전: 1위(경쟁사)만 인용받고 우리 답변에는 없는 도메인 TOP 3
 *   3. computeWeeklyChange — 주간 변화폭: 4주 추이의 직전 주 대비 순위 변화 + 4주 평균 순위 대비
 *                            (GenRank API는 포함률을 4주 합산으로만 제공 → 주간 포함률 변화는 계산하지 않는다)
 */

/* ------------------------------------------------------------------ */
/* 1. AI 일관성 지수                                                    */
/* ------------------------------------------------------------------ */

export interface ConsistencyLine {
  aiName: string;
  status: string;
  mentionsUs: boolean;
  usRank: number | null;
}

export interface ConsistencyCategory {
  label: string;
  count: number;
  share: number;
}

export interface ConsistencyIndex {
  /** 0~100 — 높을수록 6곳이 같은 판정을 냈다 */
  score: number;
  sampleSize: number;
  categories: ConsistencyCategory[];
  /** 가장 많은 AI가 낸 판정 (예: "1위 4곳") */
  majority: string;
  distinct: number;
  /** 계산식 한 줄 (화면에 그대로 표시) */
  formula: string;
  /** 무엇의 분포인지 한 줄 */
  basis: string;
}

/** 응답 한 줄을 판정 카테고리로 바꾼다 — 1위 / N위 / 언급 / 누락 / 응답 없음 / 기록 없음. */
export function verdictCategory(line: ConsistencyLine): string {
  if (line.status === 'none') return '기록 없음';
  if (line.status !== 'ok' && line.status !== 'stats') return '응답 없음';
  if (line.mentionsUs) {
    if (line.usRank === 1) return '1위';
    if (line.usRank !== null && line.usRank > 1) return `${line.usRank}위`;
    return '언급';
  }
  return '누락';
}

/**
 * AI 일관성 지수 = 100 × (1 − H / ln N), H = −Σ p ln p.
 * N은 판정에 참여한 AI 수(줄 수), p는 각 판정 카테고리의 비율.
 * 모두 같은 판정이면 H=0 → 100, 모두 다르면 H→ln N → 0에 가깝다.
 */
export function computeConsistency(lines: ConsistencyLine[]): ConsistencyIndex {
  const n = lines.length;
  const counts = new Map<string, number>();
  for (const line of lines) {
    const label = verdictCategory(line);
    counts.set(label, (counts.get(label) ?? 0) + 1);
  }
  const categories: ConsistencyCategory[] = [...counts.entries()]
    .map(([label, count]) => ({ label, count, share: n > 0 ? count / n : 0 }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'ko'));

  let score = 100;
  if (n > 1) {
    let h = 0;
    for (const c of categories) {
      if (c.share > 0) h -= c.share * Math.log(c.share);
    }
    score = Math.round(100 * Math.max(0, Math.min(1, 1 - h / Math.log(n))));
  }
  const top = categories[0];
  return {
    score,
    sampleSize: n,
    categories,
    majority: top ? (top.count === n ? `${n}곳 모두 '${top.label}'` : `${n}곳 중 ${top.count}곳이 '${top.label}'`) : '판정 없음',
    distinct: categories.length,
    formula: `일관성 = 100 × (1 − H / ln ${n || 0}) · H = −Σ p ln p`,
    basis: '이번 주 응답 원문 6곳의 판정 분포(1위·순위·언급·누락)',
  };
}

/* ------------------------------------------------------------------ */
/* 2. 출처 쟁탈전                                                       */
/* ------------------------------------------------------------------ */

export interface BlindSpotInput {
  domain: string;
  type: string;
  answers: number;
}

export interface SourceBattleDomain {
  domain: string;
  type: string;
  typeLabel: string;
  answers: number;
}

export interface SourceBattle {
  /** 1위(경쟁사)만 인용받고 우리 답변에는 없는 도메인 수 */
  count: number;
  /** 인용 횟수 상위 3곳 */
  top: SourceBattleDomain[];
  rivalName: string | null;
  rivalEntityUrl: string | null;
  categoryUrl: string | null;
  /** 한 줄 요약 (예: "1위 서울대학교치과병원만 인용받은 곳 5곳") */
  headline: string;
}

export function computeSourceBattle(
  blindSpots: BlindSpotInput[],
  rival: { name: string | null; entityUrl: string | null; tag?: string | null },
  categoryUrl: string | null = null,
): SourceBattle {
  const sorted = [...(blindSpots ?? [])]
    .filter((b) => b.domain && b.answers > 0)
    .sort((a, b) => b.answers - a.answers || a.domain.localeCompare(b.domain))
    .slice(0, 3)
    .map<SourceBattleDomain>((b) => ({
      domain: b.domain,
      type: b.type,
      typeLabel: typeLabel(b.type),
      answers: b.answers,
    }));
  const count = (blindSpots ?? []).filter((b) => b.domain && b.answers > 0).length;
  const tag = rival.tag ?? (rival.name ? '1위' : '경쟁사');
  const headline =
    count > 0
      ? `${rival.name ? `${tag} ${rival.name}` : '경쟁사'}만 인용받은 곳 ${count}곳`
      : '경쟁사만 인용받은 곳 없음';
  return {
    count,
    top: sorted,
    rivalName: rival.name,
    rivalEntityUrl: rival.entityUrl,
    categoryUrl,
    headline,
  };
}

/* ------------------------------------------------------------------ */
/* 3. 주간 변화폭                                                       */
/* ------------------------------------------------------------------ */

export interface WeeklyPoint {
  weekStart: string;
  rank: number;
  total: number;
}

export interface WeeklyChange {
  points: WeeklyPoint[];
  latest: WeeklyPoint | null;
  previous: WeeklyPoint | null;
  /** 지난주 대비 순위 변화 — 양수 = 상승 (예: 3위 → 2위 = +1) */
  rankDelta: number | null;
  /** 4주 평균 순위 (소수 둘째 자리) */
  avgRank: number | null;
  /** 4주 평균 순위보다 얼마나 위인지 — 양수 = 평균보다 상위 */
  vsAvg: number | null;
  bestRank: number | null;
  worstRank: number | null;
  /** 스파크라인용 0~1 값 (1 = 1위) — 점이 위로 갈수록 상위 */
  spark: number[];
  inclusionRate4w: number | null;
  windowFrom: string | null;
  windowTo: string | null;
  /** GenRank API는 포함률을 4주 합산으로만 제공한다 — 주간 포함률 변화는 계산하지 않는다. */
  inclusionWeeklyComparable: false;
  /** 화면·리포트에 그대로 쓰는 한 줄 */
  headline: string;
  /** 측정 가능한 항목만 적은 근거 한 줄 */
  note: string;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function computeWeeklyChange(
  trend: TrendPoint[],
  scoreSummary: { inclusion_rate_4w: number | null; trials_4w: number; mentions_4w: number },
  windowFrom: string | null = null,
  windowTo: string | null = null,
): WeeklyChange {
  const points: WeeklyPoint[] = [...(trend ?? [])]
    .filter((p) => p && typeof p.rank === 'number' && typeof p.week_start === 'string')
    .sort((a, b) => a.week_start.localeCompare(b.week_start))
    .slice(-4)
    .map((p) => ({ weekStart: p.week_start, rank: p.rank, total: p.total }));
  const latest = points.length > 0 ? points[points.length - 1] : null;
  const previous = points.length > 1 ? points[points.length - 2] : null;
  const rankDelta = latest && previous ? previous.rank - latest.rank : null;
  const avgRank = points.length > 0 ? round2(points.reduce((sum, p) => sum + p.rank, 0) / points.length) : null;
  const vsAvg = latest && avgRank !== null ? round2(avgRank - latest.rank) : null;
  const bestRank = points.length > 0 ? Math.min(...points.map((p) => p.rank)) : null;
  const worstRank = points.length > 0 ? Math.max(...points.map((p) => p.rank)) : null;
  const spark = points.map((p) => (p.total > 1 ? Math.max(0, Math.min(1, (p.total - p.rank) / (p.total - 1))) : 0.5));

  const inclusionRate4w =
    scoreSummary.inclusion_rate_4w !== null && scoreSummary.inclusion_rate_4w !== undefined
      ? scoreSummary.inclusion_rate_4w
      : scoreSummary.trials_4w > 0
        ? scoreSummary.mentions_4w / scoreSummary.trials_4w
        : null;

  let headline: string;
  if (!latest) {
    headline = '4주 순위 기록 없음';
  } else if (rankDelta === null) {
    headline = `이번 주 ${latest.rank}위 · 4주 평균 ${avgRank}위`;
  } else if (rankDelta === 0) {
    headline = `지난주와 같은 ${latest.rank}위 · 4주 평균 ${avgRank}위`;
  } else {
    headline = `지난주 ${previous?.rank}위 → 이번 주 ${latest.rank}위 ${rankDelta > 0 ? `▲${rankDelta}` : `▼${Math.abs(rankDelta)}`} · 4주 평균 ${avgRank}위`;
  }

  const note =
    '측정 가능 항목(4주 순위 추이)만 계산했습니다. GenRank API는 포함률을 4주 합산으로만 제공해 주간 포함률 변화는 표시하지 않습니다.';

  return {
    points,
    latest,
    previous,
    rankDelta,
    avgRank,
    vsAvg,
    bestRank,
    worstRank,
    spark,
    inclusionRate4w,
    windowFrom,
    windowTo,
    inclusionWeeklyComparable: false,
    headline,
    note,
  };
}
