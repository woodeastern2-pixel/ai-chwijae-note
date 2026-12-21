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

/** Badge classes per source type (static strings so Tailwind v4 can see them) — dark dashboard palette. */
export const SOURCE_TYPE_BADGE: Record<string, string> = {
  portal: 'bg-emerald-400/10 text-emerald-300 border-emerald-400/30',
  social: 'bg-pink-400/10 text-pink-300 border-pink-400/30',
  community: 'bg-orange-400/10 text-orange-300 border-orange-400/30',
  directory: 'bg-sky-400/10 text-sky-300 border-sky-400/30',
  shopping: 'bg-purple-400/10 text-purple-300 border-purple-400/30',
  media: 'bg-indigo-400/10 text-indigo-300 border-indigo-400/30',
  reference: 'bg-cyan-400/10 text-cyan-300 border-cyan-400/30',
  public: 'bg-teal-400/10 text-teal-300 border-teal-400/30',
  other: 'bg-slate-400/10 text-slate-300 border-slate-400/30',
};

export const SOURCE_TYPE_BAR: Record<string, string> = {
  portal: 'bg-emerald-400',
  social: 'bg-pink-400',
  community: 'bg-orange-400',
  directory: 'bg-sky-400',
  shopping: 'bg-purple-400',
  media: 'bg-indigo-400',
  reference: 'bg-cyan-400',
  public: 'bg-teal-400',
  other: 'bg-slate-400',
};

/** Hex colours for SVG charts (dark background). */
export const SOURCE_TYPE_HEX: Record<string, string> = {
  portal: '#34d399',
  social: '#f472b6',
  community: '#fb923c',
  directory: '#38bdf8',
  shopping: '#c084fc',
  media: '#818cf8',
  reference: '#22d3ee',
  public: '#2dd4bf',
  other: '#94a3b8',
};

export function typeHex(type: string): string {
  return SOURCE_TYPE_HEX[type] ?? '#94a3b8';
}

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

/** Brand-ish colours for the six AI surfaces (dots, radar, chips). */
export const SURFACE_HEX: Record<string, string> = {
  'openai/gpt-6-luna': '#10b981',
  'serpapi/naver-ai-overview': '#22c55e',
  'anthropic/claude-haiku-5.5': '#f59e0b',
  'google/gemini-3.5-flash-lite': '#60a5fa',
  'serpapi/google-ai-overview': '#a78bfa',
  'serpapi/naver-ai-mode': '#22d3ee',
};

export function surfaceHex(modelId: string): string {
  return SURFACE_HEX[modelId] ?? '#818cf8';
}

/** Single-glyph mark for surface chips. */
export const SURFACE_GLYPH: Record<string, string> = {
  'openai/gpt-6-luna': 'G',
  'serpapi/naver-ai-overview': 'N',
  'anthropic/claude-haiku-5.5': 'C',
  'google/gemini-3.5-flash-lite': 'Ge',
  'serpapi/google-ai-overview': 'Go',
  'serpapi/naver-ai-mode': 'Nt',
};

export function surfaceGlyph(modelId: string): string {
  return SURFACE_GLYPH[modelId] ?? 'AI';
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
