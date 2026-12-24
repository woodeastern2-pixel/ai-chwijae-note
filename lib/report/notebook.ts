import type { NoteReport } from './buildNote';
import { shortSurfaceLabel, typeLabel } from '../genrank/labels';
import { josaSuffix, pct, truncate, weekLabel } from './format';

/**
 * 「내 취재수첩」 — 브라우저 localStorage에 저장되는 주간 기사 마감 체크리스트 + 재방문 변화 추적.
 * 키: ai-chwijae-note:notebook:v1
 *
 * 이 모듈은 순수 함수만 둔다(저장소 접근은 components/notebook/* 가 담당).
 */

export const NOTEBOOK_KEY = 'ai-chwijae-note:notebook:v1';
export const NOTEBOOK_VERSION = 1 as const;
/** 같은 탭 안에서 수첩이 바뀌었을 때 다른 컴포넌트(상단 수첩 바)에 알리는 이벤트 이름 (storage 이벤트는 다른 탭에만 간다). */
export const NOTEBOOK_SYNC_EVENT = 'ai-chwijae-note:notebook-updated';

export type CheckKind = 'source' | 'draft' | 'page';

export interface ChecklistItem {
  id: string;
  kind: CheckKind;
  /** 이번 주 발행/수정할 것 — 짧은 제목 */
  title: string;
  detail: string;
  href?: string | null;
}

export interface NotebookItem extends ChecklistItem {
  done: boolean;
  updatedAt: string | null;
}

export interface BrandSnapshot {
  weekStart: string;
  categoryKey: string | null;
  categoryName: string | null;
  rank: number | null;
  totalBrands: number | null;
  score: number | null;
  mentions4w: number;
  trials4w: number;
  inclusionRate: number | null;
  savedAt: string;
}

export interface BrandNotebook {
  id: string;
  slug: string;
  name: string;
  lastOpenedAt: string;
  snapshot: BrandSnapshot;
  /** 직전 열람 때의 스냅샷 — 현재 값과 비교(diff)하는 기준 */
  previousSnapshot: BrandSnapshot | null;
  checklist: NotebookItem[];
  visits: number;
  openedWeeks: string[];
  /** v7 — 질문별 「고친 초안」 마지막 기록(충족도·본문·그때의 순위/언급). 다시 열었을 때 변동 배지에 쓴다. */
  drafts?: Record<string, DraftProgressEntry>;
}

/** v7 — 질문별 고친 초안 마지막 기록 (localStorage 전용) */
export interface DraftProgressEntry {
  matched: number;
  total: number;
  /** 사용자가 마지막으로 보던 고친 초안 본문 */
  text: string;
  /** 그때의 스냅샷 값 — 다시 열었을 때 변동을 비교한다 */
  rank: number | null;
  mentions4w: number;
  trials4w: number;
  at: string;
}

export interface NotebookState {
  version: typeof NOTEBOOK_VERSION;
  brands: Record<string, BrandNotebook>;
}

export const KIND_LABEL: Record<CheckKind, string> = {
  source: '취재원',
  draft: '초안',
  page: '페이지',
};

export function emptyNotebook(): NotebookState {
  return { version: NOTEBOOK_VERSION, brands: {} };
}

export function parseNotebook(raw: string | null): NotebookState {
  if (!raw) return emptyNotebook();
  try {
    const parsed = JSON.parse(raw) as Partial<NotebookState> | null;
    if (!parsed || typeof parsed !== 'object' || parsed.version !== NOTEBOOK_VERSION || typeof parsed.brands !== 'object' || parsed.brands === null) {
      return emptyNotebook();
    }
    const brands: Record<string, BrandNotebook> = {};
    for (const [id, value] of Object.entries(parsed.brands)) {
      if (!value || typeof value !== 'object') continue;
      const b = value as Partial<BrandNotebook>;
      if (!b.snapshot || typeof b.snapshot !== 'object') continue;
      brands[id] = {
        id: b.id ?? id,
        slug: b.slug ?? '',
        name: b.name ?? '',
        lastOpenedAt: b.lastOpenedAt ?? '',
        snapshot: b.snapshot as BrandSnapshot,
        previousSnapshot: (b.previousSnapshot as BrandSnapshot | null) ?? null,
        checklist: Array.isArray(b.checklist) ? (b.checklist as NotebookItem[]) : [],
        visits: typeof b.visits === 'number' ? b.visits : 0,
        openedWeeks: Array.isArray(b.openedWeeks) ? b.openedWeeks : [],
        drafts: parseDrafts(b.drafts),
      };
    }
    return { version: NOTEBOOK_VERSION, brands };
  } catch {
    return emptyNotebook();
  }
}

export function serializeNotebook(state: NotebookState): string {
  return JSON.stringify(state);
}

function parseDrafts(raw: unknown): Record<string, DraftProgressEntry> {
  const out: Record<string, DraftProgressEntry> = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [slug, value] of Object.entries(raw as Record<string, unknown>)) {
    if (!value || typeof value !== 'object') continue;
    const v = value as Partial<DraftProgressEntry>;
    if (typeof v.matched !== 'number' || typeof v.total !== 'number' || typeof v.at !== 'string') continue;
    out[slug] = {
      matched: v.matched,
      total: v.total,
      text: typeof v.text === 'string' ? v.text : '',
      rank: typeof v.rank === 'number' ? v.rank : null,
      mentions4w: typeof v.mentions4w === 'number' ? v.mentions4w : 0,
      trials4w: typeof v.trials4w === 'number' ? v.trials4w : 0,
      at: v.at,
    };
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* v7 — 내 취재수첩 지난 스냅샷 비교 (고친 초안 충족도·언급 수·순위)       */
/* ------------------------------------------------------------------ */

export interface SaveDraftProgressInput {
  brandId: string;
  brandSlug: string;
  brandName: string;
  snapshot: BrandSnapshot;
  questionSlug: string;
  matched: number;
  total: number;
  text: string;
  now?: Date;
}

export interface SaveDraftProgressResult {
  state: NotebookState;
  /** 같은 질문의 직전 기록 — 없으면 첫 기록(null) */
  previous: DraftProgressEntry | null;
  current: DraftProgressEntry;
}

/** 고친 초안의 충족도·본문·그때의 순위/언급을 브랜드 수첩에 기록한다. */
export function saveDraftProgress(state: NotebookState, input: SaveDraftProgressInput): SaveDraftProgressResult {
  const now = input.now ?? new Date();
  const existing = state.brands[input.brandId] ?? null;
  const previous = existing?.drafts?.[input.questionSlug] ?? null;
  const current: DraftProgressEntry = {
    matched: input.matched,
    total: input.total,
    text: input.text,
    rank: input.snapshot.rank,
    mentions4w: input.snapshot.mentions4w,
    trials4w: input.snapshot.trials4w,
    at: now.toISOString(),
  };
  const drafts = { ...(existing?.drafts ?? {}), [input.questionSlug]: current };
  const notebook: BrandNotebook = existing
    ? { ...existing, drafts }
    : {
        id: input.brandId,
        slug: input.brandSlug,
        name: input.brandName,
        lastOpenedAt: now.toISOString(),
        snapshot: input.snapshot,
        previousSnapshot: null,
        checklist: [],
        visits: 0,
        openedWeeks: input.snapshot.weekStart ? [input.snapshot.weekStart] : [],
        drafts,
      };
  return {
    state: { version: NOTEBOOK_VERSION, brands: { ...state.brands, [input.brandId]: notebook } },
    previous,
    current,
  };
}

export function getDraftProgress(state: NotebookState, brandId: string, questionSlug: string): DraftProgressEntry | null {
  return state.brands[brandId]?.drafts?.[questionSlug] ?? null;
}

/* ------------------------------------------------------------------ */
/* 스냅샷 · diff                                                       */
/* ------------------------------------------------------------------ */

export function snapshotFromReport(report: NoteReport, now: Date = new Date()): BrandSnapshot {
  const s = report.scoreSummary;
  return {
    weekStart: report.weekStart,
    categoryKey: report.category?.key ?? null,
    categoryName: report.category?.name ?? null,
    rank: report.ourRank,
    totalBrands: report.totalBrands,
    score: report.ourScore,
    mentions4w: s.mentions_4w ?? 0,
    trials4w: s.trials_4w ?? 0,
    inclusionRate: s.trials_4w > 0 ? (s.mentions_4w ?? 0) / s.trials_4w : null,
    savedAt: now.toISOString(),
  };
}

export interface SnapshotDiff {
  hasPrevious: boolean;
  weekChanged: boolean;
  previousWeekStart: string | null;
  /** 양수 = 순위 상승 (예: 3위 → 2위 = +1) */
  rankDelta: number | null;
  scoreDelta: number | null;
  /** 퍼센트포인트 차이 (예: 30.8% → 35.0% = +4.2) */
  rateDeltaPp: number | null;
}

export function diffSnapshots(previous: BrandSnapshot | null | undefined, current: BrandSnapshot): SnapshotDiff {
  if (!previous) {
    return { hasPrevious: false, weekChanged: false, previousWeekStart: null, rankDelta: null, scoreDelta: null, rateDeltaPp: null };
  }
  const rankDelta = previous.rank !== null && current.rank !== null ? previous.rank - current.rank : null;
  const scoreDelta = previous.score !== null && current.score !== null ? Number((current.score - previous.score).toFixed(1)) : null;
  const prevRate = previous.inclusionRate ?? (previous.trials4w > 0 ? previous.mentions4w / previous.trials4w : null);
  const curRate = current.inclusionRate ?? (current.trials4w > 0 ? current.mentions4w / current.trials4w : null);
  const rateDeltaPp = prevRate !== null && curRate !== null ? Number(((curRate - prevRate) * 100).toFixed(1)) : null;
  return {
    hasPrevious: true,
    weekChanged: previous.weekStart !== current.weekStart,
    previousWeekStart: previous.weekStart,
    rankDelta,
    scoreDelta,
    rateDeltaPp,
  };
}

export interface TrendDelta {
  previousWeekStart: string;
  rankDelta: number | null;
}

/** 직전 에디션과의 순위 차이 — GenRank 4주 추이(trend)의 마지막 두 점에서 계산. */
export function trendDelta(trend: { week_start: string; rank: number; total: number }[]): TrendDelta | null {
  if (!trend || trend.length < 2) return null;
  const prev = trend[trend.length - 2];
  const cur = trend[trend.length - 1];
  return { previousWeekStart: prev.week_start, rankDelta: prev.rank - cur.rank };
}

/* ------------------------------------------------------------------ */
/* 다음 에디션 D-N                                                     */
/* ------------------------------------------------------------------ */

const DAY_MS = 24 * 60 * 60 * 1000;

/** week_start(일요일) 다음 에디션은 7일 뒤 일요일 00:00 KST. */
export function nextEditionMs(weekStart: string): number {
  const base = Date.parse(`${weekStart}T00:00:00+09:00`);
  if (Number.isNaN(base)) return Number.NaN;
  return base + 7 * DAY_MS;
}

/** 다음 에디션 날짜 "2026-12-27" */
export function nextEditionDate(weekStart: string): string {
  const ms = nextEditionMs(weekStart);
  if (Number.isNaN(ms)) return '';
  const kst = new Date(ms + 9 * 60 * 60 * 1000);
  return kst.toISOString().slice(0, 10);
}

/** 다음 에디션까지 남은 날 (올림). 지났으면 0. */
export function daysToNextEdition(weekStart: string, nowMs: number = Date.now()): number {
  const next = nextEditionMs(weekStart);
  if (Number.isNaN(next)) return 0;
  return Math.max(0, Math.ceil((next - nowMs) / DAY_MS));
}

/** "2026-52주" → "2026-52호" (신문 발행호 표기) */
export function issueLabel(weekStart: string): string {
  return weekLabel(weekStart).replace(/주$/, '호');
}

/* ------------------------------------------------------------------ */
/* 주간 마감 체크리스트                                                 */
/* ------------------------------------------------------------------ */

export function buildChecklist(report: NoteReport): ChecklistItem[] {
  const items: ChecklistItem[] = [];
  const rivalTag = report.rival ? `${report.rival.rank === 1 ? '1위' : `${report.rival.rank}위`} ${report.rival.name}` : '1위';

  // 1) 취재원 — 1위만 인용하는 사각지대 도메인 (최대 3곳)
  const ourDomains = new Set(report.ourSources.map((s) => s.domain));
  const blindSpots = report.rivalSources
    .filter((s) => !ourDomains.has(s.domain) && s.answers > 0)
    .sort((a, b) => b.answers - a.answers)
    .slice(0, 3);
  for (const spot of blindSpots) {
    items.push({
      id: `source:${spot.domain}`,
      kind: 'source',
      title: `${spot.domain}에 우리 정보 보강`,
      detail: `${typeLabel(spot.type)} 유형 · ${rivalTag}만 인용 ${spot.answers}회 · 우리 답변 인용 0회`,
      href: null,
    });
  }
  if (blindSpots.length === 0 && report.ourSources.length > 0) {
    const top = report.ourSources[0];
    items.push({
      id: `source:${top.domain}`,
      kind: 'source',
      title: `상위 취재원 ${top.domain} 최신성 점검`,
      detail: `${typeLabel(top.type)} 유형 · 우리 답변 ${top.answers}회 인용 · 이름·주소·가격 표기 최신 확인`,
      href: null,
    });
  }

  // 2) 초안 — 미언급 질문 중 수요(rankScore)가 높은 질문 2개
  const candidates = [...report.questions]
    .filter((q) => q.status === 'active' && (q.inclusionRate ?? 0) < 1)
    .sort((a, b) => {
      const ar = a.inclusionRate ?? 0;
      const br = b.inclusionRate ?? 0;
      if (ar !== br) return ar - br;
      return (b.rankScore ?? 0) - (a.rankScore ?? 0);
    })
    .slice(0, 2);
  for (const q of candidates) {
    const missed = q.models.filter((m) => m.trials > 0 && m.mentions === 0).map((m) => shortSurfaceLabel(m.model_id));
    items.push({
      id: `draft:${q.slug}`,
      kind: 'draft',
      title: `초안 발행 — “${truncate(q.text, 30)}”`,
      detail: `우리 언급률 ${pct(q.inclusionRate ?? 0, 1)}%${missed.length > 0 ? ` · 미언급 AI: ${missed.slice(0, 4).join(', ')}${missed.length > 4 ? ` 외 ${missed.length - 4}곳` : ''}` : ''}`,
      href: null,
    });
  }

  // 2-1) 빨간펜 초안 — 이번 주 응답 원문이 있는 질문 중 AI가 우리를 덜 언급한 질문 2개
  const currentResults = new Map(
    report.questionResults
      .filter((r) => r.weekStart === report.weekStart && r.methodologyVersion === report.methodologyVersion)
      .map((r) => [r.slug, r]),
  );
  const redpenCandidates = report.questions
    .filter((q) => q.status !== 'retired' && currentResults.has(q.slug))
    .sort((a, b) => (a.inclusionRate ?? 0) - (b.inclusionRate ?? 0) || (b.rankScore ?? 0) - (a.rankScore ?? 0))
    .slice(0, 2);
  for (const q of redpenCandidates) {
    const qr = currentResults.get(q.slug)!;
    const called = qr.surfaces.filter((s) => s.mentionsUs).length;
    items.push({
      id: `redpen:${q.slug}`,
      kind: 'draft',
      title: `빨간펜 초안 — “${truncate(q.text, 30)}”`,
      detail: `AI ${qr.surfaces.length}곳 중 ${called}곳 언급 · 홈페이지 FAQ 문장 초안 복사·발행`,
      href: null,
    });
  }

  // 3) 페이지 — 공식 홈페이지 실시간 AI 가독성 진단·보강
  const website = report.entity.website;
  items.push({
    id: 'page:audit',
    kind: 'page',
    title: '공식 홈페이지 AI 가독성 진단 · 보강',
    detail: website
      ? `${website} — 메타·JSON-LD·FAQ 보강안을 적용하고 다시 진단`
      : '홈페이지 주소로 실시간 진단 — JSON-LD·FAQ 보강안 생성',
    href: null,
  });

  return items;
}

/** 저장된 체크 상태를 새 체크리스트에 병합한다(같은 id의 완료 여부는 유지). */
export function mergeChecklist(stored: NotebookItem[] | undefined, fresh: ChecklistItem[]): NotebookItem[] {
  const byId = new Map((stored ?? []).map((item) => [item.id, item]));
  return fresh.map((item) => {
    const prev = byId.get(item.id);
    return {
      ...item,
      done: prev?.done ?? false,
      updatedAt: prev?.updatedAt ?? null,
    };
  });
}

export interface Progress {
  done: number;
  total: number;
  percent: number;
  byKind: Record<CheckKind, { done: number; total: number }>;
}

export function progressOf(items: NotebookItem[]): Progress {
  const byKind: Progress['byKind'] = {
    source: { done: 0, total: 0 },
    draft: { done: 0, total: 0 },
    page: { done: 0, total: 0 },
  };
  let done = 0;
  for (const item of items) {
    byKind[item.kind] ??= { done: 0, total: 0 };
    byKind[item.kind].total += 1;
    if (item.done) {
      done += 1;
      byKind[item.kind].done += 1;
    }
  }
  const total = items.length;
  return { done, total, percent: total > 0 ? Math.round((done / total) * 100) : 0, byKind };
}

export interface RecordVisitInput {
  id: string;
  slug: string;
  name: string;
  snapshot: BrandSnapshot;
  checklist: ChecklistItem[];
  now?: Date;
}

export interface RecordVisitResult {
  state: NotebookState;
  notebook: BrandNotebook;
  diff: SnapshotDiff;
}

/** 브랜드 열람 기록: 체크리스트 병합 + 스냅샷 저장 + 직전 스냅샷과 diff 계산.
 *  같은 주에 다시 열면 저장된 주차 스냅샷은 그대로 두고(그 주 안의 변화 없음), 새 주차면 직전 스냅샷을 previousSnapshot으로 옮긴다. */
export function recordVisit(state: NotebookState, input: RecordVisitInput): RecordVisitResult {
  const now = input.now ?? new Date();
  const existing = state.brands[input.id] ?? null;
  const fresh = mergeChecklist(existing?.checklist, input.checklist);
  const sameWeek = Boolean(existing && existing.snapshot.weekStart === input.snapshot.weekStart);
  const prevSnapshot = sameWeek ? (existing?.previousSnapshot ?? null) : (existing?.snapshot ?? null);
  const snapshot = sameWeek && existing ? existing.snapshot : input.snapshot;
  const diff = diffSnapshots(prevSnapshot, input.snapshot);
  const notebook: BrandNotebook = {
    id: input.id,
    slug: input.slug,
    name: input.name,
    lastOpenedAt: now.toISOString(),
    snapshot,
    previousSnapshot: prevSnapshot,
    checklist: fresh,
    visits: (existing?.visits ?? 0) + 1,
    openedWeeks: Array.from(new Set([...(existing?.openedWeeks ?? []), input.snapshot.weekStart])),
    drafts: existing?.drafts ?? {},
  };
  return {
    state: { version: NOTEBOOK_VERSION, brands: { ...state.brands, [input.id]: notebook } },
    notebook,
    diff,
  };
}

/** 체크 토글 — 해당 항목의 done을 뒤집고 updatedAt을 기록한다. */
export function toggleCheck(state: NotebookState, brandId: string, itemId: string, now: Date = new Date()): NotebookState {
  const brand = state.brands[brandId];
  if (!brand) return state;
  const checklist = brand.checklist.map((item) =>
    item.id === itemId ? { ...item, done: !item.done, updatedAt: now.toISOString() } : item,
  );
  return { ...state, brands: { ...state.brands, [brandId]: { ...brand, checklist } } };
}

/** 통합 마감표에 항목을 저장한다(브라우저 localStorage 전용 — 빨간펜 초안 저장 등). */
export interface SaveChecklistItemInput {
  brandId: string;
  brandSlug: string;
  brandName: string;
  snapshot: BrandSnapshot;
  item: ChecklistItem;
  now?: Date;
}

export function saveChecklistItem(state: NotebookState, input: SaveChecklistItemInput): NotebookState {
  const now = input.now ?? new Date();
  const existing = state.brands[input.brandId] ?? null;
  const prev = existing?.checklist.find((i) => i.id === input.item.id) ?? null;
  const saved: NotebookItem = {
    ...input.item,
    done: prev?.done ?? false,
    updatedAt: now.toISOString(),
  };
  const checklist = existing
    ? prev
      ? existing.checklist.map((i) => (i.id === saved.id ? { ...i, ...saved, done: i.done } : i))
      : [...existing.checklist, saved]
    : [saved];
  const snapshot = input.snapshot.weekStart ? { ...input.snapshot, savedAt: now.toISOString() } : input.snapshot;
  const notebook: BrandNotebook = existing
    ? { ...existing, checklist }
    : {
        id: input.brandId,
        slug: input.brandSlug,
        name: input.brandName,
        lastOpenedAt: now.toISOString(),
        snapshot,
        previousSnapshot: null,
        checklist,
        visits: 0,
        openedWeeks: snapshot.weekStart ? [snapshot.weekStart] : [],
        drafts: {},
      };
  return { version: NOTEBOOK_VERSION, brands: { ...state.brands, [input.brandId]: notebook } };
}

/** 최근 열람 순 브랜드 목록 (홈 「내 취재수첩」 바). */
export function recentBrands(state: NotebookState, limit = 4): BrandNotebook[] {
  return Object.values(state.brands)
    .sort((a, b) => Date.parse(b.lastOpenedAt || '0') - Date.parse(a.lastOpenedAt || '0'))
    .slice(0, limit);
}

/** 편집국 노트 한 줄 문구 헬퍼 */
export function visitHeadline(notebook: BrandNotebook): string {
  const p = progressOf(notebook.checklist);
  return `${notebook.name}${josaSuffix(notebook.name, '은/는')} ${issueLabel(notebook.snapshot.weekStart)} 기준 ${notebook.snapshot.rank !== null ? `${notebook.snapshot.rank}위` : '순위 밖'} · 마감표 ${p.done}/${p.total}`;
}
