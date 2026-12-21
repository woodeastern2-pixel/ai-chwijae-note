/**
 * TypeScript shapes for the GenRank.com API v2 responses this app reads.
 * Field meanings follow https://www.genrank.com/api/v2/docs.md (API v2.11.2).
 */

export type SourceType =
  | 'portal'
  | 'social'
  | 'community'
  | 'directory'
  | 'shopping'
  | 'media'
  | 'reference'
  | 'public'
  | 'other';

export interface ApiMeta {
  api_version: string;
  language: string;
  scope: string;
  region_id: string | null;
  methodology_version: string;
  week_start: string | null;
  measured_at: string | null;
  generated_at: string;
}

export interface CategoryRef {
  key: string;
  name_ko: string;
  name_en: string;
  level: number;
  geo_mode: string | null;
}

export interface ScoreSummary {
  inclusion_rate_4w: number | null;
  trials_4w: number;
  mentions_4w: number;
  questions: number;
}

/* ---------- /categories ---------- */

export interface CategoryLeader {
  id: string;
  slug: string;
  name: string;
  score: number;
}

export interface CategoryListItem extends CategoryRef {
  parent_key: string | null;
  questions: number;
  regional_questions: number;
  brands: number;
  leaders: CategoryLeader[];
  match: { kind: string; score: number } | null;
}

export interface CategoriesResponse {
  meta: ApiMeta;
  total: number;
  categories: CategoryListItem[];
}

/* ---------- /entities/search ---------- */

export interface EntitySearchItem {
  id: string;
  slug: string;
  name: string;
  type: string;
  aliases: string[];
  website: string | null;
  region_id: string | null;
  parent_entity_id: string | null;
  categories: CategoryRef[];
  score_summary: ScoreSummary;
  match: { kind: string; score: number };
}

export interface EntitySearchResponse {
  meta: ApiMeta;
  entities: EntitySearchItem[];
}

/* ---------- /entities/{id}/overview ---------- */

export interface EntityQuestionModelStat {
  model_id: string;
  trials: number;
  mentions: number;
  mean_rank: number | null;
  cited: number | null;
}

export interface EntityQuestionStat {
  slug: string;
  text: string;
  status: string;
  from_week: string;
  to_week: string;
  inclusion_rate_4w: number;
  mean_rank: number | null;
  models: EntityQuestionModelStat[];
}

export interface CoMention {
  id: string;
  slug: string;
  name: string;
  answers: number;
  questions: number;
  surfaces: number;
}

export interface SourceDomain {
  domain: string;
  type: SourceType;
  answers: number;
  questions: number;
  surfaces: number;
}

export interface EntityOverviewCategory extends CategoryRef {
  rank: number;
  total: number;
  score: number;
  mentions_4w: number;
  questions: number;
}

export interface TrendPoint {
  week_start: string;
  methodology_version: string;
  rank: number;
  total: number;
}

export interface EntityTrend {
  category: CategoryRef;
  points: TrendPoint[];
}

export interface Run {
  id: string;
  week_start: string;
  scope: string;
  language: string | null;
  trigger_type: string;
  status: 'running' | 'completed' | 'failed';
  questions_total: number;
  questions_completed: number;
  started_at: string;
  completed_at: string | null;
  routes: { batch: number; direct: number; openrouter: number };
}

export interface EntityOverviewResponse {
  meta: ApiMeta;
  entity: {
    id: string;
    slug: string;
    name: string;
    type: string;
    aliases: string[];
    website: string | null;
    region_id: string | null;
    parent_entity_id: string | null;
    categories: CategoryRef[];
    description: string | null;
    region: { id: string; slug: string; level: string; parent_id: string | null; name_ko: string; name_en: string } | null;
    parent: { id: string; slug: string; name: string } | null;
    score_summary: ScoreSummary;
  };
  categories: EntityOverviewCategory[];
  questions: EntityQuestionStat[];
  co_mentions: CoMention[];
  sources: SourceDomain[];
  regions: {
    region_id: string;
    region_slug: string;
    category_key: string;
    question_id: string;
    rank: number;
    score: number;
    week_start: string;
  }[];
  trend: EntityTrend[];
  runs: Run[];
  partial: string[];
}

/* ---------- /entities/{id}/graph ---------- */

export interface EntityGraphResponse {
  meta: ApiMeta;
  entity: { id: string; slug: string; name: string };
  scope: 'national' | 'regional';
  window: { to_week: string; weeks: number };
  co_mentions: CoMention[];
  sources: SourceDomain[];
}

/* ---------- /categories/{key}/rankings ---------- */

export interface CategoryRankingRow {
  id: string;
  slug: string;
  name: string;
  rank: number;
  score: number;
  previous_rank: number | null;
}

export interface CategoryRankingsResponse {
  meta: ApiMeta;
  category: CategoryRef;
  week_start: string;
  previous_week: string;
  methodology_version: string;
  total: number;
  offset: number;
  rankings: CategoryRankingRow[];
}

/* ---------- /categories/{key}/citations ---------- */

export interface SurfaceAnswers {
  model_id: string;
  asked: number;
  answers: number;
  cited_answers: number;
}

export interface TypeByModel {
  model_id: string;
  responses: number;
  questions: number;
  answers: number;
}

export interface CitationType {
  type: SourceType;
  by_model: TypeByModel[];
}

export interface CitationUrl {
  url: string;
  title: string | null;
  responses: number;
}

export interface CitationDomain {
  domain: string;
  type: SourceType;
  responses: number;
  questions: number;
  models: number;
  by_model: TypeByModel[];
  urls: CitationUrl[];
}

export interface CategoryCitationsResponse {
  meta: ApiMeta;
  category: CategoryRef;
  week_start: string | null;
  weeks: string[];
  answers: SurfaceAnswers[];
  types: CitationType[];
  domains: CitationDomain[];
}

/* ---------- /categories/{key}/matrix ---------- */

export interface MatrixSurface {
  model_id: string;
  name: string;
  role: 'scored' | 'observed' | string;
  weight: number;
}

export interface MatrixCell {
  model_id: string;
  trials: number;
  mentions: number;
}

export interface MatrixRow {
  id: string;
  slug: string;
  name: string;
  rank: number | null;
  pinned: boolean;
  cells: MatrixCell[];
  total: { trials: number; mentions: number };
}

export interface CategoryMatrixResponse {
  meta: ApiMeta;
  category: CategoryRef;
  window: { from_week: string; to_week: string };
  surfaces: MatrixSurface[];
  rows: MatrixRow[];
}

/* ---------- /categories/{key}/questions ---------- */

export interface CategoryQuestion {
  id: string;
  slug: string;
  text: string;
  intent: string;
  topic: string | null;
  region_id: string | null;
  status: string;
  retired_at: string | null;
  replaced_by: string | null;
  rank: {
    score: number;
    search_component: number;
    estimate_component: number;
    basis: string;
    computed_at: string;
  };
  signals: { naver_pc: number; naver_mobile: number; google: number; fetched_at: string } | null;
  estimates: { model_id: string; rank: number }[];
  first_measured_week: string;
  weeks_measured: number;
  gate: { published: boolean; entities: number; models_agreeing: number; weeks: number; total: number };
}

export interface CategoryQuestionsResponse {
  meta: ApiMeta;
  category: CategoryRef & { priority?: string; t?: string };
  questions: CategoryQuestion[];
  total: number;
}

/* ---------- /questions/{slug}/results ---------- */

export interface QuestionEntity {
  id: string;
  slug: string;
  name: string;
  rank?: number;
  role?: string;
}

export interface QuestionCitation {
  url: string;
  domain: string;
  title: string | null;
  type: SourceType | null;
}

export interface QuestionResponse {
  model_id: string;
  measured_at: string;
  week_start: string;
  route: string;
  search_location: string | null;
  response_text: string;
  entities: QuestionEntity[];
  citations: QuestionCitation[];
  status: 'ok' | 'empty' | 'failed';
}

export interface QuestionResultsResponse {
  question: {
    id: string;
    slug: string;
    text: string;
    status: string;
    replaced_by: string | null;
    region_id: string | null;
    intent: string;
    topic: string | null;
    categories: string[];
  };
  week_start: string;
  methodology_version: string;
  models: {
    model_id: string;
    name: string;
    provider: string;
    weight: number;
    web_search: boolean;
    collection: string;
  }[];
  responses: QuestionResponse[];
  cells_4w: {
    from_week: string;
    to_week: string;
    cells: {
      model_id: string;
      trials: number;
      mentions: number;
      mean_rank: number | null;
      cited: number | null;
      entity_id: string;
    }[];
  };
  entities: QuestionEntity[];
  meta: ApiMeta;
}

/* ---------- /methodology, /runs ---------- */

export interface MethodologyResponse {
  meta: ApiMeta;
  current: { version: string; effective_from: string };
  next: { version: string; effective_from: string; announced: string } | null;
  changelog: { version: string; date: string; summary: string }[];
  question_rank_formula: string;
  publish_gate: string;
  url: string;
}

export interface RunsResponse {
  meta: ApiMeta;
  runs: Run[];
}
