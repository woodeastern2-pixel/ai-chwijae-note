import type { SourceType } from './types';

/** Korean labels for the nine GenRank source types (docs: /categories/{key}/citations `types[]`). */
export const SOURCE_TYPE_LABEL: Record<string, string> = {
  portal: '포털·블로그',
  social: '소셜·영상',
  community: '커뮤니티',
  directory: '리뷰·중개',
  shopping: '쇼핑',
  media: '언론',
  reference: '참고자료',
  public: '공공기관',
  other: '기타(지역·자사)',
};

export const SOURCE_TYPE_EXAMPLE: Record<string, string> = {
  portal: '네이버 블로그·포털',
  social: '유튜브·인스타그램',
  community: '카페·게시판',
  directory: '지도·리뷰·순위 디렉터리',
  shopping: '쇼핑 플랫폼',
  media: '언론 기사',
  reference: '위키·백과 등 참고자료',
  public: '심평원·공공기관 사이트',
  other: '지역·자사·지점 사이트 등',
};

export const SOURCE_TYPE_ORDER: string[] = [
  'portal',
  'directory',
  'social',
  'community',
  'public',
  'media',
  'shopping',
  'reference',
  'other',
];

export function typeLabel(type: string): string {
  return SOURCE_TYPE_LABEL[type] ?? type;
}

export function typeExample(type: string): string {
  return SOURCE_TYPE_EXAMPLE[type] ?? type;
}

/** Badge classes per source type (static strings so Tailwind v4 can see them). */
export const SOURCE_TYPE_BADGE: Record<string, string> = {
  portal: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  social: 'bg-pink-100 text-pink-900 border-pink-300',
  community: 'bg-orange-100 text-orange-900 border-orange-300',
  directory: 'bg-sky-100 text-sky-900 border-sky-300',
  shopping: 'bg-purple-100 text-purple-900 border-purple-300',
  media: 'bg-indigo-100 text-indigo-900 border-indigo-300',
  reference: 'bg-cyan-100 text-cyan-900 border-cyan-300',
  public: 'bg-teal-100 text-teal-900 border-teal-300',
  other: 'bg-stone-200 text-stone-800 border-stone-300',
};

export const SOURCE_TYPE_BAR: Record<string, string> = {
  portal: 'bg-emerald-500',
  social: 'bg-pink-500',
  community: 'bg-orange-500',
  directory: 'bg-sky-500',
  shopping: 'bg-purple-500',
  media: 'bg-indigo-500',
  reference: 'bg-cyan-500',
  public: 'bg-teal-500',
  other: 'bg-stone-400',
};

/** Korean names of the six measured surfaces (2026-52 panel). API names stay as fallback. */
export const SURFACE_LABEL: Record<string, string> = {
  'openai/gpt-6-luna': 'ChatGPT',
  'serpapi/naver-ai-overview': '네이버 AI 브리핑',
  'anthropic/claude-haiku-5.5': 'Claude',
  'google/gemini-3.5-flash-lite': 'Gemini',
  'serpapi/google-ai-overview': '구글 AI 개요',
  'serpapi/naver-ai-mode': '네이버 AI탭',
};

export const SURFACE_MODEL_NOTE: Record<string, string> = {
  'openai/gpt-6-luna': 'GPT-6 Luna',
  'serpapi/naver-ai-overview': '검색면 수집',
  'anthropic/claude-haiku-5.5': 'Claude Haiku 5.5',
  'google/gemini-3.5-flash-lite': 'Gemini 3.5 Flash-Lite',
  'serpapi/google-ai-overview': '검색면 수집',
  'serpapi/naver-ai-mode': '검색면 수집',
};

export function surfaceLabel(modelId: string, apiName?: string): string {
  return SURFACE_LABEL[modelId] ?? apiName ?? modelId;
}

export const SURFACE_SHORT: Record<string, string> = {
  'openai/gpt-6-luna': 'ChatGPT',
  'serpapi/naver-ai-overview': 'AI 브리핑',
  'anthropic/claude-haiku-5.5': 'Claude',
  'google/gemini-3.5-flash-lite': 'Gemini',
  'serpapi/google-ai-overview': 'AI 개요',
  'serpapi/naver-ai-mode': 'AI탭',
};

export function shortSurfaceLabel(modelId: string, apiName?: string): string {
  return SURFACE_SHORT[modelId] ?? apiName ?? modelId;
}

export const INTENT_LABEL: Record<string, string> = {
  best: '추천',
  compare: '비교',
  choose: '선택',
  transactional: '거래·예약',
};

export function intentLabel(intent: string): string {
  return INTENT_LABEL[intent] ?? intent;
}

export const MATCH_KIND_LABEL: Record<string, string> = {
  exact: '정확 일치',
  name: '이름 일치',
  alias: '별칭 일치',
  sound: '발음 유사',
  semantic: '의미 유사',
  website: '웹사이트 일치',
  domain: '도메인 일치',
};

export type { SourceType };
