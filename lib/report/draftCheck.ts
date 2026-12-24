import { escapeRegExp } from './format';

/**
 * AI 취재노트 v7 — 「고친 초안」 실시간 빨간펜 재첨삭 (X → O).
 *
 * 사용자가 고친 초안을 직접 고치면, GenRank.com 실제 데이터에서 뽑은 5개 기준을 즉시 다시 채점한다.
 *   1. 브랜드명            — GenRank.com 브랜드 페이지의 공식 이름
 *   2. 핵심 기준어 ①       — AI가 실제로 받은 질문 원문에서 뽑은 기준어
 *   3. 핵심 기준어 ②       — 같은 질문 원문의 두 번째 기준어
 *   4. 경쟁사만 인용한 출처 — 1위(경쟁사) 답변에만 인용되고 우리 답변에는 없는 도메인(GenRank 4주 인용)
 *   5. 자리표시자 실제 값   — 자동 초안의 [주소]·[가격]·[연락처] 대괄호를 실제 정보로 바꿨는지
 *
 * 채점 규칙(거짓 충족 방지):
 *   - 질문을 그대로 따옴표로 옮겨 적은 부분(“…”)은 답변으로 치지 않는다. (예: “가격”이 질문 안에 있을 뿐인데 충족 처리하지 않음)
 *   - 대괄호 [ ] 안은 아직 비어 있는 자리라 단어가 들어 있어도 충족으로 세지 않는다.
 * 모두 순수 함수 — 같은 입력이면 서버·브라우저가 같은 결과를 낸다.
 */

export type DraftCriterionKind = 'brand' | 'keyword' | 'source' | 'fill';

export interface DraftCriterion {
  id: string;
  kind: DraftCriterionKind;
  /** 짧은 기준 이름 (예: "브랜드명") */
  label: string;
  /** 화면에 보여 줄 대표 대상 (예: "유디치과", "네트워크", "goodhosrank.com") */
  target: string;
  /** 이 기준을 충족하는 문자열 목록 — source는 상위 도메인 3곳 */
  alternatives: string[];
  /** 왜 이 기준인지 — GenRank 실제 데이터 근거 한 줄 */
  hint: string;
}

export interface DraftCriterionResult extends DraftCriterion {
  matched: boolean;
}

export interface DraftEvaluation {
  matched: number;
  total: number;
  items: DraftCriterionResult[];
  /** 아직 남은 대괄호 자리표시자 (예: ["[주소]", "[대표 항목과 가격]"]) */
  placeholders: string[];
  /** 화면 표시용 "2/5" */
  scoreText: string;
  /** 기준이 모두 실제 데이터에서 나왔음을 알리는 한 줄 */
  basisNote: string;
}

/** 질문 문장에서 핵심 기준어를 뽑는다 — 조사·서술어를 떼고 구체적인 단어부터 최대 2개. */
const STOP_WORDS = new Set([
  '브랜드',
  '브랜드는',
  '추천',
  '추천해',
  '알려줘',
  '어디야',
  '어디',
  '어떤',
  '어느',
  '곳',
  '중에',
  '중',
  '잘하는',
  '있는',
  '유명한',
  '가장',
  '좋은',
  '대한',
  '그리고',
  '또는',
  '제일',
  '좀',
  '뭐가',
  '있어',
  '있나요',
  '인가요',
  '일까',
  '한',
  '그',
  '이',
  '저',
  '및',
  '때',
  '거',
  '것',
]);

const TRAILING_PARTICLES = [
  '에서는',
  '으로는',
  '으로',
  '에서',
  '에게',
  '까지',
  '부터',
  '하고',
  '에는',
  '에도',
  '와는',
  '과는',
  '이나',
  '의',
  '은',
  '는',
  '이',
  '가',
  '을',
  '를',
  '에',
  '로',
  '와',
  '과',
  '도',
  '만',
  '나',
  '요',
];

function stripParticle(token: string): string {
  let t = token.trim();
  // 서술어 꼬리(합리적인·맛있는 등)를 기준어 줄기로 다듬는다.
  if (t.endsWith('적인') && t.length > 2) t = `${t.slice(0, -2)}적`;
  if (t.endsWith('있는') && t.length > 2) t = t.slice(0, -2);
  for (const p of TRAILING_PARTICLES) {
    if (t.length > p.length + 1 && t.endsWith(p)) {
      // "치과"의 '과'처럼 단어 안의 글자는 떼지 않는다 — 앞 글자가 2자 이상 남을 때만.
      t = t.slice(0, -p.length);
      break;
    }
  }
  return t;
}

export function extractQuestionKeywords(question: string, limit = 2): string[] {
  const rawTokens = question
    .replace(/[?？!！.,·"“”'‘’()\[\]{}<>《》]/g, ' ')
    .split(/\s+/)
    .map((t) => t.trim())
    .filter(Boolean);

  const seen = new Set<string>();
  const candidates: { word: string; index: number }[] = [];
  rawTokens.forEach((raw, index) => {
    if (STOP_WORDS.has(raw)) return;
    let word = stripParticle(raw);
    if (word.length < 2) return;
    if (STOP_WORDS.has(word)) return;
    if (/^[0-9]+$/.test(word)) return;
    if (seen.has(word)) return;
    seen.add(word);
    candidates.push({ word, index });
  });

  // 긴 단어(더 구체적인 기준어) 우선, 길이가 같으면 질문에 먼저 나온 순서.
  return candidates
    .sort((a, b) => b.word.length - a.word.length || a.index - b.index)
    .slice(0, limit)
    .map((c) => c.word);
}

export interface DraftCriterionInput {
  brandName: string;
  questionText: string;
  /** 1위(경쟁사)만 인용받고 우리 답변에는 없는 도메인 — GenRank 4주 인용 */
  blindSpots: { domain: string; answers?: number; type?: string }[];
  rivalName?: string | null;
  rivalTag?: string | null;
}

export function buildDraftCriteria(input: DraftCriterionInput): DraftCriterion[] {
  const criteria: DraftCriterion[] = [];
  const brandName = input.brandName.trim();
  const keywords = extractQuestionKeywords(input.questionText, 2);

  criteria.push({
    id: 'brand',
    kind: 'brand',
    label: '브랜드명',
    target: brandName,
    alternatives: [brandName],
    hint: 'GenRank.com 브랜드 페이지의 공식 이름',
  });

  keywords.forEach((kw, i) => {
    criteria.push({
      id: `keyword:${i}`,
      kind: 'keyword',
      label: `핵심 기준어 ${i === 0 ? '①' : '②'}`,
      target: kw,
      alternatives: [kw],
      hint: 'AI가 실제로 받은 질문 원문에서 뽑은 기준어',
    });
  });

  const domains = (input.blindSpots ?? [])
    .filter((b) => b.domain)
    .sort((a, b) => (b.answers ?? 0) - (a.answers ?? 0) || a.domain.localeCompare(b.domain))
    .slice(0, 3)
    .map((b) => b.domain);
  if (domains.length > 0) {
    const rivalTag = input.rivalTag ?? '1위';
    const rivalName = input.rivalName ? ` ${input.rivalName}` : '';
    criteria.push({
      id: 'source',
      kind: 'source',
      label: '경쟁사만 인용한 출처',
      target: domains[0],
      alternatives: domains,
      hint: `${rivalTag}${rivalName} 답변에만 인용된 도메인 — GenRank 4주 인용`,
    });
  }

  criteria.push({
    id: 'fill',
    kind: 'fill',
    label: '자리표시자 실제 값',
    target: '[주소]·[가격]·[연락처]',
    alternatives: [],
    hint: '자동 초안의 [대괄호] 자리를 실제 정보로 바꾸기',
  });

  return criteria;
}

/** 질문을 그대로 옮겨 적은 따옴표 부분(“…”)을 지운다 — 답변으로 치지 않는다. */
function stripQuotedQuestion(text: string, questionText: string): string {
  const q = questionText.trim();
  if (!q) return text;
  const escaped = escapeRegExp(q);
  return text.replace(new RegExp(`[“"']\\s*${escaped}\\s*[”"']`, 'g'), ' ');
}

function stripPlaceholders(text: string): string {
  return text.replace(/\[[^\]]*\]/g, ' ');
}

function norm(value: string): string {
  return value.toLowerCase().replace(/\s+/g, '');
}

export function remainingPlaceholders(text: string): string[] {
  return text.match(/\[[^\]]+\]/g) ?? [];
}

/**
 * 고친 초안 텍스트를 기준 5개로 채점한다.
 * @param text 사용자가 편집 중인 초안 본문
 * @param criteria buildDraftCriteria 로 만든 기준
 * @param questionText 질문 원문(따옴표로 옮겨 적은 질문을 답변으로 세지 않기 위해)
 */
export function evaluateDraft(text: string, criteria: DraftCriterion[], questionText: string): DraftEvaluation {
  const body = stripPlaceholders(stripQuotedQuestion(text ?? '', questionText));
  const bodyNorm = norm(body);
  const placeholders = remainingPlaceholders(text ?? '');

  const items: DraftCriterionResult[] = criteria.map((c) => {
    let matched: boolean;
    if (c.kind === 'fill') {
      matched = text.trim().length >= 10 && placeholders.length === 0;
    } else {
      matched = c.alternatives.some((alt) => {
        const n = norm(alt);
        return n.length > 0 && bodyNorm.includes(n);
      });
    }
    return { ...c, matched };
  });

  const matched = items.filter((i) => i.matched).length;
  const total = items.length;
  return {
    matched,
    total,
    items,
    placeholders,
    scoreText: `${matched}/${total}`,
    basisNote: '채점 기준은 모두 GenRank.com 실제 데이터(질문 원문·1위 경쟁사 인용 출처·브랜드 이름)에서 뽑았습니다.',
  };
}
