import { josaSuffix } from '../report/format';
import { analyzePage, type AuditAnalysis, type AuditQuestion, type AuditSubscore } from './analyze';
import type { CoverageVerdict } from './coverage';

/**
 * "After" AI 시뮬레이터 — 진단한 페이지에 AI 취재노트가 맞춤 JSON-LD(LocalBusiness + FAQPage)와
 * FAQ 보강 블록을 넣었을 때를 실제로 재현한다: 보강 HTML을 만들어 같은 분석기를 다시 돌리고
 * 질문별 커버리지·점수 변화를 계산한다. 생성 코드는 복사해 바로 붙여넣을 수 있다.
 */

export interface ReinforcementOptions {
  url?: string | null;
  brand: string;
  category: string;
  questions: AuditQuestion[];
}

export interface FaqItem {
  question: string;
  answer: string;
}

export interface AfterTransition {
  slug: string | null;
  text: string;
  before: CoverageVerdict;
  after: CoverageVerdict;
  scoreBefore: number;
  scoreAfter: number;
}

export interface AfterSummary {
  score: number;
  grade: AuditAnalysis['grade'];
  subscores: AuditSubscore[];
  coverageSummary: AuditAnalysis['coverageSummary'];
  coverage: { slug: string | null; text: string; verdict: CoverageVerdict; score: number }[];
}

export interface AfterProjection {
  jsonLdCode: string;
  faqHtml: string;
  faqItems: FaqItem[];
  placeholders: string[];
  metaSuggestions: { title: string; description: string; canonical: string | null };
  delta: number;
  beforeScore: number;
  afterScore: number;
  transitions: AfterTransition[];
  after: AfterSummary;
  notes: string[];
}

export function subjectTypeForCategory(category: string): string {
  const c = category.replace(/\s+/g, '');
  if (/치과|덴탈|교정/.test(c)) return 'Dentist';
  if (/미용실|헤어|바버|이발/.test(c)) return 'HairSalon';
  if (/네일/.test(c)) return 'NailSalon';
  if (/피부|에스테틱|뷰티|화장품/.test(c)) return 'BeautySalon';
  if (/카페|커피/.test(c)) return 'CafeOrCoffeeShop';
  if (/베이커리|빵|제과|디저트/.test(c)) return 'Bakery';
  if (/식당|음식점|맛집|레스토랑|한식|중식|일식|분식|고기|치킨|피자|패스트푸드/.test(c)) return 'Restaurant';
  if (/약국/.test(c)) return 'Pharmacy';
  if (/부동산/.test(c)) return 'RealEstateAgent';
  if (/학원|교육|과외/.test(c)) return 'EducationalOrganization';
  if (/헬스|피트니스|요가|필라테스|스포츠/.test(c)) return 'ExerciseGym';
  if (/숙박|호텔|펜션|모텔/.test(c)) return 'LodgingBusiness';
  if (/병원|의원|한의원|클리닉|의료/.test(c)) return 'MedicalClinic';
  if (/법무|회계|세무|노무/.test(c)) return 'ProfessionalService';
  if (/반려|동물병원|펫/.test(c)) return 'VeterinaryCare';
  return 'LocalBusiness';
}

function normalizeOpeningHours(raw: string | undefined): string | null {
  if (!raw) return null;
  const m = raw.match(/(\d{1,2}):(\d{2})\s*(?:[-~–]|부터)\s*(\d{1,2}):(\d{2})/);
  if (!m) return null;
  const pad = (v: string) => v.padStart(2, '0');
  const span = `${pad(m[1])}:${m[2]}-${pad(m[3])}:${m[4]}`;
  const day = /평일/.test(raw) ? 'Mo-Fr' : /주말|공휴일/.test(raw) ? 'Sa-Su' : 'Mo-Su';
  return `${day} ${span}`;
}

function trimQuestion(text: string): string {
  return text.replace(/[?？.!\s]+$/u, '').trim();
}

function buildAnswer(question: string, ctx: { brand: string; category: string; analysis: AuditAnalysis }): string {
  const { brand, category, analysis } = ctx;
  const sig = analysis.signals;
  const q = question.toLowerCase();
  const address = sig.addresses[0] ?? null;
  const hours = sig.hours.find((h) => /\d{1,2}:\d{2}/.test(h)) ?? sig.hours[0] ?? null;
  const phone = sig.phones[0] ?? null;
  const prices = sig.prices;

  let core: string;
  let usedAddress = false;
  let usedHours = false;
  let usedPhone = false;

  if (/(어디|위치|주소|오시는|찾아|어느\s*동|근처)/.test(q)) {
    core = address ? `주소는 ${address}입니다.` : '주소는 [도로명 주소]입니다.';
    usedAddress = true;
  } else if (/(영업|운영|진료|접수|상담)\s*시간|몇\s*시|언제\s*(?:열|하|부터)|주말|공휴일|브레이크|연중무휴/.test(q)) {
    core = hours ? `운영시간은 ${hours}입니다.` : '운영시간은 [요일별 운영시간]입니다.';
    usedHours = true;
  } else if (/(가격|비용|요금|진료비|시술비|얼마|견적|할인|메뉴)/.test(q)) {
    core = prices.length > 0 ? `대표 가격은 ${prices.slice(0, 3).join(', ')}입니다.` : '가격·메뉴는 [항목별 가격]입니다.';
  } else if (/(예약|문의|전화|상담\s*신청|접수)/.test(q)) {
    core = phone ? `예약·문의는 ${phone}로 받습니다.` : '예약·문의는 [대표 전화번호]로 받습니다.';
    usedPhone = true;
  } else {
    core = `${category} 분야에서 [핵심 강점 2~3가지]를 제공합니다. [실제 항목·가격·이용 방법을 2~3문장으로 적어 주세요.]`;
  }

  const facts: string[] = [];
  if (address && !usedAddress) facts.push(`주소 ${address}`);
  if (hours && !usedHours) facts.push(`운영시간 ${hours}`);
  if (phone && !usedPhone) facts.push(`전화 ${phone}`);
  const tail = facts.length > 0 ? ` ${facts.join(' · ')}.` : '';

  // 질문 문장을 그대로 살려 FAQ 답변이 질문 주제어를 포함하도록 한다(AI가 질문↔답변을 매칭하기 쉽다).
  return `${trimQuestion(question)} — ${brand}${josaSuffix(brand, '은/는')} ${core}${tail}`;
}

function escapeHtml(s: string): string {
  return s
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function buildJsonLd(ctx: {
  url: string | null;
  brand: string;
  category: string;
  analysis: AuditAnalysis;
  faqItems: FaqItem[];
  questions: AuditQuestion[];
}): Record<string, unknown> {
  const { url, brand, category, analysis, faqItems } = ctx;
  const subtype = subjectTypeForCategory(category);
  const sig = analysis.signals;
  const base = url && /^https?:\/\//i.test(url) ? url.split('#')[0] : null;

  const address = sig.addresses[0] ?? null;
  const localityMatch = address?.match(/^\s*((?:서울|부산|대구|인천|광주|대전|울산|세종|경기|강원|충북|충남|전북|전남|경북|경남|제주)[가-힣]*\s?(?:[가-힣]+(?:시|군|구)\s?){1,2})/);
  const hours = normalizeOpeningHours(sig.hours.find((h) => /\d{1,2}:\d{2}/.test(h)) ?? sig.hours[0]);
  const telephone = sig.phones[0] ?? null;

  const localBusiness: Record<string, unknown> = {
    '@type': subtype === 'LocalBusiness' ? 'LocalBusiness' : ['LocalBusiness', subtype],
    '@id': `${base ?? ''}#business`,
    name: brand,
    url: base ?? '[공식 홈페이지 URL]',
    description: analysis.metaDescription ?? `${category} · ${brand} 공식 정보`,
    address: {
      '@type': 'PostalAddress',
      streetAddress: address ?? '[도로명 주소]',
      addressLocality: localityMatch ? localityMatch[1].trim() : '[시·군·구]',
      addressCountry: 'KR',
    },
    telephone: telephone ?? '[대표 전화번호]',
    openingHours: hours ?? '[Mo-Sa 10:00-19:00]',
    priceRange: sig.prices.length > 0 ? sig.prices.slice(0, 3).join(' / ') : '[가격대]',
    image: analysis.og.image ?? '[대표 이미지 URL]',
    areaServed: '대한민국',
    knowsAbout: [...new Set(ctx.questions.map((q) => q.text))].slice(0, 8),
  };
  if (/^https?:\/\//i.test(analysis.og.image ?? '')) localBusiness.image = analysis.og.image;

  const faqPage = {
    '@type': 'FAQPage',
    '@id': `${base ?? ''}#faq`,
    mainEntity: faqItems.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: { '@type': 'Answer', text: item.answer },
    })),
  };

  return { '@context': 'https://schema.org', '@graph': [localBusiness, faqPage] };
}

function buildFaqHtml(items: FaqItem[]): string {
  const rows = items
    .map(
      (item) => `  <div itemscope itemprop="mainEntity" itemtype="https://schema.org/Question">
    <h3 itemprop="name">Q. ${escapeHtml(item.question)}</h3>
    <div itemscope itemprop="acceptedAnswer" itemtype="https://schema.org/Answer">
      <p itemprop="text">${escapeHtml(item.answer)}</p>
    </div>
  </div>`,
    )
    .join('\n');
  return `<section itemscope itemtype="https://schema.org/FAQPage" aria-labelledby="faq-title">
  <h2 id="faq-title">자주 묻는 질문</h2>
${rows}
</section>`;
}

function injectBeforeBodyEnd(html: string, block: string): string {
  const idx = html.toLowerCase().lastIndexOf('</body>');
  if (idx >= 0) return `${html.slice(0, idx)}\n${block}\n${html.slice(idx)}`;
  return `${html}\n${block}\n`;
}

/** 보강 코드(JSON-LD + FAQ HTML)를 원본 HTML의 </body> 직전에 넣은 HTML을 반환한다(시뮬레이션용). */
export function applyReinforcement(html: string, jsonLdCode: string, faqHtml: string): string {
  return injectBeforeBodyEnd(html, `${jsonLdCode}\n${faqHtml}`);
}

export function buildReinforcement(html: string, analysis: AuditAnalysis, opts: ReinforcementOptions): AfterProjection {
  const { url = null, brand, category, questions } = opts;
  const picked = questions.filter((q) => q.text && q.text.trim().length > 0).slice(0, 6);

  const faqItems: FaqItem[] = picked.map((q) => ({
    question: q.text.trim(),
    answer: buildAnswer(q.text.trim(), { brand, category, analysis }),
  }));

  const jsonLdObject = buildJsonLd({ url, brand, category, analysis, faqItems, questions: picked });
  const jsonLdJson = JSON.stringify(jsonLdObject, null, 2);
  const jsonLdCode = `<script type="application/ld+json">\n${jsonLdJson}\n</script>`;
  const faqHtml = buildFaqHtml(faqItems);

  const block = `${jsonLdCode}\n${faqHtml}`;
  const augmented = injectBeforeBodyEnd(html, block);
  const afterAnalysis = analyzePage(augmented, {
    url,
    brand,
    category,
    questions: picked.map((q) => ({ slug: q.slug ?? null, text: q.text })),
  });

  const beforeBySlug = new Map(analysis.coverage.map((c) => [c.slug ?? c.text, c]));
  const transitions: AfterTransition[] = afterAnalysis.coverage.map((a) => {
    const before = beforeBySlug.get(a.slug ?? a.text) ?? analysis.coverage.find((c) => c.text === a.text);
    return {
      slug: a.slug,
      text: a.text,
      before: before?.verdict ?? 'missing',
      after: a.verdict,
      scoreBefore: before?.score ?? 0,
      scoreAfter: a.score,
    };
  });

  const placeholderMatches = [...new Set([...(jsonLdJson.match(/\[[^\]\n]{1,40}\]/g) ?? []), ...(faqHtml.match(/\[[^\]\n]{1,40}\]/g) ?? [])])];

  const titleSuggestion = analysis.title && analysis.title.length >= 8 && analysis.title.length <= 55
    ? analysis.title
    : `${brand} ${category} — [지역] [핵심 강점] | 공식 홈페이지`;
  const descSuggestion =
    analysis.metaDescription && analysis.metaDescription.length >= 50 && analysis.metaDescription.length <= 160
      ? analysis.metaDescription
      : `${brand}${josaSuffix(brand, '은/는')} [지역]의 ${category}입니다. [대표 항목·가격·영업시간·예약 방법을 한 문장으로 적어 주세요].`.slice(0, 158);

  const notes: string[] = [
    '시뮬레이션은 보강 코드를 실제로 페이지에 넣은 HTML을 같은 분석기로 다시 돌린 결과입니다(예상치).',
    '[대괄호] 항목은 실제 정보로 바꾼 뒤 게시하세요 — 지어낸 주소·전화·가격은 AI가 사실로 굳혀 버립니다.',
    'FAQPage 스키마는 화면에 보이는 FAQ 내용과 정확히 같아야 검색 가이드라인을 충족합니다.',
  ];

  return {
    jsonLdCode,
    faqHtml,
    faqItems,
    placeholders: placeholderMatches,
    metaSuggestions: { title: titleSuggestion, description: descSuggestion, canonical: url && /^https?:\/\//i.test(url) ? url.split('#')[0] : null },
    delta: afterAnalysis.score - analysis.score,
    beforeScore: analysis.score,
    afterScore: afterAnalysis.score,
    transitions,
    after: {
      score: afterAnalysis.score,
      grade: afterAnalysis.grade,
      subscores: afterAnalysis.subscores,
      coverageSummary: afterAnalysis.coverageSummary,
      coverage: afterAnalysis.coverage.map((c) => ({ slug: c.slug, text: c.text, verdict: c.verdict, score: c.score })),
    },
    notes,
  };
}
