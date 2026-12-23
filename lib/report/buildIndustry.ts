import {
  getCategories,
  getCategoryCitations,
  getCategoryMatrix,
  getCategoryQuestions,
  getCategoryRankings,
  getMethodology,
  getQuestionResults,
} from '../genrank/api';
import { isGenRankError, summarizeCaches, type ApiResult, type CacheInfo, type Freshness } from '../genrank/client';
import type {
  CategoriesResponse,
  CategoryCitationsResponse,
  CategoryListItem,
  CategoryMatrixResponse,
  CategoryQuestion,
  CategoryRankingsResponse,
  MethodologyResponse,
} from '../genrank/types';
import { toQuestionResultView, type NoteQuestionResultView } from './buildNote';
import { categoryUrl } from '../genrank/links';

export interface IndustryReport {
  key: string;
  name: string;
  nameEn: string;
  level: number;
  weekStart: string;
  previousWeek: string | null;
  methodologyVersion: string;
  freshness: Freshness;
  warnings: string[];
  categoryListItem: CategoryListItem | null;
  rankings: CategoryRankingsResponse['rankings'];
  totalBrands: number;
  matrix: CategoryMatrixResponse | null;
  citations: CategoryCitationsResponse | null;
  questions: CategoryQuestion[];
  questionCount: number;
  topQuestionResult: NoteQuestionResultView | null;
  methodology: MethodologyResponse | null;
  genrankLinks: { category: string };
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

export async function buildIndustry(
  key: string,
  options: { preferSeed?: boolean } = {},
): Promise<IndustryReport> {
  const common = { preferSeed: options.preferSeed };
  const caches: CacheInfo[] = [];
  const warnings: string[] = [];

  const settled = await Promise.allSettled([
    getCategoryRankings(key, { ...common, limit: 10 }),
    getCategoryCitations(key, { ...common, limit: 30, urls: 3 }),
    getCategoryMatrix(key, { ...common, limit: 10 }),
    getCategoryQuestions(key, { ...common, limit: 60 }),
    getCategories(common),
    getMethodology(common),
  ]);

  // The ranking is the anchor of this page: if it fails, surface the real reason.
  if (settled[0].status === 'rejected') throw settled[0].reason;
  caches.push(settled[0].value.cache);
  const rankingsData = settled[0].value.data;

  const citationsData = take(
    settled[1] as PromiseSettledResult<ApiResult<CategoryCitationsResponse>>,
    '업종 인용 출처',
    caches,
    warnings,
  );
  const matrixData = take(
    settled[2] as PromiseSettledResult<ApiResult<CategoryMatrixResponse>>,
    'AI별 언급표',
    caches,
    warnings,
  );
  const questionsData = take(
    settled[3] as PromiseSettledResult<ApiResult<{ questions: CategoryQuestion[]; total: number }>>,
    '업종 질문',
    caches,
    warnings,
  );
  const categoriesData = take(
    settled[4] as PromiseSettledResult<ApiResult<CategoriesResponse>>,
    '카테고리 목록',
    caches,
    warnings,
  );
  const methodology = take(
    settled[5] as PromiseSettledResult<ApiResult<MethodologyResponse>>,
    '방법론',
    caches,
    warnings,
  );

  const categoryListItem = categoriesData?.categories.find((c) => c.key === key) ?? null;
  const activeQuestions = (questionsData?.questions ?? [])
    .filter((q) => q.status === 'active')
    .sort((a, b) => (b.rank?.score ?? 0) - (a.rank?.score ?? 0));

  let topQuestionResult: NoteQuestionResultView | null = null;
  const topQuestion = activeQuestions[0];
  if (topQuestion) {
    try {
      const res = await getQuestionResults(topQuestion.slug, common);
      caches.push(res.cache);
      topQuestionResult = toQuestionResultView(res.data, { id: '__none__', name: '__none__' });
    } catch (error) {
      warnings.push(`대표 질문의 실제 답변을 불러오지 못했습니다${isGenRankError(error) ? ` (${error.code})` : ''}.`);
    }
  }

  return {
    key,
    name: rankingsData.category.name_ko,
    nameEn: rankingsData.category.name_en,
    level: rankingsData.category.level,
    weekStart: rankingsData.week_start,
    previousWeek: rankingsData.previous_week ?? null,
    methodologyVersion: rankingsData.methodology_version,
    freshness: summarizeCaches(caches),
    warnings,
    categoryListItem,
    rankings: rankingsData.rankings,
    totalBrands: rankingsData.total,
    matrix: matrixData,
    citations: citationsData,
    questions: activeQuestions.slice(0, 8),
    questionCount: questionsData?.total ?? activeQuestions.length,
    topQuestionResult,
    methodology,
    genrankLinks: { category: categoryUrl(key) },
  };
}
