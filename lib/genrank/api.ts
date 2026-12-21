import { genrankGet, type ApiResult, type GenrankGetOptions } from './client';
import type {
  CategoriesResponse,
  CategoryCitationsResponse,
  CategoryMatrixResponse,
  CategoryQuestionsResponse,
  CategoryRankingsResponse,
  EntityGraphResponse,
  EntityOverviewResponse,
  EntitySearchResponse,
  MethodologyResponse,
  QuestionResultsResponse,
  RunsResponse,
} from './types';

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

/**
 * Cache freshness per kind of response.
 * - edition: numbers bound to one weekly edition (changes Sunday 00:00 KST)
 * - catalog: category tree, methodology, search index
 * - runs: run status while an edition is being measured
 */
export const TTL = {
  edition: 6 * HOUR,
  catalog: DAY,
  search: DAY,
  runs: HOUR,
} as const;

type Opts = GenrankGetOptions;

const seg = (value: string) => encodeURIComponent(value);

export function searchEntities(
  q: string,
  opts: Opts & { limit?: number } = {},
): Promise<ApiResult<EntitySearchResponse>> {
  return genrankGet<EntitySearchResponse>(
    '/entities/search',
    { q, limit: opts.limit ?? 8 },
    { ...opts, ttlMs: TTL.search },
  );
}

export function getEntityOverview(id: string, opts: Opts = {}): Promise<ApiResult<EntityOverviewResponse>> {
  return genrankGet<EntityOverviewResponse>(`/entities/${seg(id)}/overview`, {}, { ...opts, ttlMs: TTL.edition });
}

export function getEntityGraph(
  id: string,
  opts: Opts & { limit?: number } = {},
): Promise<ApiResult<EntityGraphResponse>> {
  return genrankGet<EntityGraphResponse>(
    `/entities/${seg(id)}/graph`,
    { limit: opts.limit ?? 30 },
    { ...opts, ttlMs: TTL.edition },
  );
}

export function getCategoryRankings(
  key: string,
  opts: Opts & { limit?: number } = {},
): Promise<ApiResult<CategoryRankingsResponse>> {
  return genrankGet<CategoryRankingsResponse>(
    `/categories/${seg(key)}/rankings`,
    { limit: opts.limit ?? 10 },
    { ...opts, ttlMs: TTL.edition },
  );
}

export function getCategoryCitations(
  key: string,
  opts: Opts & { limit?: number; urls?: number } = {},
): Promise<ApiResult<CategoryCitationsResponse>> {
  return genrankGet<CategoryCitationsResponse>(
    `/categories/${seg(key)}/citations`,
    { limit: opts.limit ?? 30, urls: opts.urls ?? 3 },
    { ...opts, ttlMs: TTL.edition },
  );
}

export function getCategoryMatrix(
  key: string,
  opts: Opts & { limit?: number; pin?: string } = {},
): Promise<ApiResult<CategoryMatrixResponse>> {
  const params: Record<string, string | number | undefined> = { limit: opts.limit ?? 10 };
  if (opts.pin) params.pin = opts.pin;
  return genrankGet<CategoryMatrixResponse>(`/categories/${seg(key)}/matrix`, params, {
    ...opts,
    ttlMs: TTL.edition,
  });
}

export function getCategoryQuestions(
  key: string,
  opts: Opts & { limit?: number } = {},
): Promise<ApiResult<CategoryQuestionsResponse>> {
  return genrankGet<CategoryQuestionsResponse>(
    `/categories/${seg(key)}/questions`,
    { limit: opts.limit ?? 60 },
    { ...opts, ttlMs: TTL.edition },
  );
}

export function getQuestionResults(slug: string, opts: Opts = {}): Promise<ApiResult<QuestionResultsResponse>> {
  return genrankGet<QuestionResultsResponse>(`/questions/${seg(slug)}/results`, {}, { ...opts, ttlMs: TTL.edition });
}

export function getCategories(opts: Opts = {}): Promise<ApiResult<CategoriesResponse>> {
  return genrankGet<CategoriesResponse>('/categories', { limit: 1000 }, { ...opts, ttlMs: TTL.catalog });
}

export function getMethodology(opts: Opts = {}): Promise<ApiResult<MethodologyResponse>> {
  return genrankGet<MethodologyResponse>('/methodology', {}, { ...opts, ttlMs: TTL.catalog });
}

export function getRuns(opts: Opts & { weeks?: number } = {}): Promise<ApiResult<RunsResponse>> {
  return genrankGet<RunsResponse>('/runs', { weeks: opts.weeks ?? 2 }, { ...opts, ttlMs: TTL.runs });
}
