import type { NoteQuestionResultView, NoteQuestionView, NoteReport } from './buildNote';
import { buildNewsroom, mergeQuestionViews, type NewsroomReport } from './newsroom';
import {
  computeConsistency,
  computeSourceBattle,
  computeWeeklyChange,
  type ConsistencyIndex,
  type SourceBattle,
  type WeeklyChange,
} from './derived';
import { buildDraftCriteria, type DraftCriterion } from './draftCheck';
import { SURFACE_GLYPH, shortSurfaceLabel } from '../genrank/labels';
import { categoryUrl, entityUrlFor, questionUrl } from '../genrank/links';
import { formatNumber, josa, truncate, weekLabel } from './format';
import { snapshotFromReport, type BrandSnapshot, type ChecklistItem } from './notebook';

/**
 * AI 취재노트 v6 — 「AI 답변 빨간펜 첨삭기 (Red-Pen Proofreader)」 순수 함수.
 *
 * GenRank.com 2026-52주 스냅샷의 **실제 응답 원문·언급 엔티티·인용 출처**에서만 첨삭 표시와
 * 고친 후 초안을 만든다. 지어낸 답변 문구·확인되지 않은 수치는 쓰지 않는다.
 *
 *   - ① 원본 응답 : 질문별 AI 응답 원문 발췌(마크다운만 정리) + 언급한 브랜드 + 인용 도메인
 *   - ② 빨간펜 첨삭 : 응답별 판정 마크(1위로 꼽았다 / 누락 — 1위 경쟁사 / 4주 0회) +
 *                   시트 종합 첨삭(단독 보도·진술 불일치·인용 집중 HHI·사각지대)
 *   - ③ 고친 후 초안 : 실제 설명·질문·발견 엔진 결과로 조합한 홈페이지 FAQ 문장([대괄호] 자리표시)
 *
 * find newsroom.ts 의 발견 엔진(computeExclusiveMentions · computeSourceConcentration)을 그대로 이어 쓴다.
 * 모든 함수는 결정적(같은 입력 → 같은 출력)이며 서버 렌더와 브라우저 계산이 같은 결과를 낸다.
 */

export type PenMarkKind = 'circle' | 'check' | 'cross' | 'strike' | 'caret' | 'underline' | 'arrow';
export type PenTone = 'pos' | 'neg' | 'warn' | 'data';

export interface PenMark {
  id: string;
  kind: PenMarkKind;
  tone: PenTone;
  /** 빨간펜 마진 메모의 짧은 판정 (예: "1위로 꼽았다 — 근거 있음") */
  label: string;
  /** 데이터에서 바로 나온 근거 한 줄 */
  note: string;
}

export interface RedPenCitation {
  domain: string;
  count: number;
  type: string | null;
}

export interface RedPenEntity {
  name: string;
  rank: number;
  isUs: boolean;
}

export interface RedPenSurfaceLine {
  modelId: string;
  aiName: string;
  glyph: string;
  /** 'ok' | 'empty' | 'failed' (응답 원문) · 'stats' (4주 통계만) · 'none' (측정 기록 없음) */
  status: string;
  mentionsUs: boolean;
  usRank: number | null;
  /** 이 응답이 1위로 꼽은 브랜드 (우리 브랜드가 1위면 우리 이름) */
  topEntity: string | null;
  entities: RedPenEntity[];
  citations: RedPenCitation[];
  citationCount: number;
  /** 실제 응답 원문 발췌 — 정리만 하고 지어내지 않는다. 통계 전용 줄이면 빈 문자열. */
  excerpt: string;
  excerptTruncated: boolean;
  mentions4w: number;
  trials4w: number;
  /** 응답 원문이 어느 주차 것인지 (통계 전용 줄이면 null) */
  resultWeekStart: string | null;
  mark: PenMark | null;
  /** 원문에서 빨간펜 동그라미를 칠 이름 (우리 브랜드 또는 1위 경쟁사) */
  targetName: string | null;
}

export interface RedPenDraft {
  heading: string;
  q: string;
  a: string;
  /** [문장 복사] 버튼이 클립보드에 넣는 전체 문장 */
  copyText: string;
  /** 왜 이 문장을 쓰는지 — 실제 발견 근거 */
  basis: string[];
  /** 확인되지 않은 값 처리 안내 */
  caution: string;
}

export interface RedPenDerived {
  /** AI 일관성 지수(0~100) — 6곳의 판정 분포 엔트로피로 계산 */
  consistency: ConsistencyIndex;
  /** 출처 쟁탈전 — 1위(경쟁사)만 인용받고 우리 답변에는 없는 도메인 TOP 3 */
  sourceBattle: SourceBattle;
  /** 주간 변화폭 — 4주 순위 추이의 직전 주 대비 변화 + 4주 평균 대비 */
  weekly: WeeklyChange;
}

export interface RedPenSheet {
  questionSlug: string;
  questionText: string;
  /** 'result' = 이번 주 응답 원문 있음 · 'stats' = 4주 언급 통계만 */
  source: 'result' | 'stats';
  resultWeekStart: string | null;
  /** GenRank API 4주 언급률 (0~1) */
  inclusionRate: number;
  surfaceCount: number;
  callerCount: number;
  callerNames: string[];
  missedNames: string[];
  lines: RedPenSurfaceLine[];
  /** 시트 종합 첨삭 (원본–첨삭 전환 시 상단 마진에 표시) */
  marks: PenMark[];
  draft: RedPenDraft;
  links: { question: string; entity: string; category: string | null };
  /** 질문 칩에 붙는 짧은 라벨 (예: "6/6") */
  chipLabel: string;
  /** v7 — GenRank.com 응답 밖의 새 계산 3종 */
  derived: RedPenDerived;
  /** v7 — 고친 초안 실시간 빨간펜 재첨삭 기준(전부 실제 데이터에서 추출) */
  criteria: DraftCriterion[];
}

export interface RedPenBrand {
  id: string;
  slug: string;
  name: string;
  categoryKey: string;
  categoryName: string;
  rank: number | null;
  totalBrands: number | null;
  score: number | null;
  rivalName: string | null;
  rivalRank: number | null;
  rivalScore: number | null;
  weekStart: string;
  methodologyVersion: string;
  snapshot: BrandSnapshot;
  entityUrl: string;
  categoryUrl: string | null;
  /** 브랜드 공식 홈페이지 — 교정지 안 현장검증(URL 진단) 기본값 */
  website: string | null;
  /** 1위(또는 비교 대상) 경쟁사의 GenRank.com 브랜드 페이지 — 출처 쟁탈전 딥링크 */
  rivalEntityUrl: string | null;
  sheets: RedPenSheet[];
  /** 브랜드 전체 질문 수 (칩에는 앞의 몇 개만) */
  questionTotal: number;
  defaultQuestionSlug: string;
}

export interface BuildRedPenOptions {
  /** 브랜드당 빨간펜 시트(질문) 최대 개수. 기본 6 */
  maxQuestions?: number;
  /** 원문 발췌 최대 글자 수. 기본 230 */
  excerptChars?: number;
}

/* ------------------------------------------------------------------ */
/* AI 표기                                                             */
/* ------------------------------------------------------------------ */

const PANEL_AI_LABEL: Record<string, string> = {
  'openai/gpt-6-luna': 'ChatGPT',
  'serpapi/naver-ai-overview': '네이버 AI 브리핑',
  'anthropic/claude-haiku-5.5': 'Claude',
  'google/gemini-3.5-flash-lite': 'Gemini',
  'serpapi/google-ai-overview': '구글 AI 개요',
  'serpapi/naver-ai-mode': '네이버 AI탭',
};

const EXTRA_AI_LABEL: Record<string, string> = {
  'google/gemini-3.6-flash': 'Gemini 3.6 Flash',
  'google/gemini-3.7-flash': 'Gemini 3.7 Flash',
  'anthropic/claude-sonnet-5': 'Claude Sonnet 5',
  'openai/gpt-5.6-luna': 'GPT-5.6 Luna',
  'serpapi/bing-copilot': 'Bing Copilot',
  'serpapi/google-ai-mode': '구글 AI 모드',
};

export function redPenAiName(modelId: string, apiName?: string): string {
  return PANEL_AI_LABEL[modelId] ?? EXTRA_AI_LABEL[modelId] ?? shortSurfaceLabel(modelId, apiName) ?? modelId;
}

export function redPenAiGlyph(modelId: string, aiName: string): string {
  const glyph = SURFACE_GLYPH[modelId];
  if (glyph) return glyph;
  if (modelId.includes('gemini')) return 'Ge';
  if (modelId.includes('claude')) return 'C';
  if (modelId.includes('gpt')) return 'G';
  if (modelId.includes('bing')) return 'B';
  if (modelId.includes('google')) return 'Go';
  if (modelId.includes('naver')) return 'N';
  return aiName.trim().slice(0, 1) || 'AI';
}

/* ------------------------------------------------------------------ */
/* 원문 정리 · 발췌 (지어내지 않음)                                    */
/* ------------------------------------------------------------------ */

/**
 * AI 응답 원문(response_text)에서 마크다운 장식만 걷어내고 앞부분을 발췌한다.
 * 문장을 새로 쓰거나 요약하지 않는다 — 실제 원문의 연속된 구간을 그대로 쓴다.
 */
export function cleanExcerpt(raw: string, maxChars = 230): { text: string; truncated: boolean } {
  if (!raw) return { text: '', truncated: false };
  let s = raw.replace(/\r\n?/g, '\n');
  // GenRank 강조 표시 마커
  s = s.replace(/\[강조 표시 시작\]|\[강조 표시 끝\]/g, '');
  // 코드 블록 · 마크다운 링크/이미지 → 글자만
  s = s.replace(/```[\s\S]*?```/g, ' ');
  s = s.replace(/!?\[([^\]]*)\]\((?:[^()\s]|\([^()]*\))*(?:\s+"[^"]*")?\)/g, '$1');
  // 제목 · 굵게/기울임/취소선/인라인 코드 · 표 구분선
  s = s.replace(/^\s{0,3}#{1,6}\s*/gm, '');
  s = s.replace(/[*`~]+/g, '');
  s = s.replace(/^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/gm, ' ');
  s = s.replace(/\|/g, ' ');
  // 목록 기호
  s = s.replace(/^\s*[-+•]\s+/gm, '');
  // 이스케이프된 괄호·마침표
  s = s.replace(/\\([()[\]{}.])/g, '$1');
  // 공백 정리
  s = s.replace(/\s+/g, ' ').trim();
  if (s.length <= maxChars) return { text: s, truncated: false };

  const windowText = s.slice(0, maxChars + 1);
  let cut = -1;
  for (const m of windowText.matchAll(/[.!?。？！]\s/g)) {
    const end = (m.index ?? 0) + 1;
    if (end >= Math.floor(maxChars * 0.55)) cut = end;
  }
  if (cut > 0) return { text: s.slice(0, cut).trim(), truncated: true };
  return { text: `${s.slice(0, maxChars - 1).trimEnd()}…`, truncated: true };
}

/**
 * 발췌문 안에서 빨간펜 동그라미를 칠 첫 번째 대상(우리 브랜드 이름 또는 1위 경쟁사)을 찾는다.
 * 찾지 못하면 null — 이 경우 UI 는 칩 옆에만 표시한다.
 */
export function splitExcerpt(excerpt: string, targets: string[]): { before: string; hit: string; after: string } | null {
  if (!excerpt) return null;
  const lower = excerpt.toLowerCase();
  let best: { idx: number; len: number } | null = null;
  for (const raw of targets) {
    const t = (raw ?? '').trim();
    if (!t) continue;
    const i = lower.indexOf(t.toLowerCase());
    if (i < 0) continue;
    if (best === null || i < best.idx || (i === best.idx && t.length > best.len)) {
      best = { idx: i, len: t.length };
    }
  }
  if (best) {
    return {
      before: excerpt.slice(0, best.idx),
      hit: excerpt.slice(best.idx, best.idx + best.len),
      after: excerpt.slice(best.idx + best.len),
    };
  }

  // 공백 무시 2차 매칭 — 원문 "연세대학교치과대학병원" vs 엔티티 "연세대학교 치과대학병원"
  const compactChars: string[] = [];
  const map: number[] = [];
  for (let i = 0; i < excerpt.length; i += 1) {
    if (/\s/.test(excerpt[i])) continue;
    compactChars.push(excerpt[i].toLowerCase());
    map.push(i);
  }
  const compact = compactChars.join('');
  let fallback: { start: number; end: number } | null = null;
  for (const raw of targets) {
    const compactTarget = (raw ?? '').replace(/\s+/g, '').toLowerCase();
    if (!compactTarget) continue;
    const ci = compact.indexOf(compactTarget);
    if (ci < 0) continue;
    const start = map[ci];
    const end = map[ci + compactTarget.length - 1] + 1;
    if (fallback === null || start < fallback.start) fallback = { start, end };
  }
  if (!fallback) return null;
  return {
    before: excerpt.slice(0, fallback.start),
    hit: excerpt.slice(fallback.start, fallback.end),
    after: excerpt.slice(fallback.end),
  };
}

/* ------------------------------------------------------------------ */
/* 내부 도우미                                                         */
/* ------------------------------------------------------------------ */

interface BrandInfo {
  name: string;
  aliases: string[];
  categoryName: string;
  rivalTag: string | null;
  rivalName: string | null;
  weekStart: string;
  entityUrl: string;
  categoryUrl: string | null;
}

function brandInfoOf(report: NoteReport): BrandInfo {
  const rivalTag = report.rival ? (report.rival.rank === 1 ? '1위' : `${report.rival.rank}위`) : null;
  return {
    name: report.entity.name,
    aliases: [report.entity.name, ...(report.entity.aliases ?? [])].filter(Boolean),
    categoryName: report.category?.name ?? '',
    rivalTag,
    rivalName: report.rival?.name ?? null,
    weekStart: report.weekStart,
    entityUrl: entityUrlFor({ slug: report.entity.slug, name: report.entity.name }),
    categoryUrl: report.category ? categoryUrl(report.category.key) : null,
  };
}

function aggregateCitations(citations: { domain: string; type: string | null }[]): RedPenCitation[] {
  const map = new Map<string, RedPenCitation>();
  for (const c of citations) {
    if (!c.domain) continue;
    const cur = map.get(c.domain);
    if (cur) cur.count += 1;
    else map.set(c.domain, { domain: c.domain, count: 1, type: c.type });
  }
  return [...map.values()].sort((a, b) => b.count - a.count || a.domain.localeCompare(b.domain));
}

/** 줄별로 이미 합산된 인용 목록을 다시 도메인 단위로 합친다(횟수 보존). */
function mergeCitationLists(lists: RedPenCitation[][]): RedPenCitation[] {
  const map = new Map<string, RedPenCitation>();
  for (const list of lists) {
    for (const c of list) {
      const cur = map.get(c.domain);
      if (cur) cur.count += c.count;
      else map.set(c.domain, { domain: c.domain, count: c.count, type: c.type });
    }
  }
  return [...map.values()].sort((a, b) => b.count - a.count || a.domain.localeCompare(b.domain));
}

function rankOf(value: number | null | undefined): number {
  return value && value > 0 ? value : Number.POSITIVE_INFINITY;
}

function sortEntities(entities: { id: string; name: string; rank: number }[], entityId: string, entityName: string): RedPenEntity[] {
  return [...entities]
    .map((e) => ({ name: e.name, rank: e.rank ?? 0, isUs: e.id === entityId || e.name === entityName }))
    .sort((a, b) => {
      const ra = rankOf(a.rank);
      const rb = rankOf(b.rank);
      if (ra !== rb) return ra - rb;
      return a.name.localeCompare(b.name, 'ko');
    });
}

function topEntityOf(entities: RedPenEntity[]): string | null {
  if (entities.length === 0) return null;
  const ranked = entities.find((e) => e.rank > 0);
  return (ranked ?? entities[0])?.name ?? null;
}

function ensurePeriod(text: string): string {
  const t = text.trim();
  if (!t) return '';
  return /[.!?。？！]$/.test(t) ? t : `${t}.`;
}

/* ------------------------------------------------------------------ */
/* 응답 원문 → 줄(line) + 첨삭 마크                                    */
/* ------------------------------------------------------------------ */

function buildResultLine(
  report: NoteReport,
  q: NoteQuestionView,
  surface: NoteQuestionResultView['surfaces'][number],
  resultWeekStart: string,
  excerptChars: number,
): RedPenSurfaceLine {
  const info = brandInfoOf(report);
  const aiName = redPenAiName(surface.model_id, surface.name);
  const glyph = redPenAiGlyph(surface.model_id, aiName);
  const usRank = surface.usRank && surface.usRank > 0 ? surface.usRank : null;
  const entities = sortEntities(surface.entities, report.entity.id, report.entity.name);
  const topEntity = topEntityOf(entities);
  const citations = aggregateCitations(surface.citations.map((c) => ({ domain: c.domain, type: c.type })));
  const excerptInfo = cleanExcerpt(surface.responseText, excerptChars);
  const stat = q.models.find((m) => m.model_id === surface.model_id);

  const markId = `line:${surface.model_id}`;
  let mark: PenMark;
  let targetName: string | null = null;

  if (surface.status !== 'ok') {
    mark = {
      id: markId,
      kind: 'cross',
      tone: 'data',
      label: '응답 없음',
      note: `이 질문에 ${aiName} 응답이 기록되지 않았다.`,
    };
  } else if (surface.mentionsUs) {
    targetName = info.name;
    const rank1Count = entities.filter((e) => e.rank === 1).length;
    if (usRank === 1) {
      mark = {
        id: markId,
        kind: 'circle',
        tone: 'pos',
        label: rank1Count > 1 ? '공동 1위로 꼽았다 — 근거 있음' : '1위로 꼽았다 — 근거 있음',
        note:
          rank1Count > 1
            ? `${aiName} 원문에서 ${info.name}${josa(info.name, '은/는')} 공동 1위(${rank1Count}곳) · 인용 ${citations.length}곳`
            : `${aiName} 원문에서 ${josa(info.name, '을/를')} 1위로 꼽았다 · 인용 ${citations.length}곳`,
      };
    } else if (usRank && usRank > 1) {
      mark = {
        id: markId,
        kind: 'circle',
        tone: 'warn',
        label: `${usRank}위로 꼽았다 — 1위 ${topEntity ?? '다른 브랜드'}`,
        note: `${aiName} 원문에서 ${josa(info.name, '을/를')} ${usRank}위로 꼽았다 · 1위는 ${topEntity ?? '다른 브랜드'}${josa(topEntity ?? '다른 브랜드', '이/가')} 차지`,
      };
    } else {
      mark = {
        id: markId,
        kind: 'circle',
        tone: 'pos',
        label: '이름을 언급했다 — 근거 있음',
        note: `${aiName} 원문에 ${info.name}${josa(info.name, '이/가')} 이름이 나온다 · 인용 ${citations.length}곳`,
      };
    }
  } else if (topEntity) {
    targetName = topEntity;
    mark = {
      id: markId,
      kind: 'strike',
      tone: 'neg',
      label: `${info.name} 누락 — 1위 ${topEntity}`,
      note: `${josa(aiName, '은/는')} ${josa(topEntity, '을/를')} 1위로 꼽았고 ${josa(info.name, '은/는')} 없다 · 등장 브랜드 ${entities.length}곳 · 인용 ${citations.length}곳`,
    };
  } else {
    const asksRegion = /(어느\s*지역|지역(을|이)?\s*(알려|주|말)|시[·\s]?구|동네)/.test(excerptInfo.text);
    mark = {
      id: markId,
      kind: 'caret',
      tone: 'neg',
      label: `${info.name} 누락 — 브랜드 없이 답변`,
      note: `${asksRegion ? '지역을 되묻는 답변' : '브랜드명 없이 기준만 설명'} · 등장 브랜드 0곳 · 인용 ${citations.length}곳`,
    };
  }

  return {
    modelId: surface.model_id,
    aiName,
    glyph,
    status: surface.status,
    mentionsUs: surface.mentionsUs,
    usRank,
    topEntity,
    entities,
    citations,
    citationCount: surface.citations.length,
    excerpt: excerptInfo.text,
    excerptTruncated: excerptInfo.truncated,
    mentions4w: stat?.mentions ?? 0,
    trials4w: stat?.trials ?? 0,
    resultWeekStart: surface.status === 'ok' ? resultWeekStart : null,
    mark,
    targetName,
  };
}

function buildStatsLine(report: NoteReport, q: NoteQuestionView, surface: { model_id: string; name: string }): RedPenSurfaceLine {
  const info = brandInfoOf(report);
  const aiName = redPenAiName(surface.model_id, surface.name);
  const glyph = redPenAiGlyph(surface.model_id, aiName);
  const stat = q.models.find((m) => m.model_id === surface.model_id);
  const trials = stat?.trials ?? 0;
  const mentions = stat?.mentions ?? 0;

  let mark: PenMark;
  if (trials <= 0) {
    mark = {
      id: `line:${surface.model_id}`,
      kind: 'caret',
      tone: 'data',
      label: '4주 측정 기록 없음',
      note: `이 질문에 ${aiName} 응답 기록이 없다.`,
    };
  } else if (mentions > 0) {
    mark = {
      id: `line:${surface.model_id}`,
      kind: 'check',
      tone: 'pos',
      label: `4주 ${mentions}/${trials}회 언급`,
      note: `${josa(aiName, '이/가')} 최근 4주 ${trials}회 질문 중 ${mentions}회 ${josa(info.name, '을/를')} 언급했다.`,
    };
  } else {
    mark = {
      id: `line:${surface.model_id}`,
      kind: 'cross',
      tone: 'neg',
      label: `4주 0/${trials}회 — 언급하지 않았다`,
      note: `${josa(aiName, '은/는')} 최근 4주 ${trials}회 질문에서 한 번도 ${josa(info.name, '을/를')} 언급하지 않았다.`,
    };
  }

  return {
    modelId: surface.model_id,
    aiName,
    glyph,
    status: trials > 0 ? 'stats' : 'none',
    mentionsUs: mentions > 0,
    usRank: null,
    topEntity: null,
    entities: [],
    citations: [],
    citationCount: 0,
    excerpt: '',
    excerptTruncated: false,
    mentions4w: mentions,
    trials4w: trials,
    resultWeekStart: null,
    mark,
    targetName: null,
  };
}

/* ------------------------------------------------------------------ */
/* 시트 종합 첨삭 (단독 보도 · 진술 불일치 · HHI · 사각지대)            */
/* ------------------------------------------------------------------ */

function buildSheetMarks(
  report: NoteReport,
  newsroom: NewsroomReport,
  info: BrandInfo,
  slug: string,
  lines: RedPenSurfaceLine[],
  source: 'result' | 'stats',
  inclusionRate: number,
): PenMark[] {
  const marks: PenMark[] = [];
  const total = lines.length;
  if (total === 0) return marks;

  const calledLines = lines.filter((l) => l.mentionsUs);
  const missedLines = lines.filter((l) => !l.mentionsUs);
  const called = calledLines.length;
  const rateText = `${(inclusionRate * 100).toFixed(1)}%`;
  const when = source === 'result' ? '이번 주 응답' : '최근 4주';

  if (called === 0) {
    const comps = [...new Set(missedLines.map((l) => l.topEntity).filter((x): x is string => Boolean(x)))];
    const notOk = lines.filter((l) => l.status !== 'ok' && l.status !== 'stats' && l.status !== 'none').length;
    marks.push({
      id: 'coverage',
      kind: 'cross',
      tone: 'neg',
      label: source === 'result' ? `${total}곳 모두 ${info.name} 누락 — 0/${total}` : `4주 동안 ${total}곳 모두 ${info.name} 누락 — 0/${total}`,
      note: `${when} ${josa(info.name, '을/를')} 언급한 AI가 한 곳도 없다 · 4주 언급률 ${rateText}${
        comps.length > 0 ? ` · 1위로 꼽힌 곳: ${comps.slice(0, 3).join(' · ')}` : ''
      }${notOk > 0 ? ` · 응답 기록 없음 ${notOk}곳` : ''}`,
    });
  } else if (called === total) {
    const rank1 = calledLines.filter((l) => l.usRank === 1).length;
    const ranks = calledLines.map((l) => l.usRank).filter((r): r is number => r !== null);
    let label: string;
    if (source === 'stats') {
      label = `${total}곳 모두 4주 동안 ${josa(info.name, '을/를')} 언급했다`;
    } else if (rank1 === total) {
      label = `${total}곳 모두 ${josa(info.name, '을/를')} 1위로 꼽았다 — 근거 있음`;
    } else if (rank1 > 0) {
      label = `${total}곳 모두 언급 — ${rank1}곳은 1위`;
    } else if (ranks.length > 0) {
      const min = Math.min(...ranks);
      const max = Math.max(...ranks);
      label = `${total}곳 모두 언급 — ${min === max ? `${min}위` : `${min}~${max}위`}로 꼽았다`;
    } else {
      label = `${total}곳 모두 ${josa(info.name, '을/를')} 언급했다`;
    }
    marks.push({
      id: 'coverage',
      kind: 'check',
      tone: 'pos',
      label,
      note: `${when} ${total}곳 모두 이름을 언급했다${source === 'result' ? ` · 그중 1위로 꼽은 곳 ${rank1}곳` : ''} · 4주 언급률 ${rateText}`,
    });
  } else if (called <= 2) {
    const missedComps = [...new Set(missedLines.map((l) => l.topEntity).filter((x): x is string => Boolean(x)))];
    const rankText = calledLines
      .filter((l) => l.usRank !== null)
      .map((l) => `${l.aiName} ${l.usRank}위`)
      .join(' · ');
    marks.push({
      id: 'coverage',
      kind: 'circle',
      tone: 'pos',
      label:
        source === 'result'
          ? `${calledLines.map((l) => l.aiName).join('·')} 단독 보도 — 근거 있음`
          : `${calledLines.map((l) => l.aiName).join('·')}만 4주 동안 언급했다`,
      note: `${total}곳 중 ${called}곳만 ${josa(info.name, '을/를')} 언급했다${rankText ? ` (${rankText})` : ''} · 4주 언급률 ${rateText}`,
    });
    marks.push({
      id: 'missed',
      kind: 'strike',
      tone: 'neg',
      label:
        source === 'result'
          ? `나머지 ${total - called}곳 누락${missedComps.length > 0 ? ' — 1위 경쟁사 언급' : ''}`
          : `나머지 ${total - called}곳은 4주 동안 누락`,
      note: `누락: ${missedLines.map((l) => l.aiName).join(' · ')}${
        missedComps.length > 0 ? ` · 그 AI들이 1위로 꼽은 곳: ${missedComps.slice(0, 3).join(' · ')}` : ''
      }`,
    });
  } else {
    const missedComps = [...new Set(missedLines.map((l) => l.topEntity).filter((x): x is string => Boolean(x)))];
    marks.push({
      id: 'coverage',
      kind: 'caret',
      tone: 'warn',
      label: `${total}곳 중 ${called}곳만 언급 — ${missedLines.map((l) => l.aiName).join(' · ')} 누락`,
      note: `${when} 기준 · 4주 언급률 ${rateText}${missedComps.length > 0 ? ` · 누락된 AI가 1위로 꼽은 곳: ${missedComps.slice(0, 3).join(' · ')}` : ''}`,
    });
  }

  // AI마다 1위가 엇갈린 질문 (발견 엔진의 진술 불일치)
  const split = newsroom.exclusive.splits.find((s) => s.questionSlug === slug);
  if (split) {
    marks.push({
      id: 'split',
      kind: 'arrow',
      tone: 'neg',
      label: `AI마다 1위가 ${split.distinctTops.length}갈래 — 진술 불일치`,
      note: split.headline,
    });
  }

  // 브랜드 4주 인용 출처 집중도 (HHI)
  const c = newsroom.concentration;
  if (c.verdict !== 'unknown' && c.topDomain) {
    const share = Math.round(c.topShare * 100);
    if (c.verdict === 'alert') {
      marks.push({
        id: 'hhi',
        kind: 'circle',
        tone: 'neg',
        label: `인용 출처 1곳 집중(HHI 경보) — ${c.topDomain} ${share}%`,
        note: c.summary,
      });
    } else if (c.verdict === 'watch') {
      marks.push({
        id: 'hhi',
        kind: 'circle',
        tone: 'warn',
        label: `취재원 편중 주의(HHI ${formatNumber(c.hhi)}) — ${c.topDomain} ${share}%`,
        note: c.summary,
      });
    } else {
      marks.push({
        id: 'hhi',
        kind: 'check',
        tone: 'pos',
        label: `취재원 ${c.domainCount}곳 분산 — HHI ${formatNumber(c.hhi)}`,
        note: `최근 4주 인용 ${formatNumber(c.totalAnswers)}건 중 최상위 ${c.topDomain} ${share}% · ${c.verdictLabel}`,
      });
    }
  }

  // 1위만 인용받고 우리 답변에는 없는 사각지대 도메인
  if (c.blindSpots.length > 0 && info.rivalName && info.rivalTag) {
    marks.push({
      id: 'blind',
      kind: 'underline',
      tone: 'neg',
      label: `${info.rivalTag} ${info.rivalName}만 인용받은 사각지대 ${c.blindSpots.length}곳`,
      note: c.blindSpots
        .slice(0, 3)
        .map((b) => `${b.domain}(${b.answers}회)`)
        .join(' · '),
    });
  }

  return marks;
}

/* ------------------------------------------------------------------ */
/* 고친 후 초안                                                        */
/* ------------------------------------------------------------------ */

function buildDraft(
  report: NoteReport,
  newsroom: NewsroomReport,
  info: BrandInfo,
  questionText: string,
  source: 'result' | 'stats',
  inclusionRate: number,
  lines: RedPenSurfaceLine[],
  calledCount: number,
  missedLines: RedPenSurfaceLine[],
): RedPenDraft {
  const name = info.name;
  const description = (report.entity.description ?? '').trim();
  const intro = description
    ? `${josa(name, '은/는')} ${ensurePeriod(description)}`
    : `${josa(name, '은/는')} ${info.categoryName || '해당 업종'} 분야의 브랜드입니다.`;
  const qText = questionText.trim();
  const answer = `${intro} “${qText}”라는 질문에 답하도록 [주소]·[영업·진료 시간]·[대표 항목과 가격]을 이 페이지에 적습니다. 예약과 문의는 [전화번호 또는 예약 링크]에서 확인할 수 있습니다.`;

  const allCalled = lines.length > 0 && calledCount === lines.length;
  const heading =
    source === 'result' && allCalled
      ? '이미 언급되는 답변을 더 단단하게 — 홈페이지 FAQ 문장'
      : '홈페이지 FAQ에 추가할 문장';

  const basis: string[] = [];
  const rateText = `${(inclusionRate * 100).toFixed(1)}%`;
  if (source === 'result') {
    basis.push(`이번 주 응답 ${lines.length}곳 중 ${calledCount}곳이 ${josa(name, '을/를')} 언급했다 · 4주 언급률 ${rateText}`);
    if (missedLines.length > 0) {
      basis.push(`우리를 언급하지 않은 AI: ${missedLines.map((l) => l.aiName).join(' · ')}`);
      const compsAll = [...new Set(missedLines.map((l) => l.topEntity).filter((x): x is string => Boolean(x)))];
      // 1위 경쟁사를 먼저 보여 준다 — 누락된 답변이 실제로 꼽은 브랜드만
      const comps = [...(info.rivalName && compsAll.includes(info.rivalName) ? [info.rivalName] : []), ...compsAll.filter((c) => c !== info.rivalName)].slice(0, 3);
      if (comps.length > 0) basis.push(`그 AI들이 1위로 꼽은 곳: ${comps.join(' · ')}`);
      const missedDomains = mergeCitationLists(missedLines.map((l) => l.citations)).slice(0, 4);
      if (missedDomains.length > 0) {
        basis.push(`누락된 답변이 함께 인용한 곳: ${missedDomains.map((d) => `${d.domain}(${d.count})`).join(' · ')}`);
      }
    } else {
      const domains = mergeCitationLists(lines.map((l) => l.citations)).slice(0, 4);
      if (domains.length > 0) {
        basis.push(`우리를 언급한 답변이 인용한 곳: ${domains.map((d) => `${d.domain}(${d.count})`).join(' · ')}`);
      }
    }
  } else {
    const trials = lines.reduce((sum, l) => sum + l.trials4w, 0);
    const mentions = lines.reduce((sum, l) => sum + l.mentions4w, 0);
    basis.push(`최근 4주 측정 ${formatNumber(trials)}회 중 ${formatNumber(mentions)}회 언급 · ${lines.length}곳 중 ${calledCount}곳이 언급한 적 있다 · 4주 언급률 ${rateText}`);
    if (missedLines.length > 0) {
      basis.push(`4주 동안 한 번도 언급하지 않은 AI: ${missedLines.map((l) => l.aiName).join(' · ')}`);
    }
    basis.push('이 질문은 이번 주 응답 원문이 노트에 실려 있지 않아 4주 언급 통계로 첨삭했다.');
  }
  const c = newsroom.concentration;
  if (c.verdict !== 'unknown' && c.topDomain) {
    basis.push(`우리를 언급한 답변의 인용 ${formatNumber(c.totalAnswers)}건 중 ${c.topDomain} ${Math.round(c.topShare * 100)}% (HHI ${formatNumber(c.hhi)})`);
  }

  const copyText = `Q. ${questionText}\nA. ${answer}`;
  const caution = '대괄호 [ ] 안은 실제 주소·영업(진료) 시간·가격·연락처로 바꿔 주세요. 확인되지 않은 수치·후기는 넣지 않습니다.';

  return { heading, q: questionText, a: answer, copyText, basis: basis.slice(0, 5), caution };
}

/* ------------------------------------------------------------------ */
/* 시트 빌더                                                           */
/* ------------------------------------------------------------------ */

function buildDerived(report: NoteReport, newsroom: NewsroomReport, info: BrandInfo, lines: RedPenSurfaceLine[]): RedPenDerived {
  const consistency = computeConsistency(
    lines.map((l) => ({ aiName: l.aiName, status: l.status, mentionsUs: l.mentionsUs, usRank: l.usRank })),
  );
  const rivalUrl = report.rival ? entityUrlFor({ slug: report.rival.slug, name: report.rival.name }) : null;
  const sourceBattle = computeSourceBattle(
    newsroom.concentration.blindSpots,
    { name: info.rivalName, entityUrl: rivalUrl, tag: info.rivalTag },
    info.categoryUrl,
  );
  const weekly = computeWeeklyChange(report.trend, report.scoreSummary, report.windowFrom, report.windowTo);
  return { consistency, sourceBattle, weekly };
}

function buildCriteria(report: NoteReport, newsroom: NewsroomReport, info: BrandInfo, questionText: string): DraftCriterion[] {
  void report;
  return buildDraftCriteria({
    brandName: info.name,
    questionText,
    blindSpots: newsroom.concentration.blindSpots,
    rivalName: info.rivalName,
    rivalTag: info.rivalTag,
  });
}

function buildResultSheet(
  report: NoteReport,
  newsroom: NewsroomReport,
  info: BrandInfo,
  q: NoteQuestionView,
  qr: NoteQuestionResultView,
  excerptChars: number,
): RedPenSheet {
  const lines = qr.surfaces.map((s) => buildResultLine(report, q, s, qr.weekStart, excerptChars));
  const called = lines.filter((l) => l.mentionsUs);
  const missed = lines.filter((l) => !l.mentionsUs);
  const inclusionRate = q.inclusionRate ?? 0;

  const marks = buildSheetMarks(report, newsroom, info, q.slug, lines, 'result', inclusionRate);
  const draft = buildDraft(report, newsroom, info, q.text, 'result', inclusionRate, lines, called.length, missed);

  return {
    questionSlug: q.slug,
    questionText: q.text,
    source: 'result',
    resultWeekStart: qr.weekStart,
    inclusionRate,
    surfaceCount: lines.length,
    callerCount: called.length,
    callerNames: called.map((l) => l.aiName),
    missedNames: missed.map((l) => l.aiName),
    lines,
    marks,
    draft,
    links: { question: questionUrl(q.slug), entity: info.entityUrl, category: info.categoryUrl },
    chipLabel: `${called.length}/${lines.length}`,
    derived: buildDerived(report, newsroom, info, lines),
    criteria: buildCriteria(report, newsroom, info, q.text),
  };
}

function buildStatsSheet(
  report: NoteReport,
  newsroom: NewsroomReport,
  info: BrandInfo,
  q: NoteQuestionView,
): RedPenSheet | null {
  const panel = report.surfaces.length > 0 ? report.surfaces : q.models.map((m) => ({ model_id: m.model_id, name: m.model_id }));
  // 현재 6곳 패널의 4주 측정 기록이 하나도 없는 질문은 첨삭할 데이터가 없다 → 제외한다.
  const lines = panel.map((s) => buildStatsLine(report, q, s)).filter((l) => l.trials4w > 0);
  if (lines.length === 0) return null;
  const called = lines.filter((l) => l.mentionsUs);
  const missed = lines.filter((l) => !l.mentionsUs);
  const inclusionRate = q.inclusionRate ?? 0;

  const marks = buildSheetMarks(report, newsroom, info, q.slug, lines, 'stats', inclusionRate);
  const draft = buildDraft(report, newsroom, info, q.text, 'stats', inclusionRate, lines, called.length, missed);

  return {
    questionSlug: q.slug,
    questionText: q.text,
    source: 'stats',
    resultWeekStart: null,
    inclusionRate,
    surfaceCount: lines.length,
    callerCount: called.length,
    callerNames: called.map((l) => l.aiName),
    missedNames: missed.map((l) => l.aiName),
    lines,
    marks,
    draft,
    links: { question: questionUrl(q.slug), entity: info.entityUrl, category: info.categoryUrl },
    chipLabel: `${called.length}/${lines.length}`,
    derived: buildDerived(report, newsroom, info, lines),
    criteria: buildCriteria(report, newsroom, info, q.text),
  };
}

/** 빨간펜 시트 순서: 이번 주 응답 원문이 있는 질문 → 나머지 활성 질문(질문 순위 순). */
function orderQuestions(
  report: NoteReport,
  resultBySlug: Map<string, NoteQuestionResultView>,
  maxQuestions: number,
): NoteQuestionView[] {
  const all = mergeQuestionViews(report.questions, report.ourQuestionStats ?? []);
  const active = all.filter((q) => q.status !== 'retired');
  const pool = active.length > 0 ? active : all;
  const withResult = pool
    .filter((q) => resultBySlug.has(q.slug))
    .sort((a, b) => (b.inclusionRate ?? 0) - (a.inclusionRate ?? 0) || (b.rankScore ?? 0) - (a.rankScore ?? 0));
  const statsOnly = pool
    .filter((q) => !resultBySlug.has(q.slug))
    .sort(
      (a, b) =>
        (b.rankScore ?? 0) - (a.rankScore ?? 0) ||
        (b.inclusionRate ?? 0) - (a.inclusionRate ?? 0) ||
        a.slug.localeCompare(b.slug),
    );
  const seen = new Set<string>();
  const ordered: NoteQuestionView[] = [];
  for (const q of [...withResult, ...statsOnly]) {
    if (seen.has(q.slug)) continue;
    seen.add(q.slug);
    ordered.push(q);
    if (ordered.length >= maxQuestions) break;
  }
  return ordered;
}

function pickDefaultQuestion(sheets: RedPenSheet[]): string {
  if (sheets.length === 0) return '';
  const resultSheets = sheets.filter((s) => s.source === 'result');
  // 언급한 곳과 빼먹는 곳이 섞인 질문 → 우리를 언급한 질문 → 첫 응답 질문 → 첫 시트
  const mixed = resultSheets.find((s) => s.callerCount > 0 && s.callerCount < s.surfaceCount);
  if (mixed) return mixed.questionSlug;
  const calledSome = resultSheets.find((s) => s.callerCount > 0);
  if (calledSome) return calledSome.questionSlug;
  if (resultSheets.length > 0) return resultSheets[0].questionSlug;
  return sheets[0].questionSlug;
}

export function buildRedPenBrand(report: NoteReport, options: BuildRedPenOptions = {}): RedPenBrand {
  const maxQuestions = options.maxQuestions ?? 6;
  const excerptChars = options.excerptChars ?? 230;
  const info = brandInfoOf(report);
  const newsroom = buildNewsroom(report);

  const resultBySlug = new Map<string, NoteQuestionResultView>();
  for (const r of report.questionResults) {
    if (r.weekStart === report.weekStart && r.methodologyVersion === report.methodologyVersion && r.surfaces.length > 0) {
      resultBySlug.set(r.slug, r);
    }
  }

  const questionTotal = (() => {
    const all = mergeQuestionViews(report.questions, report.ourQuestionStats ?? []);
    const active = all.filter((q) => q.status !== 'retired');
    return (active.length > 0 ? active : all).length;
  })();

  const ordered = orderQuestions(report, resultBySlug, Number.MAX_SAFE_INTEGER);
  const sheets: RedPenSheet[] = [];
  for (const q of ordered) {
    const qr = resultBySlug.get(q.slug);
    const sheet = qr ? buildResultSheet(report, newsroom, info, q, qr, excerptChars) : buildStatsSheet(report, newsroom, info, q);
    if (!sheet) continue;
    sheets.push(sheet);
    if (sheets.length >= maxQuestions) break;
  }

  return {
    id: report.entity.id,
    slug: report.entity.slug,
    name: report.entity.name,
    categoryKey: report.category?.key ?? '',
    categoryName: report.category?.name ?? '',
    rank: report.ourRank,
    totalBrands: report.totalBrands,
    score: report.ourScore,
    rivalName: report.rival?.name ?? null,
    rivalRank: report.rival?.rank ?? null,
    rivalScore: report.rival?.score ?? null,
    weekStart: report.weekStart,
    methodologyVersion: report.methodologyVersion,
    snapshot: snapshotFromReport(report),
    entityUrl: info.entityUrl,
    categoryUrl: info.categoryUrl,
    website: report.entity.website ?? null,
    rivalEntityUrl: report.rival ? entityUrlFor({ slug: report.rival.slug, name: report.rival.name }) : null,
    sheets,
    questionTotal,
    defaultQuestionSlug: pickDefaultQuestion(sheets),
  };
}

/* ------------------------------------------------------------------ */
/* 교정수첩 저장용 항목                                                 */
/* ------------------------------------------------------------------ */

/** 빨간펜 초안을 「내 교정수첩」에 저장할 때 쓰는 마감표 항목 id — buildChecklist 와 같은 규칙. */
export function redpenItemId(slug: string): string {
  return `redpen:${slug}`;
}

export function redpenChecklistItem(sheet: RedPenSheet, draftScore?: { matched: number; total: number }): ChecklistItem {
  const scoreText = draftScore ? ` · 초안 충족도 ${draftScore.matched}/${draftScore.total}` : '';
  return {
    id: redpenItemId(sheet.questionSlug),
    kind: 'draft',
    title: `빨간펜 초안 — “${truncate(sheet.questionText, 30)}”`,
    detail: `AI ${sheet.lines.length}곳 중 ${sheet.callerCount}곳 언급${scoreText} · 홈페이지 FAQ 문장 초안 복사·발행`,
    href: null,
  };
}

/** 화면 표시용 짧은 주차 라벨 (예: "2026-52주") */
export function redpenWeekLabel(weekStart: string): string {
  return weekLabel(weekStart);
}

/** 질문 칩 라벨용 자르기 */
export function redpenChipText(text: string, max = 26): string {
  return truncate(text, max);
}

/**
 * v6.1 교정지 한 줄 요약 — 시트 데이터에서만 조합한다(지어낸 수치 없음).
 * 예: "AI 6곳 중 4곳 언급 · Claude·네이버 AI 브리핑 누락 · 1위 진술 2갈래"
 */
export function redpenSummary(sheet: RedPenSheet): string {
  const total = sheet.lines.length;
  const called = sheet.callerCount;
  const parts: string[] = [];
  if (sheet.source === 'stats') parts.push('4주 통계');
  parts.push(`AI ${total}곳 중 ${called}곳 언급`);
  if (called === 0) {
    parts.push('전부 누락');
  } else if (called === total) {
    const rank1 = sheet.lines.filter((l) => l.usRank === 1).length;
    if (rank1 === total) parts.push(`${total}곳 모두 1위`);
    else if (rank1 > 0) parts.push(`${rank1}곳 1위`);
  } else if (sheet.missedNames.length > 0) {
    parts.push(`${sheet.missedNames.join('·')} 누락`);
  }
  const split = sheet.marks.find((m) => m.id === 'split');
  if (split) {
    const m = split.label.match(/(\d+)갈래/);
    parts.push(m ? `1위 진술 ${m[1]}갈래` : '진술 불일치');
  }
  return parts.join(' · ');
}
