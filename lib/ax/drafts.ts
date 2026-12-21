import { typeExample, typeLabel } from '../genrank/labels';
import { josa, josaSuffix, truncate } from '../report/format';
import type { ActionCard } from '../report/rules';
import type { AxContext } from './context';

/**
 * Deterministic AX draft generators. They combine the note's real GenRank numbers
 * (missing source types, rival domains, uncited questions, AI coverage) into
 * ready-to-edit Korean artifacts — no API key, no network, same input → same text.
 */

export type DraftFormat = 'blog' | 'faq' | 'jsonld' | 'checklist';

export type DraftTarget = { kind: 'card'; id: string } | { kind: 'question'; slug: string };

export interface DraftResult {
  target: DraftTarget;
  format: DraftFormat;
  filename: string;
  title: string;
  text: string;
}

export const DRAFT_FORMATS: { id: DraftFormat; icon: string; label: string; hint: string }[] = [
  { id: 'blog', icon: '📝', label: '네이버 블로그 초안', hint: '제목 후보·본문·해시태그' },
  { id: 'faq', icon: '❓', label: '공식 FAQ 텍스트', hint: '홈페이지 Q&A 4~5개' },
  { id: 'jsonld', icon: '🧩', label: 'JSON-LD 스키마', hint: 'LocalBusiness + FAQPage' },
  { id: 'checklist', icon: '✅', label: 'AI 검색 최적화 체크리스트', hint: '이번 주 실행 항목' },
];

interface Resolved {
  label: string;
  card: ActionCard | null;
  question: { slug: string; text: string; inclusionRate: number; missedSurfaces: string[] } | null;
  types: string[];
  rivalDomains: { domain: string; answers: number }[];
  focusDomains: string[];
  missedSurfaceNames: string[];
  missedSurfaceDomains: { domain: string; responses: number }[];
  primaryQuestion: string;
  otherQuestions: string[];
}

function questionList(ctx: AxContext, primary: string): string[] {
  const seen = new Set<string>([primary]);
  const out: string[] = [];
  for (const q of [...ctx.questions, ...ctx.missedQuestions]) {
    if (out.length >= 4) break;
    if (seen.has(q.text)) continue;
    seen.add(q.text);
    out.push(q.text);
  }
  return out;
}

function domainsForType(ctx: AxContext, type: string): { domain: string; answers: number }[] {
  const rival = ctx.rivalDomainsByType.find((t) => t.type === type)?.domains ?? [];
  if (rival.length > 0) return rival.slice(0, 4);
  const cat = ctx.topDomainsByType.find((t) => t.type === type)?.domains ?? [];
  return cat.map((d) => ({ domain: d.domain, answers: d.responses }));
}

function resolveTarget(ctx: AxContext, target: DraftTarget): Resolved {
  let card: ActionCard | null = null;
  let question: Resolved['question'] = null;
  let label = '';
  let primaryQuestion = '';
  let types: string[] = [];
  let focusDomains: string[] = [];
  let missedSurfaceNames: string[] = [];
  let missedSurfaceDomains: { domain: string; responses: number }[] = [];

  if (target.kind === 'question') {
    const foundQuestion = ctx.questions.find((q) => q.slug === target.slug) ?? ctx.missedQuestions.find((q) => q.slug === target.slug) ?? null;
    if (foundQuestion) {
      const missed = (foundQuestion as { missedSurfaces?: string[] }).missedSurfaces;
      question = {
        slug: foundQuestion.slug,
        text: foundQuestion.text,
        inclusionRate: foundQuestion.inclusionRate,
        missedSurfaces: Array.isArray(missed) ? missed : [],
      };
    }
    label = question ? `질문 "${truncate(question.text, 30)}"` : '질문 공략';
    primaryQuestion = question?.text ?? ctx.missedQuestions[0]?.text ?? ctx.questions[0]?.text ?? `${ctx.category.name} 추천`;
    missedSurfaceNames = question?.missedSurfaces ?? [];
    types = ctx.missingTypes.slice(0, 2);
  } else {
    card = ctx.actions.find((a) => a.id === target.id) ?? null;
    const kind = card?.kind ?? target.id;
    label = card?.title ?? 'AI 처방';
    if (kind === 'source-gap') {
      types = ctx.missingTypes.filter((t) => (card ? card.title.includes(typeLabel(t)) : true)).slice(0, 2);
      if (types.length === 0) types = ctx.missingTypes.slice(0, 2);
      focusDomains = types.flatMap((t) => domainsForType(ctx, t).slice(0, 3).map((d) => d.domain));
    } else if (kind === 'start-register') {
      const top = ctx.topDomainsByType.find((t) => t.type !== 'other') ?? ctx.topDomainsByType[0];
      types = top ? [top.type] : [];
    } else if (kind === 'start-page' || kind === 'channel') {
      const picked = [...ctx.categoryTopDomains, ...ctx.ourTopDomains.map((d) => ({ domain: d.domain, type: d.type }))].find((d) =>
        card ? card.title.includes(d.domain) : false,
      );
      if (picked) {
        types = [picked.type];
        focusDomains = [picked.domain];
      } else {
        const top = ctx.categoryTopDomains[0];
        if (top) {
          types = [top.type];
          focusDomains = [top.domain];
        }
      }
    } else {
      types = ctx.missingTypes.slice(0, 2);
      focusDomains = ctx.topDomainsByType.slice(0, 2).flatMap((t) => t.domains.slice(0, 1).map((d) => d.domain));
    }
    if (kind === 'start-question') {
      const quoted = card?.title.match(/"([^"]+)"/)?.[1];
      primaryQuestion = quoted ?? ctx.missedQuestions[0]?.text ?? ctx.questions[0]?.text ?? `${ctx.category.name} 추천`;
    } else {
      primaryQuestion =
        ctx.questions.find((q) => q.inclusionRate > 0)?.text ?? ctx.questions[0]?.text ?? ctx.missedQuestions[0]?.text ?? `${ctx.category.name} 추천`;
    }
    missedSurfaceNames = ctx.missedSurfaces.map((s) => s.name);
    missedSurfaceDomains = ctx.missedSurfaces.flatMap((s) => s.topDomains).slice(0, 4);
  }

  if (focusDomains.length === 0) {
    focusDomains = types.flatMap((t) => domainsForType(ctx, t).slice(0, 3).map((d) => d.domain)).slice(0, 6);
  }
  const rivalDomains = types.flatMap((t) => domainsForType(ctx, t).map((d) => ({ ...d, domain: d.domain }))).slice(0, 8);
  // de-dupe domains across types while keeping order
  const seen = new Set<string>();
  const uniqueFocus = focusDomains.filter((d) => (seen.has(d) ? false : (seen.add(d), true)));
  const seenRival = new Set<string>();
  const uniqueRival = rivalDomains.filter((d) => (seenRival.has(d.domain) ? false : (seenRival.add(d.domain), true)));

  return {
    label,
    card,
    question,
    types,
    rivalDomains: uniqueRival,
    focusDomains: uniqueFocus,
    missedSurfaceNames,
    missedSurfaceDomains,
    primaryQuestion,
    otherQuestions: questionList(ctx, primaryQuestion),
  };
}

function rivalTag(ctx: AxContext): string {
  if (!ctx.rival) return '경쟁 브랜드';
  return ctx.rival.rank === 1 ? '1위' : `${ctx.rival.rank}위`;
}

function typeContextLines(ctx: AxContext, r: Resolved): string[] {
  const lines: string[] = [];
  for (const t of r.types) {
    const rivalCount = ctx.rivalTypeTotals[t] ?? 0;
    const ourCount = ctx.ourTypeTotals[t] ?? 0;
    const domains = domainsForType(ctx, t)
      .slice(0, 3)
      .map((d) => (d.answers > 0 ? `${d.domain}(${d.answers}회)` : d.domain))
      .join(', ');
    if (ctx.rival && rivalCount > 0) {
      lines.push(
        `- ${rivalTag(ctx)} ${josa(ctx.rival.name, '을/를')} 부른 답변은 '${typeLabel(t)}'(${typeExample(t)}) 유형 출처를 ${rivalCount}회 인용했습니다. 예: ${domains || '기록 없음'}`,
      );
      lines.push(`- ${josa(ctx.brand.name, '을/를')} 부른 답변에서 이 유형 출처는 ${ourCount}회였습니다.`);
    } else {
      lines.push(`- 이 업종(${ctx.category.name}) 답변은 '${typeLabel(t)}'(${typeExample(t)}) 유형 출처를 가장 많이 읽습니다. 예: ${domains || '기록 없음'}`);
    }
  }
  return lines;
}

function categoryTopLine(ctx: AxContext): string {
  const top = ctx.categoryTopDomains[0];
  if (!top) return '- 이번 주 업종 인용 출처 데이터는 아직 없습니다.';
  return `- 이번 주 ${ctx.category.name} 답변에서 가장 많이 인용된 사이트: ${top.domain} (${typeLabel(top.type)}, ${top.responses}건 · ${top.questions}개 질문)`;
}

function footer(ctx: AxContext): string {
  return `\n\n———\n※ 이 초안은 GenRank.com ${ctx.weekLabel} (${ctx.weekStart}) 에디션 · Methodology ${ctx.methodologyVersion} 데이터를 자동 조합한 가설입니다. [대괄호] 항목을 실제 정보로 바꾸고 사실 여부를 확인한 뒤 발행하세요.`;
}

function blogDraft(ctx: AxContext, r: Resolved): string {
  const q = r.primaryQuestion;
  const qClean = q.replace(/[?？]+$/g, '').trim();
  const typeLabels = r.types.map(typeLabel).join('·');
  const faqQs = r.otherQuestions.slice(0, 3);
  const topDomains = ctx.categoryTopDomains.slice(0, 3).map((d) => `${d.domain}(${d.responses}건)`).join(', ');
  const sections: string[] = [];

  sections.push(`제목 후보 (하나를 골라 주세요)`);
  sections.push(`1) "${qClean}" — ${ctx.brand.name} ${ctx.category.name} 공식 가이드`);
  sections.push(`2) ${ctx.category.name} "${qClean}" | AI가 인용한 출처로 정리한 ${ctx.brand.name}의 답`);
  sections.push(
    `3) ${ctx.rival ? `${josa(ctx.rival.name, '이/가')} 인용받는 이유, ` : ''}${josa(ctx.brand.name, '이/가')} 이번 주 채우는 ${typeLabels || '출처'} 정보`,
  );

  sections.push(`\n———\n`);
  sections.push(`안녕하세요, ${ctx.brand.name}입니다.`);
  sections.push(
    `"${q}"를 찾는 분들께 정확한 정보를 드리기 위해, GenRank.com ${ctx.weekLabel} 데이터(최근 4주)로 AI가 어떤 페이지를 근거로 답을 만드는지 정리했습니다.`,
  );

  sections.push(`\n## 1. AI는 이 질문에 어디를 읽었나`);
  sections.push(categoryTopLine(ctx));
  sections.push(...typeContextLines(ctx, r));
  if (r.focusDomains.length > 0) {
    sections.push(`- 이번 주 먼저 챙겨 볼 곳: ${r.focusDomains.join(', ')}`);
  }
  if (r.missedSurfaceNames.length > 0) {
    sections.push(`- ${josa(r.missedSurfaceNames.join('·'), '은/는')} 아직 ${josa(ctx.brand.name, '을/를')} 부르지 않았습니다. 이 AI들이 많이 읽는 곳: ${r.missedSurfaceDomains.map((d) => d.domain).join(', ') || '기록 없음'}`);
  }

  sections.push(`\n## 2. ${ctx.brand.name} 기본 정보 (발행 전 실제 값으로 채워 주세요)`);
  sections.push(`- 상호: ${ctx.brand.name}`);
  sections.push(`- 업종: ${ctx.category.name}`);
  sections.push(`- 웹사이트: ${ctx.brand.website ?? '[공식 홈페이지 URL]'}`);
  sections.push(`- 주소·영업시간: [실제 주소와 영업시간]`);
  sections.push(`- 대표 항목·가격: [실제 메뉴·진료 항목과 가격]`);
  sections.push(`- 예약·주차: [예약 방법, 주차 가능 여부]`);

  sections.push(`\n## 3. "${q}"에 대한 ${ctx.brand.name}의 답`);
  if (r.card?.action) {
    sections.push(r.card.action);
  } else {
    sections.push(`${josa(ctx.brand.name, '은/는')} ${ctx.category.name} 분야에서 [핵심 강점 2~3가지를 실제 사실로 적어 주세요].`);
  }
  sections.push(`- 이런 분께 좋습니다: [예: 첫 방문 고객, 가족 단위 방문 등 실제 대상]`);
  sections.push(`- 다른 곳과 다른 점: [실제 차별점]`);
  sections.push(`- 이용 방법: [전화·온라인 예약·방문 절차]`);

  sections.push(`\n## 4. 자주 묻는 질문`);
  sections.push(`Q. ${q}`);
  sections.push(`A. [${ctx.brand.name}의 실제 답변을 2~3문장으로 적어 주세요.]`);
  for (const fq of faqQs) {
    sections.push(`Q. ${fq}`);
    sections.push(`A. [실제 답변]`);
  }

  sections.push(`\n## 5. 참고한 근거`);
  sections.push(`- GenRank.com ${ctx.weekLabel} (${ctx.weekStart} 에디션) · Methodology ${ctx.methodologyVersion}`);
  if (topDomains) sections.push(`- 이 업종에서 많이 인용된 사이트: ${topDomains}`);
  sections.push(`- 이 글은 AI 검색에서 ${josa(ctx.brand.name, '이/가')} 근거로 인용되기 쉽도록 사실 정보를 한곳에 정리한 것입니다.`);

  const hashtags = [ctx.brand.name, ctx.category.name, ...r.types.map(typeLabel), 'AI검색최적화']
    .map((t) => `#${t.replace(/\s+/g, '')}`)
    .join(' ');
  sections.push(`\n${hashtags}`);

  sections.push(`\n\n[발행 전 확인]`);
  sections.push(`1. [대괄호] 항목을 실제 정보로 바꿨나요?`);
  const shortQuestion = truncate(qClean, 20);
  sections.push(`2. 제목에 "${ctx.brand.name}"${josaSuffix(ctx.brand.name, '와/과')} "${shortQuestion}"${josaSuffix(shortQuestion, '이/가')} 들어갔나요?`);
  sections.push(`3. 네이버 블로그에 발행한 뒤 홈페이지·네이버 플레이스 정보와 같은 내용인가요?`);

  return sections.join('\n') + footer(ctx);
}

function faqDraft(ctx: AxContext, r: Resolved): string {
  const q = r.primaryQuestion;
  const lines: string[] = [];
  lines.push(`[${ctx.brand.name} 공식 홈페이지 FAQ 초안]`);
  lines.push(`아래 문장을 실제 정보로 바꾼 뒤 FAQ 페이지에 게시하고, 같은 내용을 JSON-LD(FAQPage)로도 넣어 주세요.`);
  lines.push('');
  lines.push(`Q1. ${q}`);
  lines.push(
    `A1. ${josa(ctx.brand.name, '은/는')} ${ctx.category.name} [지역/분야]에서 [실제 강점]을 제공하는 곳입니다. [질문에 대한 사실 중심 답변 2~3문장 — 가격·항목·절차를 구체 숫자로].`,
  );
  lines.push('');
  lines.push(`Q2. ${josa(ctx.brand.name, '은/는')} 어디에 있고 언제 운영하나요?`);
  lines.push(`A2. 주소는 [실제 주소], 영업시간은 [요일별 시간], 주차는 [가능/불가/방법]입니다.`);
  lines.push('');
  lines.push(`Q3. ${ctx.brand.name}의 대표 항목과 가격은 어떻게 되나요?`);
  lines.push(`A3. [대표 항목 3~4개와 가격 또는 가격대를 표로 정리해 주세요.]`);
  lines.push('');
  lines.push(`Q4. 예약은 어떻게 하나요?`);
  lines.push(`A4. [전화 번호·온라인 예약 링크·당일 예약 가능 여부]로 예약할 수 있습니다.`);
  if (r.otherQuestions[0]) {
    lines.push('');
    lines.push(`Q5. ${r.otherQuestions[0]}`);
    lines.push(`A5. [실제 답변 — ${ctx.brand.name}에 해당하는 사실만 적어 주세요.]`);
  }
  lines.push('');
  lines.push(`[참고한 GenRank.com 데이터 · ${ctx.weekLabel}]`);
  for (const line of typeContextLines(ctx, r)) lines.push(line);
  if (r.focusDomains.length > 0) lines.push(`- 함께 점검할 인용처: ${r.focusDomains.join(', ')}`);
  return lines.join('\n') + footer(ctx);
}

function jsonLdDraft(ctx: AxContext, r: Resolved): string {
  const site = ctx.brand.website ?? '[공식 홈페이지 URL]';
  const faqQuestions = [r.primaryQuestion, ...r.otherQuestions].slice(0, 4);
  const faqText = (q: string) =>
    q === r.primaryQuestion
      ? `[${ctx.brand.name}의 실제 답변으로 채워 주세요] ${r.card?.action ?? ''}`.trim()
      : `[${ctx.brand.name}의 실제 답변으로 채워 주세요]`;
  const schema = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'LocalBusiness',
        '@id': `${site}#organization`,
        name: ctx.brand.name,
        url: site,
        description: `${ctx.category.name} · ${ctx.brand.name} 공식 정보`,
        areaServed: '대한민국',
        knowsAbout: [r.primaryQuestion, ...ctx.questions.slice(0, 4).map((q) => q.text)],
        subjectOf: r.focusDomains.length > 0 ? r.focusDomains.slice(0, 5).map((d) => ({ '@type': 'WebSite', name: d })) : undefined,
      },
      {
        '@type': 'FAQPage',
        '@id': `${site}#faq`,
        mainEntity: faqQuestions.map((q) => ({
          '@type': 'Question',
          name: q,
          acceptedAnswer: { '@type': 'Answer', text: faqText(q) },
        })),
      },
    ],
  };
  const header = `<!-- ${ctx.brand.name} · GenRank.com ${ctx.weekLabel} 기준 AI 검색 최적화용 구조화 데이터 초안 -->\n<!-- [대괄호] 값을 실제 정보로 바꾼 뒤 <head> 또는 본문에 <script type="application/ld+json">으로 넣으세요. -->\n`;
  return header + JSON.stringify(schema, null, 2) + footer(ctx);
}

function checklistDraft(ctx: AxContext, r: Resolved): string {
  const lines: string[] = [];
  lines.push(`[${ctx.brand.name} AI 검색 최적화 체크리스트 · ${ctx.weekLabel} (${ctx.weekStart})]`);
  lines.push(`대상 처방: ${r.label}`);
  lines.push('');
  lines.push('이번 주부터 (AI가 근거로 읽는 페이지 채우기)');
  let n = 1;
  for (const t of r.types) {
    const domains = domainsForType(ctx, t).slice(0, 4).map((d) => d.domain).join(', ');
    const rivalCount = ctx.rivalTypeTotals[t] ?? 0;
    const ourCount = ctx.ourTypeTotals[t] ?? 0;
    const gapText = ctx.rival && rivalCount > 0 ? ` (${rivalTag(ctx)} ${ctx.rival.name} ${rivalCount}회 vs 우리 ${ourCount}회)` : '';
    lines.push(`☐ ${n++}. ${typeLabel(t)} 유형 정리${gapText}`);
    lines.push(`   → ${domains || '[해당 유형 사이트]'}에 ${ctx.brand.name} 정보(주소·항목·가격·영업시간·후기)가 최신인지 확인하고, 없다면 등록·수정 요청`);
  }
  for (const d of r.focusDomains.slice(0, 3)) {
    lines.push(`☐ ${n++}. ${d}에 ${ctx.brand.name} 이름·주소·대표 항목이 일관되게 표기돼 있는지 점검`);
  }
  lines.push(`☐ ${n++}. "${truncate(r.primaryQuestion, 40)}" 질문에 답하는 네이버 블로그 글 발행 (제목에 "${ctx.brand.name}" 포함)`);
  lines.push(`☐ ${n++}. 공식 홈페이지·네이버 플레이스·카카오맵에 가격·영업시간·위치 최신화`);
  lines.push(`☐ ${n++}. FAQ 페이지 게시 + FAQPage JSON-LD 적용 후 리치 결과 테스트로 오류 확인`);
  if (r.missedSurfaceNames.length > 0) {
    lines.push(`☐ ${n++}. ${josa(r.missedSurfaceNames.join('·'), '이/가')} 많이 읽는 곳(${r.missedSurfaceDomains.map((d) => d.domain).join(', ') || '인용 상위 사이트'})에 우리 정보 보강`);
  }
  lines.push(`☐ ${n++}. 발행 2주 뒤 GenRank.com 새 에디션에서 ${ctx.brand.name} 언급률·순위 재확인`);
  lines.push('');
  lines.push('이번 주 하지 않기');
  lines.push('☐ 확인되지 않은 수치·과장 표현·허위 후기 쓰지 않기');
  lines.push('☐ 커뮤니티 규칙을 어기는 홍보성 글 도배하지 않기');
  return lines.join('\n') + footer(ctx);
}

export function targetLabel(ctx: AxContext, target: DraftTarget): string {
  if (target.kind === 'card') {
    return ctx.actions.find((a) => a.id === target.id)?.title ?? 'AI 처방';
  }
  const q = ctx.questions.find((x) => x.slug === target.slug) ?? ctx.missedQuestions.find((x) => x.slug === target.slug);
  return q ? `질문 "${truncate(q.text, 32)}"` : '질문 공략';
}

export function generateDraft(ctx: AxContext, target: DraftTarget, format: DraftFormat): DraftResult {
  const r = resolveTarget(ctx, target);
  const baseName = target.kind === 'card' ? target.id : target.slug;
  const safe = `${ctx.brand.name}-${baseName}`.replace(/[^\p{L}\p{N}_-]+/gu, '-').slice(0, 60);
  const ext = format === 'jsonld' ? 'jsonld' : format === 'checklist' ? 'md' : 'txt';
  let text: string;
  switch (format) {
    case 'faq':
      text = faqDraft(ctx, r);
      break;
    case 'jsonld':
      text = jsonLdDraft(ctx, r);
      break;
    case 'checklist':
      text = checklistDraft(ctx, r);
      break;
    case 'blog':
    default:
      text = blogDraft(ctx, r);
      break;
  }
  return {
    target,
    format,
    filename: `${safe}-${format}.${ext}`,
    title: r.label,
    text,
  };
}

/** A copy-paste prompt the user can give to any AI chat to get a tailored version. */
export function buildPrompt(ctx: AxContext, target: DraftTarget): string {
  const r = resolveTarget(ctx, target);
  const lines: string[] = [];
  lines.push(`너는 한국 소상공인 '${ctx.brand.name}'의 AI 검색 가시성(AEO/GEO)을 돕는 콘텐츠 전략가다.`);
  lines.push(`아래 GenRank.com ${ctx.weekLabel} (${ctx.weekStart} 에디션, Methodology ${ctx.methodologyVersion}) 데이터를 근거로 실행 자료를 만들어 줘.`);
  lines.push('');
  lines.push('[브랜드]');
  lines.push(`- 이름: ${ctx.brand.name}`);
  lines.push(`- 업종: ${ctx.category.name}`);
  lines.push(`- 웹사이트: ${ctx.brand.website ?? '[미입력]'}`);
  lines.push(`- 현재 순위: ${ctx.category.name} ${ctx.rank ?? '—'}위 / ${ctx.totalBrands ?? '—'}곳 · 점수 ${ctx.score ?? '—'}`);
  if (ctx.rival) lines.push(`- 비교 브랜드: ${rivalTag(ctx)} ${ctx.rival.name} (${ctx.rival.score}점)`);
  lines.push('');
  lines.push('[이번 주 처방]');
  lines.push(`- ${r.label}`);
  if (r.card) {
    for (const o of r.card.observation) lines.push(`- 관찰: ${o}`);
    lines.push(`- 추천 행동: ${r.card.action}`);
    for (const d of r.card.actionDetail ?? []) lines.push(`- 세부: ${d}`);
  }
  lines.push('');
  lines.push('[부족한 출처 유형과 1위가 인용된 곳]');
  if (r.types.length === 0) lines.push('- 기록 없음');
  for (const t of r.types) {
    const domains = domainsForType(ctx, t).slice(0, 4).map((d) => `${d.domain}(${d.answers}회)`).join(', ');
    lines.push(`- ${typeLabel(t)}: ${domains || '기록 없음'}`);
  }
  lines.push('');
  lines.push('[질문]');
  lines.push(`- 이번에 공략할 질문: "${r.primaryQuestion}"`);
  for (const q of r.otherQuestions) lines.push(`- 함께 다룰 질문: "${q}"`);
  if (r.missedSurfaceNames.length > 0) lines.push(`- 우리를 부르지 않은 AI: ${r.missedSurfaceNames.join(', ')}`);
  lines.push('');
  lines.push('[요청 산출물]');
  lines.push('1. 네이버 블로그 글: 제목 후보 3개 + 본문(1,200자 이상, 소제목 4개, FAQ 3개) + 해시태그 8개');
  lines.push('2. 공식 홈페이지 FAQ 5개 (질문/답변)');
  lines.push('3. FAQPage + LocalBusiness JSON-LD (유효한 JSON)');
  lines.push('4. 이번 주 실행 체크리스트 8개');
  lines.push('');
  lines.push('[규칙]');
  lines.push('- 확인되지 않은 수치·과장·허위 후기는 쓰지 말고, 실제 정보가 필요한 자리는 [대괄호]로 남겨라.');
  lines.push('- 한국어로, 고객이 읽는 자연스러운 문장으로 써라.');
  lines.push('- 첫 문단에서 질문에 바로 답하고, AI가 인용하기 좋은 사실(가격·위치·시간·항목)을 구체적으로 적어라.');
  return lines.join('\n');
}
