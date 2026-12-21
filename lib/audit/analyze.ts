import { isQuestionText, parseHtml, type HeadingNode, type PageSignals } from './html';
import { analyzeJsonLd, type JsonLdAnalysis } from './jsonld';
import { coverageSummary, evaluateQuestionCoverage, type QuestionCoverage } from './coverage';

/**
 * URL AI 가독성 진단의 순수 분석기: HTML 문자열 → 메타·구조화 데이터·콘텐츠 구조·로컬 신호 실측 +
 * GenRank 미언급 질문별 커버리지 + 종합 점수(100점). 네트워크를 쓰지 않으므로 단위 테스트로 고정한다.
 */

export interface AuditQuestion {
  slug?: string | null;
  text: string;
}

export interface AuditOptions {
  url?: string | null;
  brand?: string | null;
  category?: string | null;
  questions?: AuditQuestion[];
}

export type CheckStatus = 'pass' | 'warn' | 'fail';
export type CheckGroup = 'meta' | 'schema' | 'structure' | 'signals' | 'coverage';

export interface AuditCheck {
  id: string;
  group: CheckGroup;
  label: string;
  status: CheckStatus;
  detail: string;
  /** 얻은 점수 / 배점 */
  points: number;
  max: number;
}

export interface AuditSubscore {
  id: CheckGroup;
  label: string;
  score: number;
  max: number;
}

export interface AuditAnalysis {
  url: string | null;
  domain: string | null;
  lang: string | null;
  title: string | null;
  metaDescription: string | null;
  canonical: string | null;
  robots: string | null;
  robotsIndexable: boolean;
  og: {
    title: string | null;
    description: string | null;
    image: string | null;
    url: string | null;
    type: string | null;
    siteName: string | null;
    count: number;
  };
  hasViewport: boolean;
  wordCount: number;
  charCount: number;
  excerpt: string;
  headings: {
    h1: number;
    h2: number;
    h3: number;
    h4to6: number;
    questionCount: number;
    questionRatio: number;
    list: HeadingNode[];
  };
  counts: {
    tables: number;
    lists: number;
    listItems: number;
    images: number;
    imagesWithAlt: number;
    links: number;
    details: number;
    paragraphs: number;
  };
  signals: PageSignals;
  hasFaqMarkup: boolean;
  jsonLd: JsonLdAnalysis;
  coverage: QuestionCoverage[];
  coverageSummary: { covered: number; partial: number; missing: number; total: number; avgScore: number };
  checks: AuditCheck[];
  subscores: AuditSubscore[];
  score: number;
  maxScore: number;
  grade: 'A' | 'B' | 'C' | 'D';
  aiSummary: string[];
}

export const GROUP_LABEL: Record<CheckGroup, string> = {
  meta: '기본 메타',
  schema: '구조화 데이터',
  structure: '콘텐츠 구조',
  signals: '로컬 비즈니스 신호',
  coverage: 'GenRank 질문 커버리지',
};

function statusOf(points: number, max: number): CheckStatus {
  if (max <= 0) return 'pass';
  const r = points / max;
  if (r >= 0.999) return 'pass';
  if (r > 0) return 'warn';
  return 'fail';
}

function clip(s: string, n = 70): string {
  const t = s.replace(/\s+/g, ' ').trim();
  return t.length > n ? `${t.slice(0, n - 1)}…` : t;
}

export function analyzePage(html: string, opts: AuditOptions = {}): AuditAnalysis {
  const parsed = parseHtml(html);
  const jsonLd = analyzeJsonLd(parsed.jsonLdBlocks);
  const questions = (opts.questions ?? []).filter((q) => q.text && q.text.trim().length > 0).slice(0, 12);

  const schemaText = [
    ...parsed.jsonLdBlocks,
    ...jsonLd.faqQuestions,
    ...jsonLd.knowsAbout,
    ...jsonLd.mainTypes,
  ].join('\n');

  const pageForCoverage = {
    title: parsed.title,
    headings: parsed.headings,
    text: parsed.text,
    schemaText,
    faqQuestions: jsonLd.faqQuestions,
  };

  const coverage = questions.map((q) => evaluateQuestionCoverage(q, pageForCoverage, { brand: opts.brand, category: opts.category }));
  const covSummary = coverageSummary(coverage);

  const checks: AuditCheck[] = [];
  const add = (id: string, group: CheckGroup, label: string, points: number, max: number, detail: string) => {
    checks.push({ id, group, label, status: statusOf(points, max), detail, points: Number(points.toFixed(2)), max });
  };

  /* ---------- meta (20) ---------- */
  const titleLen = parsed.title ? parsed.title.length : 0;
  if (!parsed.title) add('title', 'meta', 'title 태그', 0, 6, '문서 제목(<title>)이 없습니다.');
  else if (titleLen < 8) add('title', 'meta', 'title 태그', 3, 6, `제목이 너무 짧습니다(${titleLen}자): “${clip(parsed.title)}”`);
  else if (titleLen > 70) add('title', 'meta', 'title 태그', 3, 6, `제목이 깁니다(${titleLen}자, 60자 이하 권장): “${clip(parsed.title)}”`);
  else add('title', 'meta', 'title 태그', 6, 6, `“${clip(parsed.title)}” (${titleLen}자)`);

  const descLen = parsed.metaDescription ? parsed.metaDescription.length : 0;
  if (!parsed.metaDescription) add('description', 'meta', 'meta description', 0, 5, '메타 설명이 없습니다 — AI가 검색 결과에서 먼저 읽는 요약입니다.');
  else if (descLen < 40) add('description', 'meta', 'meta description', 2.5, 5, `설명이 짧습니다(${descLen}자, 50~160자 권장).`);
  else if (descLen > 200) add('description', 'meta', 'meta description', 2.5, 5, `설명이 깁니다(${descLen}자, 50~160자 권장).`);
  else add('description', 'meta', 'meta description', 5, 5, `${descLen}자 — “${clip(parsed.metaDescription, 90)}”`);

  add('canonical', 'meta', 'canonical 링크', parsed.canonical ? 3 : 0, 3, parsed.canonical ? clip(parsed.canonical, 90) : '대표 URL(canonical)이 없습니다.');
  const ogCount = [parsed.og.title, parsed.og.description, parsed.og.image, parsed.og.url, parsed.og.type, parsed.og.siteName].filter(Boolean).length;
  const ogCore = [parsed.og.title, parsed.og.description].filter(Boolean).length;
  add('og', 'meta', 'Open Graph (og:title·og:description)', ogCore === 2 ? 3 : ogCore === 1 ? 1.5 : 0, 3, ogCore === 2 ? `og 태그 ${ogCount}개 감지` : ogCore === 1 ? 'og:title/og:description 중 하나만 있습니다.' : 'og:title·og:description이 없습니다.');

  const robotsLc = (parsed.robots ?? '').toLowerCase();
  const robotsIndexable = !/noindex|none/.test(robotsLc);
  if (!robotsIndexable) add('robots', 'meta', 'robots 색인 허용', 0, 3, `robots=${parsed.robots} — 검색·AI 색인이 막혀 있을 수 있습니다.`);
  else add('robots', 'meta', 'robots 색인 허용', 3, 3, parsed.robots ? `robots=${parsed.robots}` : 'robots 메타 없음 → 기본값(index 허용)');

  /* ---------- schema (25) ---------- */
  if (jsonLd.hasLocalBusiness) {
    add('localbusiness', 'schema', 'LocalBusiness 구조화 데이터', 10, 10, `발견: ${jsonLd.localBusinessType} (JSON-LD ${jsonLd.validBlocks}블록 유효${jsonLd.invalidBlocks > 0 ? `, ${jsonLd.invalidBlocks}블록 오류` : ''})`);
  } else if (jsonLd.hasOrganization) {
    add('localbusiness', 'schema', 'LocalBusiness 구조화 데이터', 5, 10, 'Organization만 있고 LocalBusiness(주소·전화·영업시간)가 없습니다.');
  } else {
    add('localbusiness', 'schema', 'LocalBusiness 구조화 데이터', 0, 10, jsonLd.blocks === 0 ? 'JSON-LD가 없습니다 — AI가 상호·주소·전화를 구조적으로 읽지 못합니다.' : `JSON-LD는 있지만 LocalBusiness가 아닙니다: ${jsonLd.mainTypes.join(', ') || '(@type 없음)'}`);
  }
  const compPts = jsonLd.hasOrganization ? 5 * jsonLd.completeness : 0;
  add(
    'fields',
    'schema',
    '핵심 필드 충족도',
    compPts,
    5,
    jsonLd.hasOrganization
      ? jsonLd.missingFields.length > 0
        ? `빠진 필드: ${jsonLd.missingFields.join(', ')}`
        : 'name·url·address·telephone·openingHours·description·image 모두 있음'
      : 'LocalBusiness/Organization이 없어 평가하지 못했습니다.',
  );
  if (jsonLd.hasFaqPage) {
    add('faqpage', 'schema', 'FAQPage 구조화 데이터', 6, 6, `FAQ ${jsonLd.faqCount}문항이 Question/Answer로 마크업돼 있습니다.`);
  } else if (jsonLd.mainTypes.includes('FAQPage')) {
    add('faqpage', 'schema', 'FAQPage 구조화 데이터', 2, 6, 'FAQPage는 있지만 Question/Answer 항목이 비어 있습니다.');
  } else {
    add('faqpage', 'schema', 'FAQPage 구조화 데이터', 0, 6, 'FAQPage 스키마가 없습니다 — 질문형 답변을 AI가 인용하기 어렵습니다.');
  }
  const extras = [jsonLd.hasWebSite ? 1 : 0, jsonLd.hasBreadcrumb ? 1 : 0, jsonLd.hasLocalBusiness && jsonLd.mainTypes.includes('Organization') ? 1 : 0, jsonLd.fields.find((f) => f.id === 'sameAs')?.present ? 1 : 0].reduce((a, b) => a + b, 0);
  add('schema-extras', 'schema', '보조 스키마(WebSite·Breadcrumb·sameAs)', Math.min(4, extras), 4, extras > 0 ? `감지: ${[jsonLd.hasWebSite ? 'WebSite' : null, jsonLd.hasBreadcrumb ? 'BreadcrumbList' : null, jsonLd.fields.find((f) => f.id === 'sameAs')?.present ? 'sameAs' : null].filter(Boolean).join(' · ')}` : 'WebSite·BreadcrumbList·sameAs 없음');

  /* ---------- structure (15) ---------- */
  if (parsed.wordCount >= 500) add('wordcount', 'structure', '본문 분량', 5, 5, `${parsed.wordCount.toLocaleString('ko-KR')}단어 (500단어 이상)`);
  else if (parsed.wordCount >= 250) add('wordcount', 'structure', '본문 분량', 3.5, 5, `${parsed.wordCount.toLocaleString('ko-KR')}단어 — 500단어 이상 권장`);
  else if (parsed.wordCount >= 80) add('wordcount', 'structure', '본문 분량', 1.5, 5, `${parsed.wordCount.toLocaleString('ko-KR')}단어 — AI가 답을 만들기엔 짧습니다(500단어 권장)`);
  else add('wordcount', 'structure', '본문 분량', 0, 5, `${parsed.wordCount.toLocaleString('ko-KR')}단어 — 본문이 사실상 없습니다.`);

  const h1 = parsed.headingCounts.h1;
  let headingPts = 0;
  if (h1 === 1) headingPts += 2;
  else if (h1 > 1) headingPts += 1;
  const subHeads = parsed.headingCounts.h2 + parsed.headingCounts.h3;
  if (subHeads >= 3) headingPts += 2;
  else if (subHeads >= 1) headingPts += 1;
  add('headings', 'structure', '헤딩 구조(H1~H3)', headingPts, 4, `H1 ${parsed.headingCounts.h1} · H2 ${parsed.headingCounts.h2} · H3 ${parsed.headingCounts.h3}${h1 !== 1 ? ' — H1은 페이지당 1개가 표준입니다.' : ''}`);

  const qCount = parsed.headings.filter((h) => isQuestionText(h.text)).length;
  const qRatio = parsed.headings.length > 0 ? qCount / parsed.headings.length : 0;
  let qPts = 0;
  if (qCount >= 2 || qRatio >= 0.3) qPts = 3;
  else if (qCount >= 1) qPts = 1.5;
  add('question-headings', 'structure', '질문형 헤딩 비율', qPts, 3, `헤딩 ${parsed.headings.length}개 중 질문형 ${qCount}개 (${Math.round(qRatio * 100)}%)`);

  let listPts = 0;
  if (parsed.counts.tables >= 1) listPts = 3;
  else if (parsed.counts.lists >= 2) listPts = 2;
  else if (parsed.counts.lists === 1) listPts = 1.5;
  add('lists-tables', 'structure', '표·목록 구조', listPts, 3, `표 ${parsed.counts.tables}개 · 목록 ${parsed.counts.lists}개 · 항목 ${parsed.counts.listItems}개`);

  /* ---------- signals (15) ---------- */
  add('phone', 'signals', '전화번호 신호', parsed.signals.phones.length > 0 ? 4 : 0, 4, parsed.signals.phones.length > 0 ? parsed.signals.phones.slice(0, 3).join(' · ') : '페이지에서 전화번호를 찾지 못했습니다.');
  add('address', 'signals', '주소 신호', parsed.signals.addresses.length > 0 ? 4 : 0, 4, parsed.signals.addresses.length > 0 ? clip(parsed.signals.addresses[0], 70) : '페이지에서 주소를 찾지 못했습니다.');
  add(
    'hours',
    'signals',
    '영업시간 신호',
    parsed.signals.hours.length > 0 ? 4 : parsed.signals.hasHoursKeyword ? 2 : 0,
    4,
    parsed.signals.hours.length > 0 ? clip(parsed.signals.hours.slice(0, 2).join(' / '), 70) : parsed.signals.hasHoursKeyword ? '영업시간 언급은 있지만 시간 형식이 없습니다.' : '영업시간 정보가 없습니다.',
  );
  add(
    'price',
    'signals',
    '가격 신호',
    parsed.signals.prices.length > 0 ? 3 : parsed.signals.hasPriceKeyword ? 1.5 : 0,
    3,
    parsed.signals.prices.length > 0 ? parsed.signals.prices.slice(0, 4).join(' · ') : parsed.signals.hasPriceKeyword ? '가격 언급은 있지만 구체 금액이 없습니다.' : '가격·요금 정보가 없습니다.',
  );

  /* ---------- coverage (25) ---------- */
  let coverageMax = 0;
  if (coverage.length > 0) {
    coverageMax = 25;
    const pts = (covSummary.avgScore / 100) * 25;
    add(
      'coverage',
      'coverage',
      `GenRank 미언급 질문 커버리지 (${coverage.length}개)`,
      pts,
      25,
      `⭕ ${covSummary.covered} · ⚠️ ${covSummary.partial} · ❌ ${covSummary.missing} — 평균 ${covSummary.avgScore}점`,
    );
  }

  const groups: { id: CheckGroup; label: string; max: number }[] = [
    { id: 'meta', label: GROUP_LABEL.meta, max: 20 },
    { id: 'schema', label: GROUP_LABEL.schema, max: 25 },
    { id: 'structure', label: GROUP_LABEL.structure, max: 15 },
    { id: 'signals', label: GROUP_LABEL.signals, max: 15 },
    ...(coverageMax > 0 ? [{ id: 'coverage' as CheckGroup, label: GROUP_LABEL.coverage, max: coverageMax }] : []),
  ];
  const subscores: AuditSubscore[] = groups.map((g) => {
    const score = checks.filter((c) => c.group === g.id && c.id !== 'coverage').reduce((s, c) => s + c.points, 0) || (g.id === 'coverage' ? checks.find((c) => c.id === 'coverage')?.points ?? 0 : 0);
    return { id: g.id, label: g.label, score: Number(Math.min(g.max, score).toFixed(1)), max: g.max };
  });

  const maxScore = groups.reduce((s, g) => s + g.max, 0);
  const rawScore = subscores.reduce((s, g) => s + g.score, 0);
  const score = Math.max(0, Math.min(100, Math.round(maxScore > 0 ? (rawScore / maxScore) * 100 : 0)));
  const grade: AuditAnalysis['grade'] = score >= 85 ? 'A' : score >= 70 ? 'B' : score >= 55 ? 'C' : 'D';

  const typeLabels = jsonLd.mainTypes.slice(0, 6);
  const aiSummary: string[] = [
    parsed.title ? `제목: “${clip(parsed.title, 60)}” (${titleLen}자)` : '제목: 없음 — AI가 페이지 주제를 바로 잡지 못합니다',
    parsed.metaDescription ? `메타 설명: ${clip(parsed.metaDescription, 80)} (${descLen}자)` : '메타 설명: 없음',
    `robots: ${robotsIndexable ? (parsed.robots ? parsed.robots : '지정 없음(색인 허용)') : `⛔ ${parsed.robots} — 색인 차단`}`,
    jsonLd.blocks > 0
      ? `구조화 데이터: ${typeLabels.length > 0 ? typeLabels.join(' · ') : '없음 (JSON-LD 파싱 실패)'}${jsonLd.hasFaqPage ? ` · FAQ ${jsonLd.faqCount}문항` : ''}`
      : '구조화 데이터: 없음 (JSON-LD 0개)',
    `헤딩: H1 ${parsed.headingCounts.h1} · H2 ${parsed.headingCounts.h2} · H3 ${parsed.headingCounts.h3} (질문형 ${qCount}개, ${Math.round(qRatio * 100)}%)`,
    `본문: ${parsed.wordCount.toLocaleString('ko-KR')}단어 · 표 ${parsed.counts.tables} · 목록 ${parsed.counts.lists} · FAQ 마크업 ${parsed.hasFaqMarkup ? '있음' : '없음'}`,
    `로컬 신호: 전화 ${parsed.signals.phones.length} · 주소 ${parsed.signals.addresses.length} · 영업시간 ${parsed.signals.hours.length} · 가격 ${parsed.signals.prices.length}`,
    coverage.length > 0 ? `미언급 질문 커버리지: ⭕ ${covSummary.covered} · ⚠️ ${covSummary.partial} · ❌ ${covSummary.missing}` : '미언급 질문 커버리지: 질문 컨텍스트 없음',
  ];

  let domain: string | null = null;
  if (opts.url) {
    try {
      domain = new URL(opts.url).hostname;
    } catch {
      domain = null;
    }
  }

  return {
    url: opts.url ?? null,
    domain,
    lang: parsed.lang,
    title: parsed.title,
    metaDescription: parsed.metaDescription,
    canonical: parsed.canonical,
    robots: parsed.robots,
    robotsIndexable,
    og: { ...parsed.og, count: ogCount },
    hasViewport: parsed.hasViewport,
    wordCount: parsed.wordCount,
    charCount: parsed.charCount,
    excerpt: parsed.excerpt,
    headings: {
      h1: parsed.headingCounts.h1,
      h2: parsed.headingCounts.h2,
      h3: parsed.headingCounts.h3,
      h4to6: parsed.headingCounts.h4to6,
      questionCount: qCount,
      questionRatio: Number(qRatio.toFixed(3)),
      list: parsed.headings.slice(0, 16),
    },
    counts: parsed.counts,
    signals: parsed.signals,
    hasFaqMarkup: parsed.hasFaqMarkup,
    jsonLd,
    coverage,
    coverageSummary: covSummary,
    checks,
    subscores,
    score,
    maxScore,
    grade,
    aiSummary,
  };
}
