import {
  getCategories,
  getCategoryCitations,
  getCategoryQuestions,
  getCategoryMatrix,
  getCategoryRankings,
  getEntityGraph,
  getEntityOverview,
  getMethodology,
  getQuestionResults,
  getRuns,
} from '../genrank/api';
import { isGenRankError, summarizeCaches, type ApiResult, type CacheInfo, type Freshness } from '../genrank/client';
import type {
  CategoriesResponse,
  CategoryCitationsResponse,
  CategoryListItem,
  CategoryMatrixResponse,
  CategoryQuestion,
  CategoryQuestionsResponse,
  CategoryRankingsResponse,
  CoMention,
  EntityGraphResponse,
  EntityOverviewResponse,
  EntityQuestionStat,
  MethodologyResponse,
  QuestionResultsResponse,
  Run,
  ScoreSummary,
  SourceDomain,
  TrendPoint,
} from '../genrank/types';
import { buildActionCards, type ActionCard, type RuleInput, type RuleQuestionResult } from './rules';
import { rivalQuestionStatsFromOverview, type RivalQuestionStat } from './headToHead';
import { categoryUrl, entityUrl } from '../genrank/links';

export interface NoteCategory {
  key: string;
  name: string;
  rank: number;
  total: number;
  score: number;
  mentions4w: number;
  questions: number;
}

export interface NoteQuestionView {
  slug: string;
  text: string;
  intent: string;
  status: string;
  inclusionRate: number | null;
  meanRank: number | null;
  rankScore: number | null;
  gatePublished: boolean | null;
  signals: { naver_pc: number; naver_mobile: number; google: number } | null;
  models: { model_id: string; trials: number; mentions: number; mean_rank: number | null }[];
}

export interface NoteQuestionSurfaceView {
  model_id: string;
  name: string;
  weight: number;
  status: string;
  mentionsUs: boolean;
  usRank: number | null;
  responseText: string;
  entities: { id: string; name: string; rank: number }[];
  citations: { url: string; domain: string; title: string | null; type: string | null }[];
}

export interface NoteQuestionResultView {
  slug: string;
  text: string;
  weekStart: string;
  methodologyVersion: string;
  surfaces: NoteQuestionSurfaceView[];
}

export interface NoteSurface {
  model_id: string;
  name: string;
  weight: number;
}

export interface NoteRival {
  id: string;
  slug: string;
  name: string;
  rank: number;
  score: number;
  gap: number;
}

export interface NoteContender {
  id: string;
  slug: string;
  name: string;
  rank: number;
  score: number;
}

export interface NoteReport {
  entity: EntityOverviewResponse['entity'];
  weekStart: string;
  methodologyVersion: string;
  generatedAt: string | null;
  freshness: Freshness;
  warnings: string[];
  categories: NoteCategory[];
  category: NoteCategory | null;
  categoryRequested: string | null;
  categoryMissing: boolean;
  trend: TrendPoint[];
  scoreSummary: ScoreSummary;
  ourRank: number | null;
  ourScore: number | null;
  ourPreviousRank: number | null;
  rival: NoteRival | null;
  /** 비교 브랜드(1위 또는 다음 순위)의 질문별 4주 통계 — 1:1 승패 비교용. 불러오지 못하면 null. */
  rivalQuestions: RivalQuestionStat[] | null;
  /** 같은 업종 상위 경쟁사(자신 제외) — 1:1 비교 드롭다운 후보. */
  contenders: NoteContender[];
  rankings: CategoryRankingsResponse['rankings'];
  rankingsWeek: string | null;
  totalBrands: number | null;
  surfaces: NoteSurface[];
  ourCells: { model_id: string; trials: number; mentions: number }[];
  rivalCells: { model_id: string; trials: number; mentions: number }[] | null;
  matrixRows: CategoryMatrixResponse['rows'] | null;
  windowFrom: string | null;
  windowTo: string | null;
  ourSources: SourceDomain[];
  rivalSources: SourceDomain[];
  citations: CategoryCitationsResponse | null;
  coMentions: CoMention[];
  questions: NoteQuestionView[];
  /** 브랜드 overview가 가진 모든 질문별 언급 통계(업종 질문 목록 밖의 다른 업종 질문 포함) — 단독 보도 탐지용. */
  ourQuestionStats: NoteQuestionView[];
  questionResults: NoteQuestionResultView[];
  actions: ActionCard[];
  hasCategoryMentions: boolean;
  entityHasAnyMentions: boolean;
  methodology: MethodologyResponse | null;
  latestRuns: Run[];
  categoryListItem: CategoryListItem | null;
  genrankLinks: { entity: string; category: string | null };
}

export interface BuildNoteOptions {
  category?: string;
  preferSeed?: boolean;
}

const EMPTY_SCORE: ScoreSummary = { inclusion_rate_4w: null, trials_4w: 0, mentions_4w: 0, questions: 0 };

function leafKeys(categories: CategoriesResponse['categories']): Set<string> {
  const parents = new Set<string>();
  for (const c of categories) {
    if (c.parent_key) parents.add(c.parent_key);
  }
  return new Set(categories.filter((c) => !parents.has(c.key)).map((c) => c.key));
}

function take<T>(
  settled: PromiseSettledResult<ApiResult<T>>,
  label: string,
  caches: CacheInfo[],
  warnings: string[],
): T | null {
  if (settled.status === 'fulfilled') {
    caches.push(settled.value.cache);
    return settled.value.data;
  }
  warnings.push(`${label} 응답을 받지 못했습니다${isGenRankError(settled.reason) ? ` (${settled.reason.code})` : ''}.`);
  return null;
}

function buildQuestionViews(
  categoryQuestions: CategoryQuestion[],
  overviewQuestions: EntityQuestionStat[],
): NoteQuestionView[] {
  const statBySlug = new Map(overviewQuestions.map((q) => [q.slug, q]));
  const views: NoteQuestionView[] = categoryQuestions.map((q) => {
    const stat = statBySlug.get(q.slug);
    return {
      slug: q.slug,
      text: q.text,
      intent: q.intent,
      status: q.status,
      inclusionRate: stat?.inclusion_rate_4w ?? 0,
      meanRank: stat?.mean_rank ?? null,
      rankScore: q.rank?.score ?? null,
      gatePublished: q.gate?.published ?? null,
      signals: q.signals ? { naver_pc: q.signals.naver_pc, naver_mobile: q.signals.naver_mobile, google: q.signals.google } : null,
      models: (stat?.models ?? []).map((m) => ({
        model_id: m.model_id,
        trials: m.trials,
        mentions: m.mentions,
        mean_rank: m.mean_rank,
      })),
    };
  });
  views.sort((a, b) => {
    const ai = a.inclusionRate ?? 0;
    const bi = b.inclusionRate ?? 0;
    if (bi !== ai) return bi - ai;
    return (b.rankScore ?? 0) - (a.rankScore ?? 0);
  });
  return views;
}

export function toQuestionResultView(data: QuestionResultsResponse, entity: { id: string; name: string }): NoteQuestionResultView {
  return {
    slug: data.question.slug,
    text: data.question.text,
    weekStart: data.week_start,
    methodologyVersion: data.methodology_version,
    surfaces: data.models.map((m) => {
      const response = data.responses.find((r) => r.model_id === m.model_id);
      const entities = response?.entities ?? [];
      const hit = entities.find((e) => e.id === entity.id || e.name === entity.name);
      return {
        model_id: m.model_id,
        name: m.name,
        weight: m.weight,
        status: response?.status ?? 'missing',
        mentionsUs: Boolean(hit),
        usRank: hit?.rank ?? null,
        responseText: response?.response_text ?? '',
        entities: entities.map((e) => ({ id: e.id, name: e.name, rank: e.rank ?? 0 })),
        citations: (response?.citations ?? []).map((c) => ({
          url: c.url,
          domain: c.domain,
          title: c.title,
          type: c.type,
        })),
      };
    }),
  };
}

export async function buildNote(entityId: string, options: BuildNoteOptions = {}): Promise<NoteReport> {
  const common = { preferSeed: options.preferSeed };
  const caches: CacheInfo[] = [];
  const warnings: string[] = [];

  const overviewRes = await getEntityOverview(entityId, common);
  caches.push(overviewRes.cache);
  const overview = overviewRes.data;
  const entity = overview.entity;
  const scoreSummary = entity.score_summary ?? EMPTY_SCORE;

  // Category catalog (to tell real leaf categories from roll-up parents) and methodology — optional extras.
  const [categoriesSettled, methodologySettled, runsSettled] = await Promise.allSettled([
    getCategories(common),
    getMethodology(common),
    getRuns({ ...common, weeks: 2 }),
  ]);
  const categoriesData = take(categoriesSettled, '카테고리 목록', caches, warnings);
  const methodology = take(methodologySettled, '방법론', caches, warnings);
  const latestRun = runsSettled.status === 'fulfilled' ? runsSettled.value.data.runs[0] ?? null : null;
  if (runsSettled.status === 'fulfilled') caches.push(runsSettled.value.cache);
  const leaves = categoriesData ? leafKeys(categoriesData.categories) : null;

  const maxLevel = overview.categories.reduce((max, c) => Math.max(max, c.level), 0);
  const leafCategories: NoteCategory[] = overview.categories
    .filter((c) => (leaves ? leaves.has(c.key) : c.level === maxLevel))
    .map((c) => ({
      key: c.key,
      name: c.name_ko,
      rank: c.rank,
      total: c.total,
      score: c.score,
      mentions4w: c.mentions_4w,
      questions: c.questions,
    }))
    .sort((a, b) => a.rank - b.rank || b.mentions4w - a.mentions4w);

  const requested = options.category?.trim() || null;
  let category: NoteCategory | null = null;
  let categoryMissing = false;
  if (requested) {
    category = leafCategories.find((c) => c.key === requested) ?? null;
    if (!category) categoryMissing = true;
  }
  if (!category) category = leafCategories[0] ?? null;

  const entityHasAnyMentions = (scoreSummary.mentions_4w ?? 0) > 0 || overview.questions.length > 0;

  let rankingsData: CategoryRankingsResponse | null = null;
  let citationsData: CategoryCitationsResponse | null = null;
  let matrixData: CategoryMatrixResponse | null = null;
  let ourGraphData: EntityGraphResponse | null = null;
  let categoryQuestionsData: CategoryQuestionsResponse | null = null;

  if (category) {
    const settled = await Promise.allSettled([
      getCategoryRankings(category.key, { ...common, limit: 12 }),
      getCategoryCitations(category.key, { ...common, limit: 30, urls: 3 }),
      entityHasAnyMentions
        ? getCategoryMatrix(category.key, { ...common, limit: 10, pin: entity.id })
        : Promise.resolve(null),
      entityHasAnyMentions ? getEntityGraph(entity.id, { ...common, limit: 30 }) : Promise.resolve(null),
      getCategoryQuestions(category.key, { ...common, limit: 60 }),
    ]);
    rankingsData = take(settled[0] as PromiseSettledResult<ApiResult<CategoryRankingsResponse>>, '업종 순위', caches, warnings);
    citationsData = take(settled[1] as PromiseSettledResult<ApiResult<CategoryCitationsResponse>>, '업종 인용 출처', caches, warnings);
    const matrixSettled = settled[2] as PromiseSettledResult<ApiResult<CategoryMatrixResponse> | null>;
    if (matrixSettled.status === 'fulfilled' && matrixSettled.value) {
      caches.push(matrixSettled.value.cache);
      matrixData = matrixSettled.value.data;
    } else if (matrixSettled.status === 'rejected') {
      warnings.push(`AI별 언급표를 불러오지 못했습니다${isGenRankError(matrixSettled.reason) ? ` (${matrixSettled.reason.code})` : ''}.`);
    }
    const graphSettled = settled[3] as PromiseSettledResult<ApiResult<EntityGraphResponse> | null>;
    if (graphSettled.status === 'fulfilled' && graphSettled.value) {
      caches.push(graphSettled.value.cache);
      ourGraphData = graphSettled.value.data;
    } else if (graphSettled.status === 'rejected') {
      warnings.push(`브랜드 인용 출처를 불러오지 못했습니다${isGenRankError(graphSettled.reason) ? ` (${graphSettled.reason.code})` : ''}.`);
    }
    categoryQuestionsData = take(
      settled[4] as PromiseSettledResult<ApiResult<CategoryQuestionsResponse>>,
      '업종 질문',
      caches,
      warnings,
    );
  }

  const rankings = rankingsData?.rankings ?? [];
  const ourRankingRow = rankings.find((r) => r.id === entity.id) ?? null;
  const rivalRow = rankings.find((r) => r.id !== entity.id) ?? null;

  const ourRank = ourRankingRow?.rank ?? category?.rank ?? null;
  const ourScore = ourRankingRow?.score ?? category?.score ?? null;
  const ourPreviousRank = ourRankingRow?.previous_rank ?? null;

  const ourMatrixRow = matrixData?.rows.find((r) => r.id === entity.id) ?? null;
  const hasCategoryMentions = entityHasAnyMentions && (ourMatrixRow ? ourMatrixRow.total.mentions > 0 || ourMatrixRow.rank !== null : true);

  // Rival's source profile is compared only when our brand is actually named in this category.
  let rivalGraphData: EntityGraphResponse | null = null;
  let rivalQuestionStats: RivalQuestionStat[] | null = null;
  if (category && rivalRow && hasCategoryMentions) {
    // Rival graph + rival overview (per-question 4-week stats for the 1:1 question head-to-head) in parallel.
    try {
      const g = await getEntityGraph(rivalRow.id, { ...common, limit: 30 });
      caches.push(g.cache);
      rivalGraphData = g.data;
    } catch (error) {
      warnings.push(`비교 브랜드의 인용 출처를 불러오지 못했습니다${isGenRankError(error) ? ` (${error.code})` : ''}.`);
    }
    try {
      const o = await getEntityOverview(rivalRow.id, common);
      caches.push(o.cache);
      rivalQuestionStats = rivalQuestionStatsFromOverview(o.data.questions);
    } catch {
      // The 1:1 comparison degrades gracefully (the other tabs do not depend on it).
      rivalQuestionStats = null;
    }
  }

  let questions: NoteQuestionView[] = [];
  if (category) {
    if (categoryQuestionsData && categoryQuestionsData.questions.length > 0) {
      questions = buildQuestionViews(categoryQuestionsData.questions, overview.questions);
    } else {
      questions = overview.questions.map((q) => ({
        slug: q.slug,
        text: q.text,
        intent: 'best',
        status: q.status,
        inclusionRate: q.inclusion_rate_4w,
        meanRank: q.mean_rank,
        rankScore: null,
        gatePublished: null,
        signals: null,
        models: q.models.map((m) => ({ model_id: m.model_id, trials: m.trials, mentions: m.mentions, mean_rank: m.mean_rank })),
      }));
    }
  }

  const ourQuestionStats: NoteQuestionView[] = overview.questions.map((q) => ({
    slug: q.slug,
    text: q.text,
    intent: 'best',
    status: q.status,
    inclusionRate: q.inclusion_rate_4w ?? 0,
    meanRank: q.mean_rank ?? null,
    rankScore: null,
    gatePublished: null,
    signals: null,
    models: (q.models ?? []).map((m) => ({ model_id: m.model_id, trials: m.trials, mentions: m.mentions, mean_rank: m.mean_rank })),
  }));

  // Up to three questions with concrete answers: the ones naming us (2) plus one benchmark question
  // where we are not yet named (교차취재 엔진의 'AI 6인 진술 엇갈림' 분석용). In the zero state, the top question.
  let resultSlugs: string[] = [];
  const withUs = questions.filter((q) => (q.inclusionRate ?? 0) > 0);
  if (withUs.length > 0) {
    resultSlugs = withUs.slice(0, 2).map((q) => q.slug);
    const benchmark = [...questions]
      .filter((q) => (q.inclusionRate ?? 0) === 0 && !resultSlugs.includes(q.slug))
      .sort((a, b) => (b.rankScore ?? 0) - (a.rankScore ?? 0) || a.slug.localeCompare(b.slug))[0];
    if (benchmark) resultSlugs.push(benchmark.slug);
  } else if (category && questions.length > 0) {
    resultSlugs = [questions[0].slug];
  }
  const questionResults: NoteQuestionResultView[] = [];
  if (resultSlugs.length > 0) {
    const settled = await Promise.allSettled(resultSlugs.map((slug) => getQuestionResults(slug, common)));
    settled.forEach((res, i) => {
      if (res.status === 'fulfilled') {
        caches.push(res.value.cache);
        questionResults.push(toQuestionResultView(res.value.data, entity));
      } else {
        warnings.push(`질문 "${resultSlugs[i]}"의 실제 답변을 불러오지 못했습니다${isGenRankError(res.reason) ? ` (${res.reason.code})` : ''}.`);
      }
    });
  }

  const surfaces: NoteSurface[] = matrixData
    ? matrixData.surfaces.map((s) => ({ model_id: s.model_id, name: s.name, weight: s.weight }))
    : questionResults[0]
      ? questionResults[0].surfaces.map((s) => ({ model_id: s.model_id, name: s.name, weight: Math.round(s.weight * 100) }))
      : (citationsData?.answers ?? []).map((a) => ({ model_id: a.model_id, name: a.model_id, weight: 0 }));

  const ourCells = ourMatrixRow?.cells ?? [];
  const rivalCells = rivalRow ? (matrixData?.rows.find((r) => r.id === rivalRow.id)?.cells ?? null) : null;
  const ourSources = ourGraphData?.sources ?? overview.sources ?? [];
  const rivalSources = rivalGraphData?.sources ?? [];
  const trend = category ? (overview.trend.find((t) => t.category.key === category.key)?.points ?? []) : [];

  const categoryListItem = categoriesData?.categories.find((c) => c.key === category?.key) ?? null;

  const rival: NoteRival | null =
    rivalRow && category
      ? {
          id: rivalRow.id,
          slug: rivalRow.slug,
          name: rivalRow.name,
          rank: rivalRow.rank,
          score: rivalRow.score,
          gap: Number((rivalRow.score - (ourScore ?? 0)).toFixed(1)),
        }
      : null;

  const weekStart =
    overview.meta.week_start ??
    rankingsData?.week_start ??
    citationsData?.week_start ??
    matrixData?.window.to_week ??
    latestRun?.week_start ??
    methodology?.current.effective_from ??
    '';

  const ruleInput: RuleInput = {
    entity: { id: entity.id, name: entity.name, slug: entity.slug, website: entity.website },
    category: category ? { key: category.key, name: category.name } : { key: '', name: '' },
    weekStart,
    windowFrom: matrixData?.window.from_week ?? undefined,
    windowTo: matrixData?.window.to_week ?? weekStart,
    ourRank,
    ourScore,
    totalBrands: category?.total ?? null,
    rival: rival ? { id: rival.id, name: rival.name, rank: rival.rank, score: rival.score } : null,
    ourSources,
    rivalSources,
    citations: citationsData
      ? {
          weekStart: citationsData.week_start,
          answers: citationsData.answers,
          types: citationsData.types,
          domains: citationsData.domains,
        }
      : null,
    surfaces,
    ourCells,
    rivalCells,
    questions: questions.map((q) => ({
      slug: q.slug,
      text: q.text,
      inclusionRate: q.inclusionRate ?? undefined,
      meanRank: q.meanRank,
      rankScore: q.rankScore ?? undefined,
      signals: q.signals,
      models: q.models,
    })),
    questionResults: questionResults.map<RuleQuestionResult>((r) => ({
      slug: r.slug,
      text: r.text,
      surfaces: r.surfaces.map((s) => ({
        model_id: s.model_id,
        name: s.name,
        weight: s.weight,
        mentionsUs: s.mentionsUs,
        usRank: s.usRank,
        citations: s.citations.map((c) => ({ domain: c.domain, type: c.type, title: c.title, url: c.url })),
      })),
    })),
    trend: trend.map((p) => ({ week_start: p.week_start, rank: p.rank, total: p.total })),
    hasCategoryMentions,
  };
  const actions = category ? buildActionCards(ruleInput) : [];

  const freshness = summarizeCaches(caches);
  const generatedAt = overview.meta.generated_at ?? null;

  return {
    entity,
    weekStart,
    methodologyVersion: overview.meta.methodology_version ?? rankingsData?.methodology_version ?? methodology?.current.version ?? '',
    generatedAt,
    freshness,
    warnings,
    categories: leafCategories,
    category,
    categoryRequested: requested,
    categoryMissing,
    trend,
    scoreSummary,
    ourRank,
    ourScore,
    ourPreviousRank,
    rival,
    rivalQuestions: rivalQuestionStats,
    contenders: rankings
      .filter((r) => r.id !== entity.id)
      .slice(0, 8)
      .map((r) => ({ id: r.id, slug: r.slug, name: r.name, rank: r.rank, score: r.score })),
    rankings,
    rankingsWeek: rankingsData?.week_start ?? null,
    totalBrands: category?.total ?? null,
    surfaces,
    ourCells,
    rivalCells,
    matrixRows: matrixData?.rows ?? null,
    windowFrom: matrixData?.window.from_week ?? null,
    windowTo: matrixData?.window.to_week ?? weekStart,
    ourSources,
    rivalSources,
    citations: citationsData,
    coMentions: (ourGraphData?.co_mentions ?? overview.co_mentions ?? []).slice(0, 8),
    questions,
    ourQuestionStats,
    questionResults,
    actions,
    hasCategoryMentions,
    entityHasAnyMentions,
    methodology,
    latestRuns: overview.runs ?? [],
    categoryListItem,
    genrankLinks: {
      entity: entityUrl(entity.slug || entity.name),
      category: category ? categoryUrl(category.key) : null,
    },
  };
}
