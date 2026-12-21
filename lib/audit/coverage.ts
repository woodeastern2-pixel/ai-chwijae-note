import type { HeadingNode } from './html';

/**
 * GenRank 미언급 질문(gap question) × 실제 페이지 교차 검증.
 *
 * 질문 문장에서 한국어 조사·수사·추천 표현을 걷어낸 키워드 씨앗을 뽑고, 그 씨앗이
 * 페이지의 제목·헤딩·본문·JSON-LD에 얼마나 등장하는지로 질문별 ⭕/⚠️/❌ 커버리지를 판정한다.
 * 브랜드명·업종명처럼 어느 페이지에나 있는 단어는 가중치를 낮춰 "겉핥기 커버"를 막는다.
 */

export type CoverageVerdict = 'covered' | 'partial' | 'missing';

export interface CoveragePage {
  title: string | null;
  headings: HeadingNode[];
  text: string;
  /** JSON-LD 원문 + FAQ 질문 + knowsAbout 등을 합친 스키마 텍스트 */
  schemaText: string;
  faqQuestions: string[];
}

export interface CoverageKeyword {
  term: string;
  stem: string;
  weight: number;
  inTitle: boolean;
  inHeadings: boolean;
  inBody: boolean;
  inSchema: boolean;
}

export interface QuestionCoverage {
  slug: string | null;
  text: string;
  verdict: CoverageVerdict;
  score: number;
  bodyRatio: number;
  headingRatio: number;
  schemaRatio: number;
  headingHit: boolean;
  schemaHit: boolean;
  questionMatch: boolean;
  keywords: CoverageKeyword[];
  foundTerms: string[];
  missingTerms: string[];
  advice: string;
}

export const VERDICT_ICON: Record<CoverageVerdict, string> = { covered: '⭕', partial: '⚠️', missing: '❌' };
export const VERDICT_LABEL: Record<CoverageVerdict, string> = { covered: '커버됨', partial: '부분 커버', missing: '미커버' };

// Particle suffixes sorted longest-first so "으로부터" is stripped before "로".
const PARTICLES = [
  '으로부터',
  '에서부터',
  '에게서는',
  '께서는',
  '에서는',
  '으로는',
  '이라는',
  '이라고',
  '이지만',
  '하지만',
  '인가요',
  '일까요',
  '할까요',
  '되나요',
  '있나요',
  '하나요',
  '드나요',
  '이에요',
  '이예요',
  '에게',
  '한테',
  '에서',
  '으로',
  '까지',
  '부터',
  '보다',
  '처럼',
  '같이',
  '하고',
  '이랑',
  '이나',
  '이며',
  '이고',
  '이다',
  '이요',
  '라도',
  '라서',
  '라면',
  '라는',
  '인지',
  '던가',
  '든지',
  '든가',
  '마다',
  '조차',
  '마저',
  '대로',
  '밖에',
  '커녕',
  '은',
  '는',
  '이',
  '가',
  '을',
  '를',
  '의',
  '에',
  '와',
  '과',
  '도',
  '로',
  '만',
  '랑',
  '나',
  '요',
  '아',
  '야',
  '께',
].sort((a, b) => b.length - a.length);

const STOPWORDS = new Set<string>([
  '잘하는',
  '잘하는곳',
  '잘하는데',
  '추천',
  '추천해',
  '추천해줘',
  '추천해주세요',
  '추천해요',
  '추천좀',
  '알려줘',
  '알려주세요',
  '해주세요',
  '어디',
  '어디야',
  '어디에',
  '어디가',
  '어디서',
  '뭐',
  '뭐가',
  '무엇',
  '어떤',
  '어떻게',
  '왜',
  '언제',
  '얼마',
  '얼마나',
  '좋은',
  '좋은가',
  '좋은가요',
  '좋을까',
  '좋은지',
  '곳',
  '곳은',
  '곳이',
  '곳을',
  '곳좀',
  '중',
  '중에',
  '중에서',
  '제일',
  '가장',
  '좀',
  '더',
  '수',
  '있는',
  '있는지',
  '하는',
  '하는곳',
  '하는게',
  '하는데',
  '건가요',
  '인가요',
  '줘',
  '해줘',
  '해',
  '및',
  '또는',
  '그리고',
  'vs',
  '대',
  '위해',
  '위한',
  '가면',
  '갈만한',
  '갈',
  '만한',
  '봐',
  '싶어',
  '있어',
  '없나요',
  '가요',
  '오나요',
  '비교',
  '싶습니다',
  '있습니다',
  '합니다',
  '입니다',
  '좀요',
  '어느',
  '어느곳',
  '가능한',
  '가능한가요',
  '가능',
  '추천하는',
  '유명한',
  '괜찮은',
  '나은',
  '최고',
  '최고의',
  '베스트',
  '순위',
]);

export function stripTrailingParticles(word: string): string {
  let cur = word;
  for (let pass = 0; pass < 2; pass += 1) {
    let changed = false;
    for (const p of PARTICLES) {
      if (cur.length - p.length >= 2 && cur.endsWith(p)) {
        cur = cur.slice(0, cur.length - p.length);
        changed = true;
        break;
      }
    }
    if (!changed) break;
  }
  return cur;
}

export function compactText(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^0-9a-z가-힣]+/g, '')
    .trim();
}

export interface KeywordSeed {
  term: string;
  stem: string;
  weight: number;
}

/**
 * 질문 문장 → 키워드 씨앗. 브랜드명·업종명에 포함된 단어는 가중치를 낮춘다(0.15).
 */
export function extractKeywords(question: string, opts: { brand?: string | null; category?: string | null } = {}): KeywordSeed[] {
  const brandCompact = compactText(opts.brand ?? '');
  const categoryCompact = compactText(opts.category ?? '');
  const categoryTokens = new Set(
    (opts.category ?? '')
      .split(/\s+/)
      .map((t) => compactText(stripTrailingParticles(t)))
      .filter((t) => t.length >= 1),
  );

  const rawTokens = question
    .replace(/[?？!！.,，、"'“”‘’()\[\]{}<>·:/\\~\-_]/g, ' ')
    .split(/\s+/)
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean);

  const seen = new Set<string>();
  const out: KeywordSeed[] = [];
  for (const raw of rawTokens) {
    const bare = stripTrailingParticles(raw);
    if (!bare || bare.length < 2) continue;
    if (STOPWORDS.has(raw) || STOPWORDS.has(bare)) continue;
    if (STOPWORDS.has(stripTrailingParticles(bare))) continue;
    if (seen.has(bare)) continue;
    seen.add(bare);

    const compact = compactText(bare);
    if (!compact) continue;
    let weight = 1;
    if (brandCompact && (brandCompact.includes(compact) || compact.includes(brandCompact))) weight = 0.1;
    else if (
      (categoryCompact && (categoryCompact.includes(compact) || compact.includes(categoryCompact))) ||
      categoryTokens.has(compact)
    )
      weight = 0.15;
    out.push({ term: raw, stem: bare, weight });
  }
  // If every token was filtered out, fall back to the longest noun-looking token.
  if (out.length === 0) {
    const fallback = rawTokens.filter((t) => t.length >= 2).sort((a, b) => b.length - a.length)[0];
    if (fallback) out.push({ term: fallback, stem: stripTrailingParticles(fallback) || fallback, weight: 1 });
  }
  return out;
}

export function evaluateQuestionCoverage(
  question: { slug?: string | null; text: string },
  page: CoveragePage,
  opts: { brand?: string | null; category?: string | null } = {},
): QuestionCoverage {
  const titleLc = (page.title ?? '').toLowerCase();
  const headingsLc = page.headings.map((h) => h.text).join(' \n ').toLowerCase();
  const bodyLc = page.text.toLowerCase();
  const schemaLc = page.schemaText.toLowerCase();
  const faqCompact = page.faqQuestions.map(compactText).join('|');
  const questionCompact = compactText(question.text);

  const seeds = extractKeywords(question.text, opts);
  const keywords: CoverageKeyword[] = seeds.map((s) => ({
    term: s.term,
    stem: s.stem,
    weight: s.weight,
    inTitle: titleLc.includes(s.stem),
    inHeadings: headingsLc.includes(s.stem),
    inBody: bodyLc.includes(s.stem),
    inSchema: schemaLc.includes(s.stem),
  }));

  const totalW = keywords.reduce((sum, k) => sum + k.weight, 0) || 1;
  const bodyW = keywords.filter((k) => k.inBody).reduce((sum, k) => sum + k.weight, 0);
  const headingW = keywords.filter((k) => k.inHeadings).reduce((sum, k) => sum + k.weight, 0);
  const schemaW = keywords.filter((k) => k.inSchema).reduce((sum, k) => sum + k.weight, 0);

  const bodyRatio = bodyW / totalW;
  const headingRatio = headingW / totalW;
  const schemaRatio = schemaW / totalW;

  // Exact question (spaces/punctuation removed) in body text or FAQ schema.
  const bodyCompact = compactText(page.text);
  const questionMatch =
    Boolean(questionCompact) &&
    (faqCompact.includes(questionCompact) || bodyCompact.includes(questionCompact) || compactText(schemaLc).includes(questionCompact));

  const headingHit = keywords.some((k) => k.inHeadings && k.weight >= 1) || headingRatio >= 0.3;
  const schemaHit = keywords.some((k) => k.inSchema && k.weight >= 1) || schemaRatio >= 0.3;

  let verdict: CoverageVerdict;
  if (bodyRatio >= 0.65 && (headingHit || schemaHit || questionMatch)) verdict = 'covered';
  else if (bodyRatio >= 0.3 || headingRatio >= 0.3 || schemaRatio >= 0.3 || questionMatch) verdict = 'partial';
  else verdict = 'missing';

  const score = Math.round(
    100 *
      Math.min(
        1,
        0.6 * bodyRatio + 0.15 * Math.min(1, headingRatio * 2) + 0.15 * Math.min(1, schemaRatio * 2) + 0.1 * (questionMatch ? 1 : 0),
      ),
  );

  const foundTerms = keywords.filter((k) => k.inBody || k.inHeadings || k.inSchema).map((k) => k.stem);
  const missingTerms = keywords.filter((k) => !k.inBody && !k.inHeadings && !k.inSchema).map((k) => k.stem);

  let advice: string;
  if (verdict === 'covered') {
    advice = schemaHit
      ? '이미 본문·구조화 데이터에서 다루고 있습니다 — FAQPage 답변을 최신 사실로 유지하세요.'
      : '본문에서 다루고 있습니다 — 같은 질문을 FAQPage JSON-LD의 Question으로 고정하면 인용되기 쉬워집니다.';
  } else if (verdict === 'partial') {
    const miss = missingTerms.slice(0, 3).join('·');
    advice = miss
      ? `본문에 “${miss}”${miss.endsWith('과') || miss.endsWith('와') ? '' : '이/가'} 빠져 있습니다. 이 질문을 그대로 <h2>·FAQ 질문으로 올리고 2~3문장 사실 답변을 붙이세요.`
      : '주제는 스치지만 질문·헤딩·FAQ로 명시되지 않았습니다. 질문 문장을 헤딩/FAQ로 그대로 넣으세요.';
  } else {
    advice = '이 질문은 페이지에 사실상 없습니다. 질문을 <h2>/FAQ 제목으로 그대로 쓰고, 가격·위치·시간 같은 사실로 2~3문장 답하세요.';
  }

  return {
    slug: question.slug ?? null,
    text: question.text,
    verdict,
    score,
    bodyRatio: Number(bodyRatio.toFixed(3)),
    headingRatio: Number(headingRatio.toFixed(3)),
    schemaRatio: Number(schemaRatio.toFixed(3)),
    headingHit,
    schemaHit,
    questionMatch,
    keywords,
    foundTerms,
    missingTerms,
    advice,
  };
}

export function coverageSummary(items: QuestionCoverage[]): { covered: number; partial: number; missing: number; total: number; avgScore: number } {
  const covered = items.filter((i) => i.verdict === 'covered').length;
  const partial = items.filter((i) => i.verdict === 'partial').length;
  const missing = items.filter((i) => i.verdict === 'missing').length;
  const avgScore = items.length > 0 ? Math.round(items.reduce((s, i) => s + i.score, 0) / items.length) : 0;
  return { covered, partial, missing, total: items.length, avgScore };
}
