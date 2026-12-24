import { surfaceLabel, typeExample, typeLabel } from '../genrank/labels';
import { formatScore, josa, pct, shortDate, truncate } from './format';

/**
 * Pure, deterministic rule engine for the "이번 주 고칠 페이지 3장" action cards.
 * Every card separates an observed fact (GenRank API numbers) from a recommended action (a hypothesis).
 */

export interface RuleSurface {
  model_id: string;
  name: string;
  weight: number;
}

export interface RuleCell {
  model_id: string;
  trials: number;
  mentions: number;
}

export interface RuleSource {
  domain: string;
  type: string;
  answers: number;
  questions: number;
  surfaces: number;
}

export interface RuleUrl {
  url: string;
  title: string | null;
  responses: number;
}

export interface RuleDomain {
  domain: string;
  type: string;
  responses: number;
  questions: number;
  models: number;
  urls: RuleUrl[];
  by_model: { model_id: string; responses: number; questions: number; answers: number }[];
}

export interface RuleType {
  type: string;
  by_model: { model_id: string; responses: number; questions: number; answers: number }[];
}

export interface RuleQuestion {
  slug: string;
  text: string;
  inclusionRate?: number;
  meanRank?: number | null;
  rankScore?: number;
  signals?: { naver_pc: number; naver_mobile: number; google: number } | null;
  models?: { model_id: string; trials: number; mentions: number; mean_rank: number | null }[];
}

export interface RuleQuestionResult {
  slug: string;
  text: string;
  surfaces: {
    model_id: string;
    name: string;
    weight: number;
    mentionsUs: boolean;
    usRank: number | null;
    citations: { domain: string; type: string | null; title: string | null; url: string }[];
  }[];
}

export interface RuleCitationShape {
  weekStart: string | null;
  answers: { model_id: string; asked: number; answers: number; cited_answers: number }[];
  types: RuleType[];
  domains: RuleDomain[];
}

export interface RuleInput {
  entity: { id: string; name: string; slug: string; website?: string | null };
  category: { key: string; name: string };
  weekStart: string;
  windowFrom?: string;
  windowTo?: string;
  ourRank: number | null;
  ourScore: number | null;
  totalBrands: number | null;
  /** The brand we compare against: #1 (or #2 when we are #1). In the zero-mention state, the category #1. */
  rival: { id: string; name: string; rank: number; score: number } | null;
  ourSources: RuleSource[];
  rivalSources: RuleSource[];
  citations: RuleCitationShape | null;
  surfaces: RuleSurface[];
  ourCells: RuleCell[];
  rivalCells: RuleCell[] | null;
  questions: RuleQuestion[];
  questionResults: RuleQuestionResult[];
  trend: { week_start: string; rank: number; total: number }[];
  hasCategoryMentions: boolean;
}

export interface ActionCard {
  id: string;
  kind: string;
  badge: string;
  title: string;
  observation: string[];
  action: string;
  actionDetail?: string[];
  evidence: string;
  links?: { label: string; url: string }[];
}

interface Candidate {
  priority: number;
  group: string;
  card: ActionCard;
}

/* ---------- small helpers ---------- */

export function sumBy<T>(items: T[], get: (item: T) => number): number {
  return items.reduce((total, item) => total + get(item), 0);
}

export function typeTotals(sources: { type: string; answers: number }[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const s of sources) out[s.type] = (out[s.type] ?? 0) + s.answers;
  return out;
}

export function citationTypeResponses(types: RuleType[]): { type: string; responses: number; share: number }[] {
  const rows = types.map((t) => ({ type: t.type, responses: sumBy(t.by_model, (m) => m.responses) }));
  const total = sumBy(rows, (r) => r.responses);
  return rows
    .map((r) => ({ ...r, share: pct(r.responses, total) }))
    .sort((a, b) => b.responses - a.responses);
}

function topDomainsForSurface(domains: RuleDomain[], modelId: string, n = 3) {
  return domains
    .map((d) => {
      const row = d.by_model.find((m) => m.model_id === modelId);
      return { domain: d.domain, type: d.type, responses: row?.responses ?? 0 };
    })
    .filter((d) => d.responses > 0)
    .sort((a, b) => b.responses - a.responses)
    .slice(0, n);
}

function topTypesForSurface(types: RuleType[], modelId: string, n = 2) {
  return types
    .map((t) => {
      const row = t.by_model.find((m) => m.model_id === modelId);
      return { type: t.type, responses: row?.responses ?? 0 };
    })
    .filter((t) => t.responses > 0)
    .sort((a, b) => b.responses - a.responses)
    .slice(0, n);
}

function rivalLabel(rival: { rank: number } | null): string {
  if (!rival) return '경쟁 브랜드';
  return rival.rank === 1 ? '1위' : `${rival.rank}위`;
}

function surfaceName(input: RuleInput, modelId: string): string {
  const s = input.surfaces.find((x) => x.model_id === modelId);
  return surfaceLabel(modelId, s?.name);
}

/* ---------- mention-state rules ---------- */

function ruleSourceGap(input: RuleInput): Candidate | null {
  if (!input.rival || input.ourSources.length === 0 || input.rivalSources.length === 0) return null;
  const ours = typeTotals(input.ourSources);
  const rivals = typeTotals(input.rivalSources);
  const gaps = Object.keys(rivals)
    .filter((t) => t !== 'other' && (rivals[t] ?? 0) > 0 && (ours[t] ?? 0) === 0)
    .sort((a, b) => rivals[b] - rivals[a])
    .slice(0, 2);
  if (gaps.length === 0) return null;

  const observation: string[] = [];
  const actionDetail: string[] = [];
  for (const t of gaps) {
    const rivalDomains = input.rivalSources
      .filter((s) => s.type === t)
      .sort((a, b) => b.answers - a.answers)
      .slice(0, 3)
      .map((s) => s.domain);
    observation.push(
      `${rivalLabel(input.rival)} ${josa(input.rival.name, '을/를')} 언급한 답변은 '${typeLabel(t)}' 유형 출처(예: ${rivalDomains.join(', ')})를 ${rivals[t]}회 인용했습니다.`,
    );
    observation.push(`${josa(input.entity.name, '을/를')} 언급한 답변에서는 이 유형 출처가 0회였습니다.`);
    actionDetail.push(
      `${typeLabel(t)}(${typeExample(t)}) — 1위가 인용된 곳: ${input.rivalSources
        .filter((s) => s.type === t)
        .sort((a, b) => b.answers - a.answers)
        .slice(0, 5)
        .map((s) => s.domain)
        .join(', ')}`,
    );
  }
  const labels = gaps.map(typeLabel);
  return {
    priority: 100,
    group: 'source-gap',
    card: {
      id: 'source-gap',
      kind: 'source-gap',
      badge: '출처 공백',
      title: `1위에게 있고 우리에겐 없는 출처 유형: ${labels.join(' · ')}`,
      observation,
      action: `${labels.join('·')} 유형 사이트에 우리 가게 정보가 최신으로 올라가 있는지 이번 주에 확인하세요.`,
      actionDetail,
      evidence: `근거: /entities/${input.entity.id}/graph, /entities/${input.rival.id}/graph · 최근 4주(${input.windowFrom ?? '—'}~${input.windowTo ?? input.weekStart})`,
    },
  };
}

function channelAction(type: string, domain: string, question: string): string {
  const q = `"${truncate(question, 34)}"`;
  switch (type) {
    case 'portal':
      return `${domain}(포털·블로그)에 ${q}에 답하는 우리 가게 글·정보를 이번 주에 올리거나 최신으로 업데이트하세요.`;
    case 'directory':
      return `${domain}(리뷰·중개)에 우리 가게 정보(주소·항목·가격·영업시간)가 최신으로 등록돼 있는지 확인하고, 없다면 등록·수정을 요청하세요.`;
    case 'public':
      return `${domain}(공공기관)에 공개된 우리 가게·기관 정보가 최신인지 확인하고, 정정 절차가 있으면 신청하세요.`;
    case 'media':
      return `${domain}(언론)에 실린 우리 가게 기사·정보가 오래됐는지 확인하고, 최신 소식을 알릴 창구(제보·보도자료)가 있는지 살펴보세요.`;
    case 'community':
      return `${domain}(커뮤니티)에서 우리 가게가 언급된 글의 정보가 최신인지 확인하세요. 직접 홍보 글은 커뮤니티 규칙을 먼저 확인하세요.`;
    case 'social':
      return `${domain}(소셜·영상)에 우리 가게 공식 채널·영상이 최신 정보로 운영되고 있는지 확인하세요.`;
    case 'shopping':
      return `${domain}(쇼핑)에 우리 상품·매장 정보가 최신 가격과 옵션으로 등록돼 있는지 확인하세요.`;
    case 'reference':
      return `${domain}(참고자료)에 우리 가게 관련 정보가 정확하고 최신인지 확인하세요.`;
    default:
      return `${domain}에 ${q}에 답하는 우리 가게 정보가 최신인지 확인하세요.`;
  }
}

function ruleChannel(input: RuleInput): Candidate | null {
  const citations = input.citations;
  if (!citations || citations.domains.length === 0) return null;

  const ourCountOf = new Map(input.ourSources.map((s) => [s.domain, s.answers]));
  const rivalCountOf = new Map(input.rivalSources.map((s) => [s.domain, s.answers]));
  const eligible = citations.domains.filter((d) => d.type !== 'other');
  if (eligible.length === 0) return null;

  // 1) the biggest per-domain gap where the comparison brand is cited more often than us
  let picked: RuleDomain | null = null;
  let mode: 'gap' | 'absent' | 'top' = 'gap';
  let bestGap = 1; // need at least a 2-answer gap
  if (input.rival) {
    for (const d of eligible) {
      const gap = (rivalCountOf.get(d.domain) ?? 0) - (ourCountOf.get(d.domain) ?? 0);
      if (gap > bestGap) {
        bestGap = gap;
        picked = d;
      }
    }
  }
  if (!picked) {
    // 2) a popular cited domain where we are not cited at all
    picked = eligible.find((d) => (ourCountOf.get(d.domain) ?? 0) === 0) ?? null;
    mode = 'absent';
  }
  if (!picked) {
    // 3) the category's most cited domain overall
    picked = eligible[0];
    mode = 'top';
  }
  if (!picked) return null;

  const ourCount = ourCountOf.get(picked.domain) ?? 0;
  const rivalCount = rivalCountOf.get(picked.domain) ?? 0;
  const citedTotal = sumBy(citations.answers, (a) => a.cited_answers);
  const share = pct(picked.responses, citedTotal);
  const topUrl = picked.urls[0];
  const question =
    input.questions.find((q) => (q.inclusionRate ?? 0) > 0)?.text ?? input.questions[0]?.text ?? `${input.category.name} 추천`;
  const rivalTag = rivalLabel(input.rival);

  const observation = [
    `이번 주 ${input.category.name} 답변에서 ${picked.domain}(${typeLabel(picked.type)})은 인용 답변 ${picked.responses}건(전체 인용 답변의 약 ${share}%), ${picked.questions}개 질문에서 인용됐습니다.`,
  ];
  if (mode === 'gap' && input.rival) {
    observation.push(
      `${rivalTag} ${josa(input.rival.name, '을/를')} 언급한 답변에서는 ${rivalCount}회, 우리를 언급한 답변에서는 ${ourCount}회 인용됐습니다.`,
    );
  } else if (mode === 'absent') {
    observation.push(`우리를 언급한 답변에서는 이 사이트가 아직 한 번도 인용되지 않았습니다.`);
  } else {
    observation.push(
      ourCount > 0
        ? `우리를 언급한 답변에서도 ${ourCount}회 인용됐습니다.`
        : `우리를 언급한 답변에서는 아직 인용되지 않았습니다.`,
    );
  }
  if (topUrl) observation.push(`가장 많이 인용된 페이지: "${topUrl.title ?? topUrl.url}" (${topUrl.responses}개 답변에서 인용)`);

  const title =
    mode === 'gap' && input.rival
      ? `이 업종 인기 인용처 ${picked.domain} — 우리 ${ourCount}회 vs ${rivalTag} ${rivalCount}회`
      : mode === 'absent'
        ? `우리 답변엔 없는 이 업종 인기 인용처: ${picked.domain} (${picked.responses}건)`
        : `이 업종 최다 인용 사이트 ${picked.domain} — 우리 답변에선 ${ourCount}회`;

  return {
    priority: 88,
    group: 'channel',
    card: {
      id: 'channel',
      kind: 'channel',
      badge: '최다 인용 채널',
      title,
      observation,
      action: channelAction(picked.type, picked.domain, question),
      evidence: `근거: /categories/${input.category.key}/citations · ${input.weekStart} 주`,
      links: topUrl ? [{ label: `${picked.domain} 인용 페이지 보기`, url: topUrl.url }] : undefined,
    },
  };
}

function ruleSurfaceGap(input: RuleInput): Candidate | null {
  if (input.surfaces.length === 0 || input.ourCells.length === 0) return null;
  const zero = input.ourCells.filter((c) => c.trials > 0 && c.mentions === 0);
  if (zero.length === 0) return null;

  const rivalCells = new Map((input.rivalCells ?? []).map((c) => [c.model_id, c]));
  const called = input.surfaces.length - zero.length;
  const names = zero.map((c) => surfaceName(input, c.model_id));
  const observation = [
    `우리는 AI ${input.surfaces.length}곳 중 ${called}곳에서 언급됐습니다. ${zero
      .map((c) => `${surfaceName(input, c.model_id)} 0/${c.trials}`)
      .join(' · ')} — 이 서피스에서는 이번 4주 동안 한 번도 이름이 나오지 않았습니다.`,
  ];
  if (input.rival) {
    observation.push(
      `${rivalLabel(input.rival)} ${input.rival.name}: ${zero
        .map((c) => {
          const r = rivalCells.get(c.model_id);
          return `${surfaceName(input, c.model_id)} ${r ? `${r.mentions}/${r.trials}회` : '순위 밖'}`;
        })
        .join(', ')}.`,
    );
  }
  const hints: string[] = [];
  const hintDomains: string[] = [];
  for (const c of zero.slice(0, 2)) {
    const top = topDomainsForSurface(input.citations?.domains ?? [], c.model_id, 3);
    if (top.length > 0) {
      hints.push(`${josa(surfaceName(input, c.model_id), '이/가')} 이 업종에서 많이 인용한 곳: ${top.map((d) => `${d.domain}(${d.responses}건)`).join(', ')}`);
      hintDomains.push(...top.slice(0, 2).map((d) => d.domain));
    } else {
      const topTypes = topTypesForSurface(input.citations?.types ?? [], c.model_id, 2);
      if (topTypes.length > 0) hints.push(`${surfaceName(input, c.model_id)} — 주로 인용한 유형: ${topTypes.map((t) => typeLabel(t.type)).join(', ')}`);
    }
  }
  const uniqueHintDomains = [...new Set(hintDomains)];

  return {
    priority: 84,
    group: 'surface-gap',
    card: {
      id: 'surface-gap',
      kind: 'surface-gap',
      badge: '서피스 공백',
      title: `${names.join('·')}에서는 우리가 한 번도 언급되지 않았습니다`,
      observation,
      action:
        uniqueHintDomains.length > 0
          ? `${josa(names.join('·'), '이/가')} 주로 인용하는 ${uniqueHintDomains.join(', ')}에 우리 가게 정보·후기를 보강하세요.`
          : `${names.join('·')} — 주로 읽는 출처 유형부터 확인하고, 그 유형의 페이지에 우리 가게 정보를 보강하세요.`,
      actionDetail: hints,
      evidence: `근거: /categories/${input.category.key}/matrix${input.rival ? `, /categories/${input.category.key}/citations` : ''} · 4주 창(${input.windowFrom ?? '—'}~${input.windowTo ?? input.weekStart})`,
    },
  };
}

function ruleQuestionWitness(input: RuleInput): Candidate | null {
  const result =
    input.questionResults.find((r) => r.surfaces.some((s) => s.mentionsUs)) ?? input.questionResults.find((r) => r.surfaces.length > 0);
  if (!result) return null;
  const called = result.surfaces.filter((s) => s.mentionsUs);
  const missed = result.surfaces.filter((s) => !s.mentionsUs);
  const nameOf = (s: RuleQuestionResult['surfaces'][number]) => surfaceLabel(s.model_id, s.name);
  const domainCount = (surfaces: RuleQuestionResult['surfaces']) => {
    const counts = new Map<string, number>();
    for (const s of surfaces) {
      for (const domain of new Set(s.citations.map((c) => c.domain))) {
        counts.set(domain, (counts.get(domain) ?? 0) + 1);
      }
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  };
  const fmtDomains = (entries: [string, number][]) =>
    entries
      .slice(0, 3)
      .map(([domain, count]) => `${domain}(${count}개 AI)`)
      .join(', ');
  const questionShort = truncate(result.text, 30);

  if (called.length > 0 && missed.length > 0) {
    const calledDomains = domainCount(called);
    const missedDomains = domainCount(missed);
    const observation = [
      `질문 "${result.text}" — 우리를 언급한 AI ${called.length}곳(${called.map(nameOf).join(', ')}) vs 언급하지 않은 AI ${missed.length}곳(${missed.map(nameOf).join(', ')}).`,
      `우리를 언급한 AI가 많이 인용한 곳: ${fmtDomains(calledDomains) || '기록 없음'}.`,
      `우리를 언급하지 않은 AI가 많이 인용한 곳: ${fmtDomains(missedDomains) || '기록 없음'}.`,
      `우리는 ${called.map((s) => `${nameOf(s)} ${s.usRank ?? '—'}위`).join(', ')}로 꼽혔습니다.`,
    ];
    return {
      priority: 80,
      group: 'question',
      card: {
        id: 'question-witness',
        kind: 'question-witness',
        badge: '질문 증인',
        title: `같은 질문, 언급한 AI와 언급하지 않은 AI가 읽은 곳이 다릅니다`,
        observation,
        action: `우리를 언급하지 않은 ${josa(missed.map(nameOf).join('·'), '이/가')} 읽는 ${missedDomains
          .slice(0, 2)
          .map(([d]) => d)
          .join(', ')}에 이 질문("${questionShort}")에 답할 내용이 있는지 확인하세요.`,
        actionDetail: ['가격·진료/메뉴 항목·위치·후기처럼 AI가 답을 만들 때 쓰는 사실 정보가 최신인지 봅니다.'],
        evidence: `근거: /questions/${result.slug}/results · ${input.weekStart} 주 실제 답변`,
      },
    };
  }

  if (called.length > 0 && missed.length === 0) {
    const calledDomains = domainCount(called);
    const observation = [
      `질문 "${result.text}"에서 ${called.length}곳 모두가 ${josa(input.entity.name, '을/를')} 언급했습니다 — ${called
        .map((s) => `${nameOf(s)} ${s.usRank ?? '—'}위`)
        .join(', ')}.`,
      `이 질문에서 가장 많이 인용된 곳: ${fmtDomains(calledDomains) || '기록 없음'}.`,
    ];
    return {
      priority: 80,
      group: 'question',
      card: {
        id: 'question-witness',
        kind: 'question-witness',
        badge: '질문 방어',
        title: `질문 "${questionShort}"에서 6곳 모두 우리를 언급했습니다`,
        observation,
        action: `1위 자리를 지키려면 이 질문에서 인용된 ${calledDomains
          .slice(0, 2)
          .map(([d]) => d)
          .join(', ')} 페이지의 내용(가격·항목·후기)이 최신인지 이번 주에 확인하세요.`,
        evidence: `근거: /questions/${result.slug}/results · ${input.weekStart} 주 실제 답변`,
      },
    };
  }
  return null;
}

function ruleQuestionGap(input: RuleInput): Candidate | null {
  const gapQuestion = input.questions.find((q) => {
    if (!q.models || q.models.length === 0) return false;
    const active = q.models.filter((m) => m.trials > 0);
    const calledCount = active.filter((m) => m.mentions > 0).length;
    return calledCount > 0 && calledCount < active.length;
  });
  if (!gapQuestion || !gapQuestion.models) return null;
  const active = gapQuestion.models.filter((m) => m.trials > 0);
  const called = active.filter((m) => m.mentions > 0);
  const missed = active.filter((m) => m.mentions === 0);
  const nameOf = (m: { model_id: string }) => surfaceName(input, m.model_id);
  const hintDomains = [
    ...new Set(
      missed
        .slice(0, 2)
        .flatMap((m) => topDomainsForSurface(input.citations?.domains ?? [], m.model_id, 2).map((d) => d.domain)),
    ),
  ];
  return {
    priority: 76,
    group: 'question',
    card: {
      id: 'question-gap',
      kind: 'question-gap',
      badge: '질문 공백',
      title: `질문 "${truncate(gapQuestion.text, 30)}"에서 ${called.length}개 서피스에서만 언급됩니다`,
      observation: [
        `언급된 서피스: ${called.map((m) => `${nameOf(m)} ${m.mentions}/${m.trials}`).join(', ')}.`,
        `빠진 서피스: ${missed.map((m) => `${nameOf(m)} 0/${m.trials}`).join(', ')}.`,
        gapQuestion.meanRank ? `언급된 서피스의 평균 순위는 ${formatScore(gapQuestion.meanRank)}위입니다.` : '',
      ].filter(Boolean),
      action:
        hintDomains.length > 0
          ? `${josa(missed.map(nameOf).join('·'), '이/가')} 많이 인용하는 ${hintDomains.join(', ')}에 이 질문에 답하는 내용을 보강하세요.`
          : `${missed.map(nameOf).join('·')}에서 읽는 출처 유형에 이 질문에 답하는 페이지를 만들어 보세요.`,
      evidence: `근거: /entities/${input.entity.id}/overview (질문별 AI 통계) · /categories/${input.category.key}/citations`,
    },
  };
}

function ruleThirdParty(input: RuleInput): Candidate | null {
  if (input.ourSources.length === 0 || !input.rival) return null;
  const ours = typeTotals(input.ourSources);
  const total = sumBy(input.ourSources, (s) => s.answers);
  const otherCount = ours.other ?? 0;
  if (total === 0 || otherCount / total < 0.5) return null;

  const thirdPartyTypes = ['directory', 'public', 'media', 'community', 'reference', 'shopping', 'portal', 'social'];
  const ourThird = thirdPartyTypes.reduce((n, t) => n + (ours[t] ?? 0), 0);
  const rivals = typeTotals(input.rivalSources);
  const rivalThird = thirdPartyTypes.reduce((n, t) => n + (rivals[t] ?? 0), 0);
  if (rivalThird <= ourThird) return null;

  const topOther = input.ourSources
    .filter((s) => s.type === 'other')
    .slice(0, 3)
    .map((s) => `${s.domain}(${s.answers})`)
    .join(', ');

  return {
    priority: 66,
    group: 'third-party',
    card: {
      id: 'third-party',
      kind: 'third-party',
      badge: '제3자 출처',
      title: `우리를 언급한 답변 출처의 ${pct(otherCount, total)}%가 '지역·자사 사이트' 유형입니다`,
      observation: [
        `${josa(input.entity.name, '을/를')} 언급한 답변의 출처 ${total}건 중 ${otherCount}건이 '기타(지역·자사·지점 사이트)' 유형입니다. 상위: ${topOther}.`,
        `${rivalLabel(input.rival)} ${josa(input.rival.name, '은/는')} 같은 기간 제3자 유형(포털·디렉터리·공공·언론 등)에서 ${rivalThird}건 인용됐고, 우리는 ${ourThird}건입니다.`,
      ],
      action: '우리 지점·자사 페이지뿐 아니라 제3자 페이지(지도·리뷰 플랫폼·공공 정보·언론)에도 같은 이름·주소·항목 정보가 일관되게 남도록 정리하세요.',
      evidence: `근거: /entities/${input.entity.id}/graph, /entities/${input.rival.id}/graph · 최근 4주 · 출처 유형은 GenRank.com 분류`,
    },
  };
}

function ruleQuestionCoverage(input: RuleInput): Candidate | null {
  if (input.questions.length === 0) return null;
  const withUs = input.questions.filter((q) => (q.inclusionRate ?? 0) > 0);
  const without = input.questions
    .filter((q) => !q.inclusionRate || q.inclusionRate === 0)
    .sort((a, b) => (b.rankScore ?? 0) - (a.rankScore ?? 0));
  if (without.length === 0) return null;
  const target = without[0];
  return {
    priority: 50,
    group: 'coverage',
    card: {
      id: 'question-coverage',
      kind: 'question-coverage',
      badge: '질문 커버리지',
      title: `이 업종 질문 ${input.questions.length}개 중 GenRank 상위 질문에서 우리는 ${withUs.length}개에 등장합니다`,
      observation: [
        `${input.category.name}에는 측정 중인 질문이 ${input.questions.length}개 있습니다.`,
        `우리가 등장한 상위 질문 ${withUs.length}개: ${withUs.map((q) => `"${truncate(q.text, 22)}"`).join(', ') || '없음'}.`,
        `아직 등장하지 않은 질문 중 비중이 가장 큰 것: "${target.text}"${target.rankScore ? ` (질문 랭킹 점수 ${formatScore(target.rankScore)})` : ''}.`,
      ],
      action: `"${truncate(target.text, 34)}"에 답하는 우리 가게 소개·FAQ 페이지를 하나 만들어 두세요.`,
      evidence: `근거: /categories/${input.category.key}/questions · /entities/${input.entity.id}/overview`,
    },
  };
}

function rulePages(input: RuleInput): Candidate | null {
  const citations = input.citations;
  if (!citations) return null;
  const withUrls = citations.domains.filter((d) => d.urls.length > 0).slice(0, 1)[0];
  if (!withUrls) return null;
  const urls = withUrls.urls.slice(0, 3);
  return {
    priority: 60,
    group: 'pages',
    card: {
      id: 'citation-pages',
      kind: 'citation-pages',
      badge: '인용된 페이지',
      title: `이 업종에서 많이 인용된 페이지: ${withUrls.domain}`,
      observation: urls.map((u) => `"${u.title ?? u.url}" — ${u.responses}개 답변에서 인용`),
      action: '이 페이지들이 어떤 질문에 답하는지 보고, 우리 가게가 들어갈 자리(순위·리뷰·지도·가격)가 빠져 있지 않은지 확인하세요.',
      evidence: `근거: /categories/${input.category.key}/citations?urls=3 · ${input.weekStart} 주`,
      links: urls[0] ? [{ label: `${withUrls.domain} 페이지 보기`, url: urls[0].url }] : undefined,
    },
  };
}

function ruleTrend(input: RuleInput): Candidate | null {
  if (input.trend.length < 2) return null;
  const prev = input.trend[input.trend.length - 2];
  const last = input.trend[input.trend.length - 1];
  if (prev.rank === last.rank) return null;
  const diff = prev.rank - last.rank;
  return {
    priority: 40,
    group: 'trend',
    card: {
      id: 'trend',
      kind: 'trend',
      badge: '주간 변화',
      title: `지난주 ${prev.rank}위 → 이번 주 ${last.rank}위`,
      observation: [
        `${input.category.name} ${last.total}곳 중 ${last.rank}위 (직전 에디션 ${prev.rank}위, ${diff > 0 ? `${diff}계단 상승` : `${Math.abs(diff)}계단 하락`}).`,
        `4주 추이: ${input.trend.map((p) => `${shortDate(p.week_start)} ${p.rank}위`).join(' → ')}.`,
      ],
      action:
        diff > 0
          ? '이번 주 인용된 출처(위 근거 지도)를 최신으로 유지하면서 상승 흐름을 이어가세요.'
          : '하락한 주에 어떤 질문·서피스에서 밀렸는지 질문별 통계에서 확인하고, 그 질문에 답하는 페이지부터 보강하세요.',
      evidence: `근거: /entities/${input.entity.id}/overview (trend) · 4개 에디션`,
    },
  };
}

/* ---------- zero-mention (not yet named by AI) rules ---------- */

function buildZeroMentionCards(input: RuleInput): ActionCard[] {
  const cards: Candidate[] = [];
  const citations = input.citations;
  const category = input.category;

  if (citations) {
    const typeStats = citationTypeResponses(citations.types).filter((t) => t.responses > 0 && t.type !== 'other');
    const citedTotal = sumBy(citations.answers, (a) => a.cited_answers);
    const allTypeStats = citationTypeResponses(citations.types).filter((t) => t.responses > 0);
    const rankedTypes = typeStats.length > 0 ? typeStats : allTypeStats;
    if (rankedTypes.length > 0) {
      const top = rankedTypes.slice(0, 3);
      const topDomainsForType = citations.domains
        .filter((d) => d.type === top[0].type)
        .slice(0, 4)
        .map((d) => `${d.domain}(${d.responses})`);
      cards.push({
        priority: 100,
        group: 'start-register',
        card: {
          id: 'start-register',
          kind: 'start-register',
          badge: '첫 등록',
          title: `이 업종 답변은 '${typeLabel(top[0].type)}' 유형 출처를 가장 많이 읽습니다`,
          observation: [
            `이번 주 ${category.name} 답변의 인용 유형: ${top
              .map((t) => `${typeLabel(t.type)} ${t.share}%(${t.responses}건)`)
              .join(', ')}.`,
            `'${typeLabel(top[0].type)}'에서 많이 인용된 곳: ${topDomainsForType.join(', ') || '기록 없음'}.`,
          ],
          action: `'${typeLabel(top[0].type)}'(${typeExample(top[0].type)}) 유형 사이트에 우리 가게 정보가 올라가 있는지 먼저 확인하고, 없다면 등록부터 하세요.`,
          evidence: `근거: /categories/${category.key}/citations · ${input.weekStart} 주 (인용 답변 ${citedTotal}건)`,
        },
      });
    }

    const topDomain = citations.domains.find((d) => d.type !== 'other') ?? citations.domains[0];
    if (topDomain) {
      const question = input.questions[0]?.text ?? `${category.name} 추천`;
      const topUrl = topDomain.urls[0];
      cards.push({
        priority: 90,
        group: 'start-page',
        card: {
          id: 'start-page',
          kind: 'start-page',
          badge: '첫 페이지',
          title: `이 업종 최다 인용 사이트: ${topDomain.domain} (${topDomain.responses}건)`,
          observation: [
            `'${topDomain.domain}'(${typeLabel(topDomain.type)})은 이번 주 ${category.name} 답변에서 ${topDomain.responses}건 인용됐고, ${topDomain.questions}개 질문에 걸쳐 있습니다.`,
            topUrl ? `예: "${topUrl.title ?? topUrl.url}" — ${topUrl.responses}개 답변에서 인용.` : '',
          ].filter(Boolean),
          action: `${topDomain.domain}에 질문 "${truncate(question, 30)}"에 답하는 내용을 올리거나, 우리 가게 정보(위치·메뉴/진료·가격·후기)를 최신으로 채워 주세요.`,
          evidence: `근거: /categories/${category.key}/citations?urls=3 · ${input.weekStart} 주`,
          links: topUrl ? [{ label: `${topDomain.domain} 인용 페이지 보기`, url: topUrl.url }] : undefined,
        },
      });
    }
  }

  const sortedQuestions = [...input.questions].sort((a, b) => (b.rankScore ?? 0) - (a.rankScore ?? 0));
  const q1 = sortedQuestions[0];
  if (q1) {
    const q2 = sortedQuestions[1];
    const signals = q1.signals;
    const observation = [
      input.rival
        ? `이 업종 1위는 ${input.rival.name}(${formatScore(input.rival.score)}점)입니다. 지금 이 질문들에서 언급되고 있습니다.`
        : '이 업종에는 아직 1위 브랜드가 없습니다.',
      q1.rankScore
        ? `질문 랭킹 점수 ${formatScore(q1.rankScore)}${signals ? ` — 검색 신호(네이버 PC ${signals.naver_pc.toLocaleString('ko-KR')}·모바일 ${signals.naver_mobile.toLocaleString('ko-KR')}·구글 ${signals.google.toLocaleString('ko-KR')}) 반영` : ''}.`
        : '',
      q2 ? `두 번째 질문: "${q2.text}".` : '',
    ].filter(Boolean);
    cards.push({
      priority: 80,
      group: 'start-question',
      card: {
        id: 'start-question',
        kind: 'start-question',
        badge: '첫 질문',
        title: `먼저 공략할 질문: "${truncate(q1.text, 28)}"`,
        observation,
        action: '이 질문의 답변에 등장할 근거 페이지(우리 가게 소개, 대표 메뉴·진료 항목, 가격, 위치·주차, 후기)를 하나의 페이지로 정리해 두세요.',
        evidence: `근거: /categories/${category.key}/questions${input.rival ? `, /categories/${category.key}/rankings` : ''}`,
      },
    });
  }

  return cards.sort((a, b) => b.priority - a.priority).map((c) => c.card);
}

/* ---------- entry point ---------- */

export function buildActionCards(input: RuleInput): ActionCard[] {
  if (!input.hasCategoryMentions) return buildZeroMentionCards(input).slice(0, 3);

  const candidates: Candidate[] = [];
  const push = (c: Candidate | null) => {
    if (c) candidates.push(c);
  };
  push(ruleSourceGap(input));
  push(ruleChannel(input));
  push(ruleSurfaceGap(input));
  push(ruleQuestionWitness(input));
  push(ruleQuestionGap(input));
  push(ruleThirdParty(input));
  push(rulePages(input));
  push(ruleQuestionCoverage(input));
  push(ruleTrend(input));

  candidates.sort((a, b) => b.priority - a.priority);
  const picked: ActionCard[] = [];
  const seenGroups = new Set<string>();
  for (const candidate of candidates) {
    if (picked.length >= 3) break;
    if (seenGroups.has(candidate.group)) continue;
    seenGroups.add(candidate.group);
    picked.push(candidate.card);
  }
  return picked;
}

