import type { NoteReport } from '../report/buildNote';
import { sumBy, typeTotals, type ActionCard } from '../report/rules';
import { shortSurfaceLabel, typeExample, typeLabel } from '../genrank/labels';
import { formatNumber, formatScore, josa, pct, truncate, weekLabel } from '../report/format';

/**
 * Serializable, client-safe view of a note that the AX workbench (draft generator,
 * prompt builder, copilot insight) turns into content. Pure functions — no network.
 */
export interface AxContext {
  brand: { id: string; name: string; slug: string; website: string | null };
  category: { key: string; name: string };
  weekLabel: string;
  weekStart: string;
  methodologyVersion: string;
  rank: number | null;
  totalBrands: number | null;
  score: number | null;
  rival: { id: string; name: string; rank: number; score: number } | null;
  hasCategoryMentions: boolean;
  ourTypeTotals: Record<string, number>;
  rivalTypeTotals: Record<string, number>;
  missingTypes: string[];
  rivalDomainsByType: { type: string; domains: { domain: string; answers: number }[] }[];
  ourTopDomains: { domain: string; type: string; answers: number }[];
  categoryTopDomains: { domain: string; type: string; responses: number; questions: number; urls: { url: string; title: string | null; responses: number }[] }[];
  topDomainsByType: { type: string; domains: { domain: string; responses: number; url: string | null; title: string | null }[] }[];
  surfaces: { model_id: string; name: string; weight: number }[];
  ourCells: { model_id: string; mentions: number; trials: number }[];
  rivalCells: { model_id: string; mentions: number; trials: number }[] | null;
  missedSurfaces: { model_id: string; name: string; mentions: number; trials: number; topDomains: { domain: string; responses: number }[] }[];
  questions: { slug: string; text: string; inclusionRate: number; missedSurfaces: string[] }[];
  missedQuestions: { slug: string; text: string; inclusionRate: number }[];
  coMentions: string[];
  actions: ActionCard[];
}

export interface CopilotChip {
  label: string;
  value: string;
  tone?: 'pos' | 'neg' | 'data' | 'warn';
}

export interface CopilotInsight {
  zeroState: boolean;
  eyebrow: string;
  headline: string;
  body: string;
  chips: CopilotChip[];
  primaryActionId: string | null;
  primaryActionLabel: string | null;
}

export function buildAxContext(report: NoteReport): AxContext {
  const ourTypeTotals = typeTotals(report.ourSources);
  const rivalTypeTotals = typeTotals(report.rivalSources);
  const missingTypes = Object.keys(rivalTypeTotals)
    .filter((t) => t !== 'other' && (rivalTypeTotals[t] ?? 0) > 0 && (ourTypeTotals[t] ?? 0) === 0)
    .sort((a, b) => (rivalTypeTotals[b] ?? 0) - (rivalTypeTotals[a] ?? 0));

  const rivalByType = new Map<string, { domain: string; answers: number }[]>();
  for (const s of report.rivalSources) {
    const list = rivalByType.get(s.type) ?? [];
    list.push({ domain: s.domain, answers: s.answers });
    rivalByType.set(s.type, list);
  }
  const rivalDomainsByType = [...rivalByType.entries()]
    .map(([type, domains]) => ({ type, domains: [...domains].sort((a, b) => b.answers - a.answers).slice(0, 6) }))
    .sort((a, b) => (rivalTypeTotals[b.type] ?? 0) - (rivalTypeTotals[a.type] ?? 0));

  const citationDomains = report.citations?.domains ?? [];
  const categoryTopDomains = citationDomains.slice(0, 10).map((d) => ({
    domain: d.domain,
    type: d.type,
    responses: d.responses,
    questions: d.questions,
    urls: d.urls.slice(0, 2).map((u) => ({ url: u.url, title: u.title, responses: u.responses })),
  }));

  const byType = new Map<string, { domain: string; responses: number; url: string | null; title: string | null }[]>();
  for (const d of citationDomains) {
    const list = byType.get(d.type) ?? [];
    const topUrl = d.urls[0];
    list.push({ domain: d.domain, responses: d.responses, url: topUrl?.url ?? null, title: topUrl?.title ?? null });
    byType.set(d.type, list);
  }
  const topDomainsByType = [...byType.entries()]
    .map(([type, domains]) => ({ type, domains: [...domains].sort((a, b) => b.responses - a.responses).slice(0, 4) }))
    .sort((a, b) => sumBy(b.domains, (d) => d.responses) - sumBy(a.domains, (d) => d.responses));

  const ourCells = report.ourCells.map((c) => ({ model_id: c.model_id, mentions: c.mentions, trials: c.trials }));
  const cellBy = new Map(ourCells.map((c) => [c.model_id, c]));

  const missedSurfaces = report.surfaces
    .filter((s) => {
      const c = cellBy.get(s.model_id);
      return c ? c.trials > 0 && c.mentions === 0 : false;
    })
    .map((s) => {
      const cell = cellBy.get(s.model_id);
      const topDomains = citationDomains
        .map((d) => ({ domain: d.domain, responses: d.by_model.find((m) => m.model_id === s.model_id)?.responses ?? 0 }))
        .filter((d) => d.responses > 0)
        .sort((a, b) => b.responses - a.responses)
        .slice(0, 3);
      return {
        model_id: s.model_id,
        name: shortSurfaceLabel(s.model_id, s.name),
        mentions: cell?.mentions ?? 0,
        trials: cell?.trials ?? 0,
        topDomains,
      };
    });

  const questions = report.questions.map((q) => ({
    slug: q.slug,
    text: q.text,
    inclusionRate: q.inclusionRate ?? 0,
    missedSurfaces: q.models
      .filter((m) => m.trials > 0 && m.mentions === 0)
      .map((m) => shortSurfaceLabel(m.model_id)),
  }));

  const missedQuestions = questions.filter((q) => q.inclusionRate === 0);

  return {
    brand: {
      id: report.entity.id,
      name: report.entity.name,
      slug: report.entity.slug,
      website: report.entity.website,
    },
    category: { key: report.category?.key ?? '', name: report.category?.name ?? '' },
    weekLabel: report.weekStart ? weekLabel(report.weekStart) : '',
    weekStart: report.weekStart,
    methodologyVersion: report.methodologyVersion,
    rank: report.ourRank,
    totalBrands: report.totalBrands,
    score: report.ourScore,
    rival: report.rival
      ? { id: report.rival.id, name: report.rival.name, rank: report.rival.rank, score: report.rival.score }
      : null,
    hasCategoryMentions: report.hasCategoryMentions,
    ourTypeTotals,
    rivalTypeTotals,
    missingTypes,
    rivalDomainsByType,
    ourTopDomains: report.ourSources.slice(0, 10).map((s) => ({ domain: s.domain, type: s.type, answers: s.answers })),
    categoryTopDomains,
    topDomainsByType,
    surfaces: report.surfaces,
    ourCells,
    rivalCells: report.rivalCells ? report.rivalCells.map((c) => ({ model_id: c.model_id, mentions: c.mentions, trials: c.trials })) : null,
    missedSurfaces,
    questions,
    missedQuestions,
    coMentions: report.coMentions.map((c) => c.name),
    actions: report.actions,
  };
}

/** "지금 이 브랜드가 1위를 따라잡으려면 딱 이것부터" — one-screen copilot summary. */
export function buildCopilotInsight(ctx: AxContext): CopilotInsight {
  const first = ctx.actions[0] ?? null;
  const rivalName = ctx.rival?.name ?? null;
  const rivalScore = ctx.rival?.score ?? null;
  const gap = ctx.rival && ctx.score !== null ? Math.abs(ctx.rival.score - ctx.score) : null;
  const called = ctx.ourCells.filter((c) => c.mentions > 0).length;
  const mentions4w = sumBy(ctx.ourCells, (c) => c.mentions);
  const trials4w = sumBy(ctx.ourCells, (c) => c.trials);
  const totalQuestions = ctx.questions.length;
  const missedCount = ctx.missedQuestions.length;
  const topType = ctx.topDomainsByType.find((t) => t.type !== 'other') ?? ctx.topDomainsByType[0] ?? null;

  if (!ctx.hasCategoryMentions) {
    const headline = `${ctx.category.name} AI 답변에서 아직 ${josa(ctx.brand.name, '은/는')} 불리지 않았습니다 — 첫 등록부터`;
    const body = first
      ? `${first.title}. ${first.action}`
      : `${ctx.category.name} 답변이 가장 많이 읽는 출처 유형부터 확인해 ${ctx.brand.name} 정보를 등록하세요.`;
    const chips: CopilotChip[] = [{ label: '최근 4주 언급', value: `0/${formatNumber(ctx.ourCells[0]?.trials ?? 0)}회`, tone: 'neg' }];
    if (rivalName) chips.push({ label: '업종 1위', value: `${rivalName} ${formatScore(rivalScore)}점` });
    if (topType) chips.push({ label: '최다 인용 유형', value: typeLabel(topType.type), tone: 'data' });
    if (ctx.missedQuestions[0]) chips.push({ label: '먼저 공략할 질문', value: truncate(ctx.missedQuestions[0].text, 18) });
    return {
      zeroState: true,
      eyebrow: 'AI 코파일럿 인사이트',
      headline,
      body,
      chips,
      primaryActionId: first?.id ?? null,
      primaryActionLabel: first ? '✨ 이 처방으로 초안 만들기' : null,
    };
  }

  let headline: string;
  let body: string;
  if (ctx.rank === 1) {
    headline = rivalName
      ? `지금 ${ctx.category.name} AI 답변 1위 — 2위 ${josa(rivalName, '와/과')} ${formatScore(gap)}점 차이, 이 자리를 지키려면`
      : `지금 ${ctx.category.name} AI 답변 1위 — 이 자리를 지키려면`;
    body = first ? `${first.action} ${first.observation[0] ?? ''}`.trim() : '이번 주 인용된 출처를 최신으로 유지하세요.';
  } else {
    headline = rivalName
      ? `${ctx.category.name} ${ctx.rank ?? '—'}위 — 1위 ${rivalName}까지 ${formatScore(gap)}점, 딱 이것부터`
      : `${ctx.category.name} AI 답변에서 이름을 더 부르게 하려면 딱 이것부터`;
    body = first ? `${first.title}. ${first.action}` : '이번 주 부족한 출처 유형부터 채워 보세요.';
  }

  const chips: CopilotChip[] = [];
  if (ctx.missingTypes.length > 0) chips.push({ label: '1위에게만 있는 출처', value: ctx.missingTypes.slice(0, 2).map(typeLabel).join(' · '), tone: 'neg' });
  const channelCard = ctx.actions.find((a) => a.kind === 'channel');
  if (channelCard) chips.push({ label: '최다 인용 채널', value: truncate(channelCard.title.replace(/^이 업종 인기 인용처 /, ''), 30), tone: 'data' });
  chips.push({ label: 'AI 커버리지', value: ctx.surfaces.length > 0 ? `${called}/${ctx.surfaces.length}곳 불림` : '—', tone: called >= ctx.surfaces.length && called > 0 ? 'pos' : 'warn' });
  chips.push({ label: '4주 언급률', value: `${pct(mentions4w, trials4w)}% (${formatNumber(mentions4w)}/${formatNumber(trials4w)})`, tone: 'data' });
  if (totalQuestions > 0) chips.push({ label: '미언급 질문', value: `${missedCount}/${totalQuestions}개`, tone: missedCount > 0 ? 'neg' : 'pos' });

  return {
    zeroState: false,
    eyebrow: 'AI 코파일럿 인사이트',
    headline,
    body,
    chips,
    primaryActionId: first?.id ?? null,
    primaryActionLabel: first ? '✨ 이 처방으로 초안 만들기' : null,
  };
}

export { typeExample, typeLabel };
