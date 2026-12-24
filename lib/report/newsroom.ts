import type { NoteQuestionResultView, NoteQuestionView, NoteReport } from './buildNote';
import type { CoMention, SourceDomain } from '../genrank/types';
import { shortSurfaceLabel, typeLabel } from '../genrank/labels';
import { questionUrl } from '../genrank/links';
import { formatNumber, formatScore, josa, josaSuffix, pct, truncate } from './format';

/**
 * AI 취재노트 v5 — 「AI 6인의 편집국 데스크」 발견 엔진.
 *
 * 언급률·출처 격차 나열을 넘어, GenRank.com API 응답 데이터만으로 네 가지 "새 발견"을 계산한다.
 *   1. exclusiveMentions — AI 간 진술 불일치 / 단독 보도 질문
 *   2. sourceConcentration — 단일 출처 의존도 경고 (SPOF · HHI · 사각지대 도메인)
 *   3. coMentionBrief — 공동 출연(같은 답변에 함께 언급된 브랜드)과 1위와의 동반/분리 노출
 *   4. buildLeadStory — 위 발견을 종합해 1면 톱기사 한 줄을 만든다
 *
 * 모두 순수 함수 — 서버 렌더와 브라우저 계산이 같은 입력에 같은 결과를 낸다.
 */

/* ------------------------------------------------------------------ */
/* 1. 단독 보도 / AI 6인 진술 엇갈림                                  */
/* ------------------------------------------------------------------ */

export interface SoloBrief {
  kind: 'solo';
  /** 화면 제목: "ChatGPT 단독 보도" / "ChatGPT·AI 개요만 언급" */
  label: string;
  aiNames: string[];
  questionSlug: string;
  questionText: string;
  inclusionRate: number;
  mentions: number;
  trials: number;
  url: string;
}

export interface SplitVerdict {
  questionSlug: string;
  questionText: string;
  /** 이 질문에서 우리 브랜드가 한 곳이라도 언급됐는지 */
  weMentioned: boolean;
  topBySurface: { modelId: string; aiName: string; topName: string | null }[];
  distinctTops: string[];
  /** "Claude는 A, ChatGPT는 B를 1위로 꼽았다" 형태의 요약 문장 */
  headline: string;
  url: string;
}

export interface ExclusiveSection {
  /** 1~2곳 AI만 우리를 언급한 질문 (단독 보도) */
  solo: SoloBrief[];
  /** AI마다 1위로 꼽은 브랜드가 서로 엇갈리는 질문 */
  splits: SplitVerdict[];
  /** 한 줄 요약 (편집국 브리핑용) */
  summary: string;
}

function aiName(modelId: string, name?: string): string {
  return shortSurfaceLabel(modelId, name);
}

/** 응답 안의 엔티티를 1순위(rank) 순으로 정렬해 1위 브랜드 이름을 고른다. */
function topEntityName(entities: { id: string; name: string; rank: number }[]): string | null {
  if (!entities || entities.length === 0) return null;
  const ranked = [...entities].sort((a, b) => {
    const ra = a.rank > 0 ? a.rank : Number.POSITIVE_INFINITY;
    const rb = b.rank > 0 ? b.rank : Number.POSITIVE_INFINITY;
    if (ra !== rb) return ra - rb;
    return a.name.localeCompare(b.name, 'ko');
  });
  return ranked[0]?.name ?? null;
}

export function computeExclusiveMentions(
  questions: NoteQuestionView[],
  results: NoteQuestionResultView[],
  surfaces?: { model_id: string; name?: string }[],
): ExclusiveSection {
  const surfaceIds = surfaces && surfaces.length > 0 ? new Set(surfaces.map((s) => s.model_id)) : null;

  const solo: SoloBrief[] = [];
  for (const q of questions) {
    const models = q.models.filter((m) => m.trials > 0 && (!surfaceIds || surfaceIds.has(m.model_id)));
    if (models.length < 3) continue; // 최소 3곳 이상 응답한 질문만 "단독 보도"로 본다
    const calling = models.filter((m) => m.mentions > 0);
    if (calling.length < 1 || calling.length > 2) continue;
    const names = calling.map((m) => aiName(m.model_id));
    const mentions = calling.reduce((sum, m) => sum + m.mentions, 0);
    const trials = calling.reduce((sum, m) => sum + m.trials, 0);
    solo.push({
      kind: 'solo',
      label: calling.length === 1 ? `${names[0]} 단독 보도` : `${names.join('·')}만 언급`,
      aiNames: names,
      questionSlug: q.slug,
      questionText: q.text,
      inclusionRate: q.inclusionRate ?? 0,
      mentions,
      trials,
      url: questionUrl(q.slug),
    });
  }
  solo.sort((a, b) => {
    if (a.aiNames.length !== b.aiNames.length) return a.aiNames.length - b.aiNames.length;
    const ar = a.inclusionRate;
    const br = b.inclusionRate;
    if (br !== ar) return br - ar;
    return a.questionSlug.localeCompare(b.questionSlug);
  });

  const splits: SplitVerdict[] = [];
  for (const r of results) {
    const topBySurface: SplitVerdict['topBySurface'] = [];
    for (const s of r.surfaces) {
      if (s.status !== 'ok') continue;
      if (!s.entities || s.entities.length === 0) continue;
      const topName = topEntityName(s.entities);
      if (topName) {
        topBySurface.push({ modelId: s.model_id, aiName: aiName(s.model_id, s.name), topName });
      }
    }
    if (topBySurface.length < 2) continue;
    const distinctTops = [...new Set(topBySurface.map((t) => t.topName as string))];
    if (distinctTops.length < 2) continue;
    const parts: string[] = [];
    const seen = new Set<string>();
    for (const t of topBySurface) {
      if (!t.topName || seen.has(t.topName)) continue;
      seen.add(t.topName);
      const who = topBySurface.filter((x) => x.topName === t.topName).map((x) => x.aiName);
      parts.push(`${who.slice(0, 2).join('·')}${josaSuffix(who.slice(0, 2).join('·'), '은/는')} ${t.topName}`);
      if (parts.length >= 3) break;
    }
    splits.push({
      questionSlug: r.slug,
      questionText: r.text,
      weMentioned: r.surfaces.some((s) => s.mentionsUs),
      topBySurface,
      distinctTops,
      headline: `${parts.join(', ')}${josaSuffix(distinctTops[distinctTops.length - 1], '을/를')} 1위로 꼽았다`,
      url: questionUrl(r.slug),
    });
  }
  // 우리가 언급되지 않은 질문(우리에게 불리한 발견)을 앞에, 엇갈린 1위 수가 많은 질문을 앞에 둔다.
  splits.sort((a, b) => {
    if (a.weMentioned !== b.weMentioned) return a.weMentioned ? 1 : -1;
    if (b.distinctTops.length !== a.distinctTops.length) return b.distinctTops.length - a.distinctTops.length;
    return a.questionSlug.localeCompare(b.questionSlug);
  });

  let summary: string;
  if (solo.length === 0 && splits.length === 0) {
    summary = '이번 주에는 단독 보도 질문이나 AI 간 진술 불일치가 발견되지 않았다.';
  } else if (solo.length > 0 && splits.length > 0) {
    summary = `AI 1~2곳만 우리를 언급한 단독 보도 질문 ${solo.length}건, AI마다 1위가 엇갈린 질문 ${splits.length}건을 찾았다.`;
  } else if (solo.length > 0) {
    const first = solo[0];
    summary = `“${truncate(first.questionText, 26)}” 질문에서 ${first.label} — 나머지 AI는 우리를 언급하지 않았다.`;
  } else {
    const first = splits[0];
    summary = `“${truncate(first.questionText, 26)}” 질문은 AI마다 1위로 꼽은 브랜드가 ${first.distinctTops.length}곳으로 엇갈렸다.`;
  }

  return { solo: solo.slice(0, 4), splits: splits.slice(0, 3), summary };
}

/* ------------------------------------------------------------------ */
/* 2. 단일 출처 의존도 경고 (SPOF · HHI · 사각지대)                   */
/* ------------------------------------------------------------------ */

export type ConcentrationVerdict = 'alert' | 'watch' | 'good' | 'unknown';

export interface BlindSpot {
  domain: string;
  type: string;
  answers: number;
}

export interface SourceConcentration {
  verdict: ConcentrationVerdict;
  verdictLabel: string;
  totalAnswers: number;
  domainCount: number;
  topDomain: string | null;
  topDomainType: string | null;
  topDomainAnswers: number;
  /** 상위 1개 도메인이 전체 인용 답변에서 차지하는 비중 (0~1) */
  topShare: number;
  top3Share: number;
  /** HHI(허핀달-허쉬만 지수) 0~10000 — 1곳 독점 10000, 고르게 분산일수록 0에 가깝다 */
  hhi: number;
  /** 1위(또는 경쟁사)만 인용받은 사각지대 도메인 — 우리 답변에는 한 번도 없다 */
  blindSpots: BlindSpot[];
  summary: string;
}

export function computeSourceConcentration(
  ourSources: SourceDomain[],
  rivalSources: SourceDomain[] = [],
): SourceConcentration {
  const sources = [...(ourSources ?? [])].filter((s) => (s.answers ?? 0) > 0).sort((a, b) => b.answers - a.answers);
  const totalAnswers = sources.reduce((sum, s) => sum + s.answers, 0);

  const ourDomains = new Set(sources.map((s) => s.domain));
  const blindSpots: BlindSpot[] = [...(rivalSources ?? [])]
    .filter((s) => !ourDomains.has(s.domain) && (s.answers ?? 0) > 0)
    .sort((a, b) => b.answers - a.answers || a.domain.localeCompare(b.domain))
    .slice(0, 5)
    .map((s) => ({ domain: s.domain, type: s.type, answers: s.answers }));

  if (totalAnswers === 0) {
    return {
      verdict: 'unknown',
      verdictLabel: '취재원 데이터 없음',
      totalAnswers: 0,
      domainCount: 0,
      topDomain: null,
      topDomainType: null,
      topDomainAnswers: 0,
      topShare: 0,
      top3Share: 0,
      hhi: 0,
      blindSpots,
      summary: '우리를 언급한 답변의 인용 출처가 아직 없어 집중도를 계산하지 못했다.',
    };
  }

  const shareOf = (s: SourceDomain) => s.answers / totalAnswers;
  const top = sources[0];
  const topShare = shareOf(top);
  const top3Share = sources.slice(0, 3).reduce((sum, s) => sum + shareOf(s), 0);
  const hhi = Math.round(sources.reduce((sum, s) => sum + (shareOf(s) * 100) ** 2, 0));

  let verdict: ConcentrationVerdict;
  if (topShare >= 0.5 || hhi >= 4000) verdict = 'alert';
  else if (topShare >= 0.3 || hhi >= 2500) verdict = 'watch';
  else verdict = 'good';

  const verdictLabel =
    verdict === 'alert' ? '취재원 1곳 집중 경보' : verdict === 'watch' ? '취재원 편중 주의' : '취재원 분산 양호';

  const pctText = Math.round(topShare * 100);
  const summary =
    verdict === 'alert'
      ? `우리를 언급한 답변의 인용 ${pctText}%가 ${top.domain} 한 곳에 쏠려 있다. 이 도메인이 흔들리면 AI 답변 속 우리 지면도 함께 흔들린다.`
      : verdict === 'watch'
        ? `${top.domain}${josaSuffix(top.domain, '이/가')} 인용의 ${pctText}%를 차지해 편중 기미가 있다. 취재원을 넓혀 둘 때다.`
        : `인용 ${formatNumber(totalAnswers)}건이 ${sources.length}개 도메인에 고르게 퍼져 있다(최상위 ${top.domain} ${pctText}%, HHI ${hhi}).`;

  return {
    verdict,
    verdictLabel,
    totalAnswers,
    domainCount: sources.length,
    topDomain: top.domain,
    topDomainType: top.type,
    topDomainAnswers: top.answers,
    topShare,
    top3Share,
    hhi,
    blindSpots,
    summary,
  };
}

/* ------------------------------------------------------------------ */
/* 3. 공동 출연 / 반사 노출                                           */
/* ------------------------------------------------------------------ */

export interface CoMentionRow {
  id: string;
  slug: string;
  name: string;
  answers: number;
  questions: number;
  surfaces: number;
  /** 같은 답변에서 함께 언급된 비중 — 1위 공동 출연 브랜드 대비 */
  relative: number;
}

export interface CoMentionBrief {
  partners: CoMentionRow[];
  topPartner: CoMentionRow | null;
  /** 1위 브랜드와 같은 답변에 함께 언급되는지 */
  rivalRelation: 'together' | 'apart' | 'none';
  rivalAnswers: number;
  relationLabel: string;
  sentence: string;
}

export function computeCoMentionBrief(
  coMentions: CoMention[],
  rival: { id: string; name: string; rank: number } | null,
  ourName: string,
): CoMentionBrief {
  const sorted = [...(coMentions ?? [])]
    .filter((c) => (c.answers ?? 0) > 0)
    .sort((a, b) => b.answers - a.answers || b.surfaces - a.surfaces || a.name.localeCompare(b.name, 'ko'));
  const topAnswers = sorted[0]?.answers ?? 0;
  const partners: CoMentionRow[] = sorted.slice(0, 6).map((c) => ({
    id: c.id,
    slug: c.slug ?? c.name,
    name: c.name,
    answers: c.answers,
    questions: c.questions ?? 0,
    surfaces: c.surfaces ?? 0,
    relative: topAnswers > 0 ? c.answers / topAnswers : 0,
  }));
  const topPartner = partners[0] ?? null;

  let rivalRelation: CoMentionBrief['rivalRelation'] = 'none';
  let rivalAnswers = 0;
  if (rival) {
    const hit = (coMentions ?? []).find((c) => c.id === rival.id || c.name === rival.name);
    if (hit && hit.answers > 0) {
      rivalRelation = 'together';
      rivalAnswers = hit.answers;
    } else {
      rivalRelation = 'apart';
    }
  }

  const relationLabel =
    rivalRelation === 'together'
      ? '동반 노출'
      : rivalRelation === 'apart'
        ? '분리 노출'
        : '비교 대상 없음';

  let sentence: string;
  if (!topPartner) {
    sentence = '같은 답변에서 함께 언급된 브랜드 기록이 아직 없다.';
  } else if (rivalRelation === 'together' && rival) {
    sentence = `${ourName}${josaSuffix(ourName, '은/는')} 같은 답변에서 ${topPartner.name}${josaSuffix(topPartner.name, '와/과')} 가장 자주 함께 언급된다(${topPartner.answers}개 답변). ${rival.rank}위 ${rival.name}도 ${rivalAnswers}개 답변에서 동반 노출된다 — 두 브랜드는 같은 추천 묶음으로 소비된다.`;
  } else if (rivalRelation === 'apart' && rival) {
    sentence = `${ourName}${josaSuffix(ourName, '은/는')} 같은 답변에서 ${topPartner.name}${josaSuffix(topPartner.name, '와/과')} 가장 자주 함께 언급된다(${topPartner.answers}개 답변). 반면 ${rival.rank}위 ${rival.name}${josaSuffix(rival.name, '은/는')} 우리와 같은 답변에 한 번도 나오지 않는다 — 서로 다른 답변으로 갈리는 분리 노출이다.`;
  } else {
    sentence = `${ourName}${josaSuffix(ourName, '은/는')} 같은 답변에서 ${topPartner.name}${josaSuffix(topPartner.name, '와/과')} 가장 자주 함께 언급된다(${topPartner.answers}개 답변 · AI ${topPartner.surfaces}곳).`;
  }

  return { partners, topPartner, rivalRelation, rivalAnswers, relationLabel, sentence };
}

/* ------------------------------------------------------------------ */
/* 4. 1면 톱기사                                                      */
/* ------------------------------------------------------------------ */

export type LeadKind = 'exclusive' | 'split' | 'concentration' | 'co-mention' | 'zero' | 'general';

export interface LeadStory {
  kind: LeadKind;
  kicker: string;
  headline: string;
  deck: string;
  body: string[];
  facts: { label: string; value: string }[];
  questionSlug: string | null;
  url: string | null;
}

export interface NewsroomReport {
  exclusive: ExclusiveSection;
  concentration: SourceConcentration;
  coMention: CoMentionBrief;
  lead: LeadStory;
  /** 편집국 브리핑 한 줄 (탭·홈 미리보기용) */
  deskLine: string;
}

function buildLeadStory(report: NoteReport, exclusive: ExclusiveSection, concentration: SourceConcentration, coMention: CoMentionBrief): LeadStory {
  const { entity, category, rival, ourRank, totalBrands, ourScore } = report;
  const name = entity.name;
  const catName = category?.name ?? '';
  const solo = exclusive.solo[0] ?? null;
  const split = exclusive.splits[0] ?? null;

  if (!report.hasCategoryMentions) {
    const facts: LeadStory['facts'] = [
      { label: '4주 언급', value: `0/${formatNumber(report.scoreSummary.trials_4w)}회` },
      { label: '업종', value: catName || '미분류' },
    ];
    if (split) {
      facts.push({ label: '엇갈린 1위', value: `${split.distinctTops.length}곳` });
      return {
        kind: 'zero',
        kicker: '1면 톱기사 · 첫 등록 전',
        headline: `${catName} AI 답변에 ${name}${josa(name, '은/는')} 아직 없다 — 그런데 1위는 AI마다 ${split.distinctTops.length}갈래로 엇갈린다`,
        deck: `“${split.questionText}” 질문에서 AI 6인은 서로 다른 브랜드를 1위로 꼽았다. 아직 아무도 우리를 언급하지 않지만, 1위가 굳지 않은 질문이 남아 있다는 뜻이다.`,
        body: [
          `${split.headline}. 1위가 한 곳으로 굳지 않았다는 것은 새 페이지·FAQ로 정면 공략할 자리가 아직 열려 있다는 뜻이다.`,
          concentration.blindSpots.length > 0
            ? `같은 업종 1위${rival ? ` ${rival.name}` : ''}만 인용받는 사각지대 도메인은 ${concentration.blindSpots.slice(0, 3).map((b) => b.domain).join(' · ')}다. 이곳에 우리 정보가 올라가는 것이 첫 등록의 지름길이다.`
            : `먼저 ${catName} 답변이 가장 많이 읽는 출처 유형부터 확인해 첫 등록을 준비하자.`,
        ],
        facts,
        questionSlug: split.questionSlug,
        url: split.url,
      };
    }
    return {
      kind: 'zero',
      kicker: '1면 톱기사 · 첫 등록 전',
      headline: `${catName} AI 답변에 ${name}${josa(name, '은/는')} 아직 언급되지 않았다`,
      deck: '아직 0회지만, 같은 업종에서 AI가 자주 받는 질문과 1위·인용처를 먼저 보면 이번 주에 준비할 페이지가 보인다.',
      body: [
        `${name}${josaSuffix(name, '은/는')} 최근 4주 동안 AI 답변에서 한 번도 언급되지 않았다. 이 업종에서는 ${formatNumber(totalBrands)}곳의 브랜드가 순위에 올라 있다.`,
        '첫 등록은 출처 유형의 공백을 채우고, 미언급 질문에 정면으로 답하는 페이지를 만드는 데서 시작한다.',
      ],
      facts,
      questionSlug: null,
      url: null,
    };
  }

  if (solo) {
    const others = report.questions
      .find((q) => q.slug === solo.questionSlug)
      ?.models.filter((m) => m.trials > 0 && m.mentions === 0);
    const silent = (others ?? []).length;
    return {
      kind: 'exclusive',
      kicker: '1면 톱기사 · 단독 보도',
      headline: `“${truncate(solo.questionText, 30)}” — AI 6인 중 ${solo.label}`,
      deck: `${name}${josaSuffix(name, '을/를')} 언급한 AI는 ${solo.aiNames.join(' · ')}뿐. 나머지 ${silent > 0 ? `${silent}곳` : 'AI'}은 같은 질문에 다른 브랜드를 꼽았다.`,
      body: [
        `“${solo.questionText}” 질문에서 ${name}은 ${formatNumber(solo.mentions)}/${formatNumber(solo.trials)}회 언급됐다(우리 언급률 ${Math.round(solo.inclusionRate * 100)}%). ${solo.label}를 낸 건 ${solo.aiNames.join(', ')}다.`,
        `같은 질문에 응답한 다른 AI들은 ${name}을 언급하지 않았다. 단독 보도는 그 AI의 답변 구조를 우리가 이미 잡고 있다는 신호이자, 나머지 AI에게는 아직 근거가 없다는 경고다.`,
        `업종 순위는 ${ourRank ?? '—'}위${totalBrands ? ` / ${formatNumber(totalBrands)}곳` : ''}${ourScore !== null ? ` · ${formatScore(ourScore)}점` : ''}${rival ? `, 1위 ${rival.name}${josaSuffix(rival.name, '와/과')}의 격차는 ${formatScore(Math.abs(rival.gap))}점` : ''}.`,
      ],
      facts: [
        { label: '단독 보도 AI', value: solo.aiNames.join(' · ') },
        { label: '우리 언급률', value: `${Math.round(solo.inclusionRate * 100)}%` },
        { label: '4주 언급한 AI', value: `${report.surfaces.length > 0 ? report.ourCells.filter((c) => c.mentions > 0).length : solo.aiNames.length}/${report.surfaces.length || 6}곳` },
        { label: '업종 순위', value: `${ourRank ?? '—'}위` },
      ],
      questionSlug: solo.questionSlug,
      url: solo.url,
    };
  }

  if (split) {
    return {
      kind: 'split',
      kicker: '1면 톱기사 · AI 6인 진술 엇갈림',
      headline: `“${truncate(split.questionText, 30)}” — AI마다 1위가 ${split.distinctTops.length}갈래로 엇갈렸다`,
      deck: `${split.headline}. ${split.weMentioned ? `${name}도 일부 AI에서만 언급됐다.` : `${name}은 이 질문에서 아직 언급되지 않았다.`}`,
      body: [
        `“${split.questionText}” 질문에 응답한 AI ${split.topBySurface.length}곳이 1위로 꼽은 브랜드는 ${split.distinctTops.join(', ')}로 서로 달랐다.`,
        `AI마다 1위가 다르다는 것은 이 질문에 아직 "정답"이 굳지 않았다는 뜻이다. ${name}${josaSuffix(name, '이/가')} 들어갈 자리가 남아 있다.`,
      ],
      facts: [
        { label: '엇갈린 1위', value: `${split.distinctTops.length}곳` },
        { label: '응답 AI', value: `${split.topBySurface.length}곳` },
        { label: '우리 언급', value: split.weMentioned ? '일부 AI' : '0곳' },
      ],
      questionSlug: split.questionSlug,
      url: split.url,
    };
  }

  if (concentration.verdict === 'alert' || concentration.verdict === 'watch') {
    return {
      kind: 'concentration',
      kicker: `1면 톱기사 · ${concentration.verdictLabel}`,
      headline: `${name} 인용의 ${Math.round(concentration.topShare * 100)}%가 ${concentration.topDomain} 한 곳에 쏠려 있다`,
      deck: `${concentration.verdictLabel} — 인용 ${formatNumber(concentration.totalAnswers)}건 중 ${concentration.topDomainAnswers}건이 ${concentration.topDomain}에서 나왔다. HHI ${formatNumber(concentration.hhi)}.`,
      body: [
        concentration.summary,
        concentration.blindSpots.length > 0
          ? `반대로 ${rival ? `1위 ${rival.name}` : '경쟁사'}만 인용하는 사각지대 도메인은 ${concentration.blindSpots.slice(0, 4).map((b) => b.domain).join(' · ')}다. 이곳은 우리 답변에는 한 번도 나오지 않았다.`
          : '경쟁사만 인용하는 사각지대 도메인은 이번 주에는 찾지 못했다.',
      ],
      facts: [
        { label: '1위 도메인', value: concentration.topDomain ?? '—' },
        { label: '집중도', value: `${Math.round(concentration.topShare * 100)}%` },
        { label: 'HHI', value: formatNumber(concentration.hhi) },
        { label: '사각지대', value: `${concentration.blindSpots.length}곳` },
      ],
      questionSlug: null,
      url: null,
    };
  }

  if (coMention.topPartner) {
    return {
      kind: 'co-mention',
      kicker: `1면 톱기사 · 공동 출연 (${coMention.relationLabel})`,
      headline: `${name}${josaSuffix(name, '은/는')} 같은 답변에서 ${coMention.topPartner.name}${josaSuffix(coMention.topPartner.name, '와/과')} ${coMention.topPartner.answers}번 함께 언급됐다`,
      deck: coMention.sentence,
      body: [
        coMention.sentence,
        `인용은 ${formatNumber(concentration.totalAnswers)}건이 ${concentration.domainCount}개 도메인에 퍼져 있고(${concentration.verdictLabel}, HHI ${formatNumber(concentration.hhi)}), 4주 언급률은 ${pct(report.scoreSummary.mentions_4w, report.scoreSummary.trials_4w)}%다.`,
      ],
      facts: [
        { label: '최다 공동 출연', value: coMention.topPartner.name },
        { label: '함께 언급된 답변', value: `${coMention.topPartner.answers}개` },
        { label: '1위와 관계', value: coMention.relationLabel },
        { label: '취재원 집중도', value: `${Math.round(concentration.topShare * 100)}%` },
      ],
      questionSlug: null,
      url: null,
    };
  }

  return {
    kind: 'general',
    kicker: `1면 톱기사 · ${catName} 편`,
    headline: `${name}, ${catName} AI 답변 ${ourRank ?? '—'}위 — 4주 언급률 ${pct(report.scoreSummary.mentions_4w, report.scoreSummary.trials_4w)}%`,
    deck: `${formatNumber(report.scoreSummary.mentions_4w)}/${formatNumber(report.scoreSummary.trials_4w)}회 언급 · AI ${report.ourCells.filter((c) => c.mentions > 0).length}/${report.surfaces.length || 6}곳이 이름을 언급했다.`,
    body: [concentration.summary, coMention.sentence],
    facts: [
      { label: '업종 순위', value: `${ourRank ?? '—'}위` },
      { label: '4주 언급률', value: `${pct(report.scoreSummary.mentions_4w, report.scoreSummary.trials_4w)}%` },
      { label: '취재원 집중도', value: `${Math.round(concentration.topShare * 100)}%` },
    ],
    questionSlug: null,
    url: null,
  };
}

/** 업종 질문 목록 + 브랜드 overview의 다른 업종 질문을 slug 기준으로 합친다(업종 질문 우선). */
export function mergeQuestionViews(primary: NoteQuestionView[], extra: NoteQuestionView[]): NoteQuestionView[] {
  const seen = new Set(primary.map((q) => q.slug));
  const merged = [...primary, ...extra.filter((q) => !seen.has(q.slug))];
  return merged.sort((a, b) => {
    const ar = a.inclusionRate ?? 0;
    const br = b.inclusionRate ?? 0;
    if (br !== ar) return br - ar;
    return (b.rankScore ?? 0) - (a.rankScore ?? 0);
  });
}

export function buildNewsroom(report: NoteReport): NewsroomReport {
  const allQuestions = mergeQuestionViews(report.questions, report.ourQuestionStats ?? []);
  const exclusive = computeExclusiveMentions(allQuestions, report.questionResults, report.surfaces);
  const concentration = computeSourceConcentration(report.ourSources, report.rivalSources);
  const coMention = computeCoMentionBrief(report.coMentions, report.rival, report.entity.name);
  const lead = buildLeadStory(report, exclusive, concentration, coMention);

  const pieces: string[] = [lead.headline];
  if (exclusive.splits.length > 0 && lead.kind !== 'split') {
    pieces.push(`AI 6인 진술 엇갈림 ${exclusive.splits.length}건`);
  }
  if (concentration.verdict === 'alert') pieces.push(concentration.verdictLabel);

  return { exclusive, concentration, coMention, lead, deskLine: pieces.join(' · ') };
}

/** 편집국 브리핑 카드용 출처 유형 라벨 헬퍼 재수출 */
export { typeLabel };
