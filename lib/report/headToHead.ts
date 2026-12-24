import type { EntityQuestionStat } from '../genrank/types';
import { shortSurfaceLabel } from '../genrank/labels';
import { josaSuffix, pct, truncate } from './format';

/**
 * 질문별 1:1 승패 비교 — "우리 브랜드 vs 1위(또는 선택한 경쟁사)".
 *
 * 두 브랜드의 질문별 4주 언급률(inclusion_rate_4w)과 AI 서피스별 언급 횟수를 같은 질문 목록 위에서
 * 나란히 놓고, 질문마다 승/무/1위만 언급/1위 우세로 분류한 뒤 "가장 먼저 뒤집을 수 있는 질문 Top 3"를
 * 고른다. 순수 함수라 서버(초기 렌더)와 브라우저(경쟁사 전환)에서 같은 로직으로 계산한다.
 */

export interface H2HQuestionInput {
  slug: string;
  text: string;
  intent?: string | null;
  status?: string;
  rankScore?: number | null;
  inclusionRate?: number | null;
  meanRank?: number | null;
  models: { model_id: string; mentions: number; trials: number; mean_rank?: number | null }[];
}

export interface RivalQuestionStat {
  slug: string;
  text?: string;
  inclusionRate: number;
  meanRank: number | null;
  models: { model_id: string; mentions: number; trials: number }[];
}

export interface H2HSurfaceInput {
  model_id: string;
  name: string;
}

export type H2HVerdict = 'win' | 'tie' | 'rival-only' | 'rival-ahead';

export interface H2HModelCell {
  model_id: string;
  name: string;
  ourMentions: number;
  ourTrials: number;
  rivalMentions: number;
  rivalTrials: number;
  /** 우리가 앞서면 1, 1위가 앞서면 -1, 같으면 0 (둘 다 0회 포함) */
  edge: 1 | 0 | -1;
}

export interface H2HQuestion {
  slug: string;
  text: string;
  intent: string;
  status: string;
  rankScore: number | null;
  ourInclusion: number;
  rivalInclusion: number;
  ourMeanRank: number | null;
  rivalMeanRank: number | null;
  /** ourInclusion - rivalInclusion (음수면 1위가 앞섬) */
  gap: number;
  verdict: H2HVerdict;
  verdictLabel: string;
  isTieZero: boolean;
  models: H2HModelCell[];
  ourWinModels: string[];
  rivalWinModels: string[];
  /** 1위가 언급하는데 우리는 0회인 AI 서피스 이름 */
  rivalOnlyModels: string[];
  reversalScore: number;
  reversalReasons: string[];
}

export interface H2HModelTally {
  model_id: string;
  name: string;
  ourWins: number;
  rivalWins: number;
  ties: number;
}

export interface H2HSummary {
  /** 비교 대상 질문 데이터를 불러왔는지 */
  available: boolean;
  rivalName: string | null;
  rivalRank: number | null;
  totalQuestions: number;
  counts: { win: number; tie: number; tieZero: number; rivalOnly: number; rivalAhead: number };
  questions: H2HQuestion[];
  reversalTop: H2HQuestion[];
  modelTally: H2HModelTally[];
  headline: string;
}

const EPS = 0.005;

export function verdictLabel(verdict: H2HVerdict, isTieZero = false): string {
  switch (verdict) {
    case 'win':
      return '우리가 이긴 질문';
    case 'rival-only':
      return '1위만 언급한 질문';
    case 'rival-ahead':
      return '1위 우세 (둘 다 언급)';
    case 'tie':
    default:
      return isTieZero ? '둘 다 언급 없음' : '비긴 질문';
  }
}

/** GenRank `overview.questions`(브랜드별 질문 통계)를 비교용 형태로 정규화한다. */
export function rivalQuestionStatsFromOverview(questions: EntityQuestionStat[] | null | undefined): RivalQuestionStat[] {
  return (questions ?? []).map((q) => ({
    slug: q.slug,
    text: q.text,
    inclusionRate: q.inclusion_rate_4w ?? 0,
    meanRank: q.mean_rank ?? null,
    models: (q.models ?? []).map((m) => ({ model_id: m.model_id, mentions: m.mentions, trials: m.trials })),
  }));
}

export function buildHeadToHead(opts: {
  ourQuestions: H2HQuestionInput[];
  rivalQuestions: RivalQuestionStat[] | null;
  surfaces: H2HSurfaceInput[];
  rival: { name: string; rank: number } | null;
}): H2HSummary {
  const { ourQuestions, rivalQuestions, surfaces, rival } = opts;
  const rivalMap = new Map((rivalQuestions ?? []).map((q) => [q.slug, q]));
  const available = Boolean(rival && rivalQuestions);
  const surfaceList = surfaces.length > 0 ? surfaces : [];

  const modelTally: H2HModelTally[] = surfaceList.map((s) => ({
    model_id: s.model_id,
    name: shortSurfaceLabel(s.model_id, s.name),
    ourWins: 0,
    rivalWins: 0,
    ties: 0,
  }));
  const tallyBy = new Map(modelTally.map((t) => [t.model_id, t]));

  const questions: H2HQuestion[] = ourQuestions.map((q) => {
    const rivalStat = rivalMap.get(q.slug) ?? null;
    const ourInclusion = clampRate(q.inclusionRate ?? 0);
    const rivalInclusion = clampRate(rivalStat?.inclusionRate ?? 0);

    let verdict: H2HVerdict;
    if (ourInclusion > rivalInclusion + EPS) verdict = 'win';
    else if (ourInclusion <= EPS && rivalInclusion > EPS) verdict = 'rival-only';
    else if (Math.abs(ourInclusion - rivalInclusion) <= EPS) verdict = 'tie';
    else verdict = 'rival-ahead';

    const ourModelBy = new Map(q.models.map((m) => [m.model_id, m]));
    const rivalModelBy = new Map((rivalStat?.models ?? []).map((m) => [m.model_id, m]));

    const modelIds = surfaceList.length > 0 ? surfaceList.map((s) => s.model_id) : [...new Set([...ourModelBy.keys(), ...rivalModelBy.keys()])];
    const nameBy = new Map(surfaceList.map((s) => [s.model_id, shortSurfaceLabel(s.model_id, s.name)]));
    const models: H2HModelCell[] = modelIds.map((id) => {
      const o = ourModelBy.get(id);
      const r = rivalModelBy.get(id);
      const ourMentions = o?.mentions ?? 0;
      const ourTrials = o?.trials ?? 0;
      const rivalMentions = r?.mentions ?? 0;
      const rivalTrials = r?.trials ?? 0;
      const edge: 1 | 0 | -1 = ourMentions > rivalMentions ? 1 : rivalMentions > ourMentions ? -1 : 0;
      const tally = tallyBy.get(id);
      if (tally && (ourTrials > 0 || rivalTrials > 0)) {
        if (edge > 0) tally.ourWins += 1;
        else if (edge < 0) tally.rivalWins += 1;
        else tally.ties += 1;
      }
      return {
        model_id: id,
        name: nameBy.get(id) ?? shortSurfaceLabel(id),
        ourMentions,
        ourTrials,
        rivalMentions,
        rivalTrials,
        edge,
      };
    });

    const ourWinModels = models.filter((m) => m.edge === 1 && m.ourTrials > 0).map((m) => m.name);
    const rivalWinModels = models.filter((m) => m.edge === -1 && m.rivalTrials > 0).map((m) => m.name);
    const rivalOnlyModels = models
      .filter((m) => m.rivalMentions > 0 && m.ourMentions === 0 && m.rivalTrials > 0)
      .map((m) => m.name);

    const gap = Number((ourInclusion - rivalInclusion).toFixed(4));
    const isTieZero = verdict === 'tie' && ourInclusion <= EPS && rivalInclusion <= EPS;
    const rankScore = q.rankScore ?? null;

    let reversalScore = 0;
    const reversalReasons: string[] = [];
    if (verdict === 'rival-only' || verdict === 'rival-ahead') {
      const lead = Math.max(0, rivalInclusion - ourInclusion);
      const demand = rankScore !== null ? Math.min(100, Math.max(0, rankScore)) : 0;
      const winShare = models.length > 0 ? ourWinModels.length / models.length : 0;
      reversalScore = Number(
        ((ourInclusion > 0 ? 30 : 0) + (1 - lead) * 40 + demand * 0.2 + winShare * 10).toFixed(1),
      );
      reversalReasons.push(`1위 ${pct(rivalInclusion * 100, 100)}% vs 우리 ${pct(ourInclusion * 100, 100)}% · 격차 ${Math.round(lead * 100)}%p`);
      if (ourInclusion > 0 && ourWinModels.length > 0) {
        reversalReasons.push(`이미 ${ourWinModels.slice(0, 2).join('·')}에서 우리가 앞섬 — 한 곳만 더 넘기면 우세`);
      } else if (ourInclusion > 0) {
        reversalReasons.push(`우리를 언급하는 AI가 이미 있음 — ${rivalOnlyModels.length > 0 ? `${rivalOnlyModels.slice(0, 2).join('·')}만 더 언급하면 됨` : '근소 열세'}`);
      } else if (rivalOnlyModels.length > 0) {
        const names = rivalOnlyModels.slice(0, 3).join('·');
        reversalReasons.push(`${names}${josaSuffix(names, '이/가')} 1위만 언급 — 우리는 이 질문에서 0회`);
      } else {
        reversalReasons.push('1위만 언급되는 질문 — 새 페이지·FAQ로 정면 공략 필요');
      }
      if (rankScore !== null) reversalReasons.push(`질문 수요 랭킹 ${Math.round(rankScore)}점`);
    }

    return {
      slug: q.slug,
      text: q.text,
      intent: q.intent ?? '',
      status: q.status ?? 'active',
      rankScore,
      ourInclusion,
      rivalInclusion,
      ourMeanRank: q.meanRank ?? null,
      rivalMeanRank: rivalStat?.meanRank ?? null,
      gap,
      verdict,
      verdictLabel: verdictLabel(verdict, isTieZero),
      isTieZero,
      models,
      ourWinModels,
      rivalWinModels,
      rivalOnlyModels,
      reversalScore,
      reversalReasons,
    };
  });

  const counts = {
    win: questions.filter((q) => q.verdict === 'win').length,
    tie: questions.filter((q) => q.verdict === 'tie').length,
    tieZero: questions.filter((q) => q.isTieZero).length,
    rivalOnly: questions.filter((q) => q.verdict === 'rival-only').length,
    rivalAhead: questions.filter((q) => q.verdict === 'rival-ahead').length,
  };

  const reversalTop = questions
    .filter((q) => q.verdict === 'rival-only' || q.verdict === 'rival-ahead')
    .sort((a, b) => b.reversalScore - a.reversalScore || a.gap - b.gap || b.reversalScore - a.reversalScore)
    .slice(0, 3);

  const rivalName = rival?.name ?? null;
  const headline = !available
    ? rivalName
      ? `${rivalName}의 질문별 데이터를 불러오지 못해 1:1 비교를 계산하지 못했습니다.`
      : '비교할 경쟁사가 없습니다.'
    : `${truncate(rivalName ?? '경쟁사', 22)} 대비 — 우리 우세 ${counts.win} · 비김 ${counts.tie} · 1위만 언급 ${counts.rivalOnly} · 1위 우세 ${counts.rivalAhead}`;

  return {
    available,
    rivalName,
    rivalRank: rival?.rank ?? null,
    totalQuestions: questions.length,
    counts,
    questions,
    reversalTop: available ? reversalTop : [],
    modelTally,
    headline,
  };
}

function clampRate(v: number): number {
  if (!Number.isFinite(v)) return 0;
  return Math.max(0, Math.min(1, v));
}
