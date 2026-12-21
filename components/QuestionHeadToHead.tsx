'use client';

import { useEffect, useMemo, useState } from 'react';
import type { NoteContender, NoteQuestionView, NoteRival, NoteSurface } from '@/lib/report/buildNote';
import { buildHeadToHead, type H2HQuestion, type H2HVerdict, type RivalQuestionStat } from '@/lib/report/headToHead';
import { formatScore } from '@/lib/report/format';

interface QuestionHeadToHeadProps {
  ourName: string;
  ourQuestions: NoteQuestionView[];
  surfaces: NoteSurface[];
  rival: NoteRival | null;
  rivalQuestions: RivalQuestionStat[] | null;
  contenders: NoteContender[];
  demo: boolean;
  onDraft: (slug: string) => void;
  onAudit: (questionText: string) => void;
}

type FilterId = 'all' | H2HVerdict;

const VERDICT_STYLE: Record<H2HVerdict, string> = {
  win: 'bg-pos-soft text-pos-text ring-pos-line',
  tie: 'bg-fill-2 text-fg-soft ring-line',
  'rival-only': 'bg-neg-soft text-neg-text ring-neg-line',
  'rival-ahead': 'bg-warn-soft text-warn-text ring-warn-line',
};

const VERDICT_ICON: Record<H2HVerdict, string> = {
  win: '🏆',
  tie: '🤝',
  'rival-only': '🥇',
  'rival-ahead': '⚠️',
};

interface CompareApiResponse {
  ok: boolean;
  rival?: { id: string; slug: string; name: string };
  questions?: RivalQuestionStat[];
  error?: { code: string; message: string };
}

function pctLabel(rate: number): string {
  return `${Math.round(rate * 100)}%`;
}

export function QuestionHeadToHead({
  ourName,
  ourQuestions,
  surfaces,
  rival,
  rivalQuestions,
  contenders,
  demo,
  onDraft,
  onAudit,
}: QuestionHeadToHeadProps) {
  const defaultRivalId = rival?.id ?? '';
  const [selectedId, setSelectedId] = useState<string>(defaultRivalId);
  const [loaded, setLoaded] = useState<Record<string, RivalQuestionStat[]>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<FilterId>('all');

  // 노트(브랜드·업종)가 바뀌면 기본 경쟁사로 되돌린다.
  useEffect(() => {
    setSelectedId(defaultRivalId);
    setLoaded({});
    setError(null);
    setFilter('all');
  }, [defaultRivalId]);

  const options = useMemo(() => {
    const list: { id: string; name: string; rank: number; score: number }[] = [];
    if (rival) list.push({ id: rival.id, name: rival.name, rank: rival.rank, score: rival.score });
    for (const c of contenders) {
      if (!list.some((x) => x.id === c.id)) list.push({ id: c.id, name: c.name, rank: c.rank, score: c.score });
    }
    return list;
  }, [rival, contenders]);

  const activeMeta = options.find((o) => o.id === selectedId) ?? null;
  const activeStats = selectedId === defaultRivalId ? rivalQuestions : (loaded[selectedId] ?? null);

  async function selectRival(id: string) {
    setSelectedId(id);
    setError(null);
    setFilter('all');
    if (id === defaultRivalId || loaded[id]) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/compare?rivalId=${encodeURIComponent(id)}${demo ? '&demo=1' : ''}`);
      const data = (await res.json()) as CompareApiResponse;
      if (!res.ok || !data.ok || !data.questions) {
        setError(data.error?.message ?? '경쟁사 질문 데이터를 불러오지 못했습니다.');
        setLoaded((prev) => ({ ...prev, [id]: [] }));
      } else {
        setLoaded((prev) => ({ ...prev, [id]: data.questions as RivalQuestionStat[] }));
      }
    } catch {
      setError('경쟁사 질문 데이터를 불러오지 못했습니다. 잠시 뒤 다시 시도해 주세요.');
      setLoaded((prev) => ({ ...prev, [id]: [] }));
    } finally {
      setLoading(false);
    }
  }

  const h2h = useMemo(
    () =>
      buildHeadToHead({
        ourQuestions: ourQuestions.map((q) => ({
          slug: q.slug,
          text: q.text,
          intent: q.intent,
          status: q.status,
          rankScore: q.rankScore,
          inclusionRate: q.inclusionRate,
          meanRank: q.meanRank,
          models: q.models.map((m) => ({ model_id: m.model_id, mentions: m.mentions, trials: m.trials, mean_rank: m.mean_rank })),
        })),
        rivalQuestions: activeStats,
        surfaces: surfaces.map((s) => ({ model_id: s.model_id, name: s.name })),
        rival: activeMeta ? { name: activeMeta.name, rank: activeMeta.rank } : null,
      }),
    [ourQuestions, activeStats, surfaces, activeMeta],
  );

  const rivalLabel = activeMeta ? (activeMeta.rank === 1 ? `1위 ${activeMeta.name}` : `${activeMeta.rank}위 ${activeMeta.name}`) : '경쟁사';
  const filters: { id: FilterId; label: string; count: number; icon: string }[] = [
    { id: 'all', label: '전체 질문', count: h2h.totalQuestions, icon: '📋' },
    { id: 'win', label: '우리가 이긴 질문', count: h2h.counts.win, icon: '🏆' },
    { id: 'tie', label: '비긴 질문', count: h2h.counts.tie, icon: '🤝' },
    { id: 'rival-only', label: '1위만 불린 질문', count: h2h.counts.rivalOnly, icon: '🥇' },
    { id: 'rival-ahead', label: '1위 우세 (둘 다 불림)', count: h2h.counts.rivalAhead, icon: '⚠️' },
  ];

  const shown = h2h.questions.filter((q) => (filter === 'all' ? true : q.verdict === filter));

  if (!rival && options.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-line px-4 py-5 text-sm text-fg-soft">
        같은 업종 순위 데이터가 없어 1:1 질문별 승패 비교를 만들지 못했습니다.
      </p>
    );
  }

  return (
    <section className="space-y-4" aria-label="1대1 질문별 승패 비교">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-fg-muted">1:1 Question Duel</p>
          <h2 className="mt-1 font-display text-xl font-bold text-fg sm:text-2xl">
            <span className="text-gradient">{ourName}</span> vs {rivalLabel} — 질문별 승패
          </h2>
          <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-fg-soft">
            같은 업종 질문마다 <strong className="text-fg">최근 4주 동안 누가 더 자주 불렸는지</strong>를 1:1로 대조합니다. 우리가 이긴 질문·비긴 질문·1위만 불린 질문을 걸러 보고,
            가장 먼저 뒤집을 수 있는 <strong className="text-fg">역전 후보 질문 Top 3</strong>부터 공략하세요.
          </p>
        </div>
        <label className="flex shrink-0 items-center gap-2 text-xs text-fg-soft">
          <span className="font-mono text-[11px] uppercase tracking-wider text-fg-muted">경쟁사</span>
          <select
            aria-label="1:1 비교할 경쟁사 선택"
            value={selectedId}
            onChange={(event) => void selectRival(event.target.value)}
            className="max-w-[15rem] rounded-xl border border-line bg-surface px-3 py-1.5 text-[13px] font-medium text-fg outline-none transition-colors focus:border-accent/60"
          >
            {options.map((o) => (
              <option key={o.id} value={o.id}>
                {o.rank}위 · {o.name} ({formatScore(o.score)}점)
              </option>
            ))}
          </select>
        </label>
      </div>

      {loading ? (
        <p className="rounded-xl border border-line bg-fill-1 px-3 py-2 text-xs text-fg-soft">경쟁사 질문 데이터를 불러오는 중…</p>
      ) : null}
      {error ? (
        <p className="rounded-xl border border-warn-line bg-warn-soft px-3 py-2 text-xs leading-relaxed text-warn-text">{error}</p>
      ) : null}

      {!h2h.available ? (
        <p className="rounded-xl border border-dashed border-line px-4 py-5 text-sm leading-relaxed text-fg-soft">
          {activeMeta ? `${activeMeta.name}의 질문별 데이터를 불러오지 못해 1:1 승패를 계산하지 못했습니다.` : '비교할 경쟁사를 고르면 질문별 승패가 여기에 표시됩니다.'}
          {' '}다른 경쟁사를 선택해 보세요.
        </p>
      ) : (
        <>
          {/* summary chips */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="tnum inline-flex items-center gap-1.5 rounded-lg bg-pos-soft px-2.5 py-1 text-[12px] font-semibold text-pos-text ring-1 ring-pos-line">
              🏆 우리 우세 <strong>{h2h.counts.win}</strong>
            </span>
            <span className="tnum inline-flex items-center gap-1.5 rounded-lg bg-fill-2 px-2.5 py-1 text-[12px] font-semibold text-fg-soft ring-1 ring-line">
              🤝 비김 <strong>{h2h.counts.tie}</strong>
              <span className="font-normal text-fg-muted">(둘 다 0회 {h2h.counts.tieZero})</span>
            </span>
            <span className="tnum inline-flex items-center gap-1.5 rounded-lg bg-neg-soft px-2.5 py-1 text-[12px] font-semibold text-neg-text ring-1 ring-neg-line">
              🥇 1위만 불림 <strong>{h2h.counts.rivalOnly}</strong>
            </span>
            <span className="tnum inline-flex items-center gap-1.5 rounded-lg bg-warn-soft px-2.5 py-1 text-[12px] font-semibold text-warn-text ring-1 ring-warn-line">
              ⚠️ 1위 우세 <strong>{h2h.counts.rivalAhead}</strong>
            </span>
            <span className="tnum ml-auto font-mono text-[11px] text-fg-muted">질문 {h2h.totalQuestions}개 · 4주 언급률 기준</span>
          </div>

          {/* reversal top 3 */}
          {h2h.reversalTop.length > 0 ? (
            <div>
              <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="font-display text-[15px] font-bold text-fg">🎯 가장 먼저 공략할 역전 후보 질문 Top {h2h.reversalTop.length}</h3>
                <span className="font-mono text-[11px] text-fg-muted">우리 언급·낮은 격차·질문 수요·AI별 우위 순</span>
              </div>
              <div className="grid gap-3 lg:grid-cols-3">
                {h2h.reversalTop.map((q, index) => (
                  <article key={q.slug} className="flex flex-col rounded-2xl border border-accent/35 bg-gradient-to-br from-accent/[0.09] via-surface/70 to-transparent p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="num-gradient font-display text-2xl font-extrabold leading-none text-transparent">0{index + 1}</span>
                      <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ${VERDICT_STYLE[q.verdict]}`}>
                        {VERDICT_ICON[q.verdict]} {q.verdictLabel}
                      </span>
                    </div>
                    <h4 className="mt-2.5 text-[14px] font-bold leading-snug text-fg">“{q.text}”</h4>
                    <div className="mt-2 grid grid-cols-2 gap-2 text-[11.5px]">
                      <div className="rounded-lg border border-line bg-fill-1 px-2 py-1.5">
                        <p className="font-mono text-[10.5px] uppercase tracking-wider text-fg-muted">우리</p>
                        <p className="tnum font-display text-base font-bold text-fg">{pctLabel(q.ourInclusion)}</p>
                      </div>
                      <div className="rounded-lg border border-line bg-fill-1 px-2 py-1.5">
                        <p className="font-mono text-[10.5px] uppercase tracking-wider text-fg-muted">{activeMeta?.rank === 1 ? '1위' : `${activeMeta?.rank ?? ''}위`}</p>
                        <p className="tnum font-display text-base font-bold text-fg">{pctLabel(q.rivalInclusion)}</p>
                      </div>
                    </div>
                    <ul className="mt-2.5 flex-1 space-y-1 text-[12px] leading-relaxed text-fg-soft">
                      {q.reversalReasons.map((reason, i) => (
                        <li key={i} className="flex gap-1.5">
                          <span className="text-accent">·</span>
                          <span>{reason}</span>
                        </li>
                      ))}
                    </ul>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => onDraft(q.slug)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-accent-strong to-accent px-3 py-1.5 text-[12px] font-semibold text-white transition-all hover:brightness-110 active:scale-[0.98]"
                      >
                        ✨ 초안 생성
                      </button>
                      <button
                        type="button"
                        onClick={() => onAudit(q.text)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-fill-2 px-3 py-1.5 text-[12px] font-medium text-fg-soft transition-colors hover:border-line-strong hover:text-fg"
                      >
                        🔬 이 질문으로 페이지 진단
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          ) : null}

          {/* filters */}
          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="질문 승패 필터">
            {filters.map((f) => {
              const active = filter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(f.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12px] font-semibold transition-colors ${
                    active ? 'border-accent/60 bg-accent/15 text-fg' : 'border-line bg-fill-1 text-fg-soft hover:border-line-strong hover:text-fg'
                  }`}
                >
                  <span aria-hidden="true">{f.icon}</span>
                  {f.label}
                  <span className="tnum font-mono text-[11px] text-fg-muted">{f.count}</span>
                </button>
              );
            })}
          </div>

          {/* question list */}
          {shown.length === 0 ? (
            <p className="rounded-xl border border-dashed border-line px-4 py-5 text-sm text-fg-soft">이 분류에 해당하는 질문이 없습니다. 다른 필터를 눌러 보세요.</p>
          ) : (
            <ul className="space-y-2.5">
              {shown.map((q) => (
                <HeadToHeadRow key={q.slug} q={q} rivalName={activeMeta?.name ?? '경쟁사'} rivalRank={activeMeta?.rank ?? null} onDraft={onDraft} onAudit={onAudit} />
              ))}
            </ul>
          )}

          {/* per-AI tally */}
          {h2h.modelTally.length > 0 ? (
            <div className="rounded-2xl border border-line bg-surface/50 p-4">
              <h3 className="text-sm font-semibold text-fg">AI 서비스별 질문 승패</h3>
              <p className="mb-2.5 mt-0.5 text-xs text-fg-soft">같은 질문에서 각 AI가 어느 브랜드를 더 자주 불렀는지 집계했습니다.</p>
              <div className="flex flex-wrap gap-1.5">
                {h2h.modelTally.map((m) => (
                  <span key={m.model_id} className="tnum inline-flex items-center gap-1.5 rounded-lg border border-line bg-fill-1 px-2.5 py-1 text-[11.5px]">
                    <span className="font-semibold text-fg">{m.name}</span>
                    <span className="text-pos-text">우리 {m.ourWins}</span>
                    <span className="text-neg-text">1위 {m.rivalWins}</span>
                    <span className="text-fg-muted">무 {m.ties}</span>
                  </span>
                ))}
              </div>
            </div>
          ) : null}
        </>
      )}
    </section>
  );
}

function HeadToHeadRow({
  q,
  rivalName,
  rivalRank,
  onDraft,
  onAudit,
}: {
  q: H2HQuestion;
  rivalName: string;
  rivalRank: number | null;
  onDraft: (slug: string) => void;
  onAudit: (questionText: string) => void;
}) {
  const rivalTag = rivalRank === 1 ? '1위' : rivalRank ? `${rivalRank}위` : '경쟁사';
  const ourWidth = Math.round(Math.max(0, Math.min(1, q.ourInclusion)) * 100);
  const rivalWidth = Math.round(Math.max(0, Math.min(1, q.rivalInclusion)) * 100);
  return (
    <li className={`rounded-xl border bg-surface/60 p-3.5 sm:p-4 ${q.verdict === 'win' ? 'border-pos-line/70' : q.verdict === 'rival-only' ? 'border-neg-line/70' : 'border-line'}`}>
      <div className="flex flex-wrap items-center gap-2">
        <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ${VERDICT_STYLE[q.verdict]}`}>
          {VERDICT_ICON[q.verdict]} {q.verdictLabel}
        </span>
        {q.rankScore !== null ? <span className="tnum font-mono text-[11px] text-fg-muted">질문 수요 {Math.round(q.rankScore)}</span> : null}
        {q.status !== 'active' ? <span className="rounded-md bg-fill-2 px-1.5 py-0.5 text-[10.5px] text-fg-muted">은퇴한 질문</span> : null}
        <div className="ml-auto flex shrink-0 flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => onDraft(q.slug)}
            className="rounded-lg border border-accent/40 bg-accent/15 px-2.5 py-1 text-[11.5px] font-semibold text-fg transition-colors hover:bg-accent/25"
          >
            ✨ 초안 생성
          </button>
          <button
            type="button"
            onClick={() => onAudit(q.text)}
            className="rounded-lg border border-line bg-fill-2 px-2.5 py-1 text-[11.5px] font-medium text-fg-soft transition-colors hover:border-line-strong hover:text-fg"
          >
            🔬 진단
          </button>
        </div>
      </div>
      <p className="mt-2 break-keep text-[15px] font-semibold leading-snug text-fg">“{q.text}”</p>

      <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
        <div className="rounded-lg border border-line bg-fill-1 px-2.5 py-2">
          <div className="flex items-baseline justify-between gap-2 text-[11.5px]">
            <span className="font-semibold text-fg">우리</span>
            <span className="tnum font-mono text-fg-soft">
              {pctLabel(q.ourInclusion)}
              {q.ourMeanRank !== null ? ` · 평균 ${formatScore(q.ourMeanRank)}위` : ''}
            </span>
          </div>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-track-fill/60">
            <div className="h-full rounded-full bg-pos" style={{ width: `${ourWidth}%` }} />
          </div>
        </div>
        <div className="rounded-lg border border-line bg-fill-1 px-2.5 py-2">
          <div className="flex items-baseline justify-between gap-2 text-[11.5px]">
            <span className="min-w-0 truncate font-semibold text-fg">
              {rivalTag} {rivalName}
            </span>
            <span className="tnum shrink-0 font-mono text-fg-soft">
              {pctLabel(q.rivalInclusion)}
              {q.rivalMeanRank !== null ? ` · 평균 ${formatScore(q.rivalMeanRank)}위` : ''}
            </span>
          </div>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-track-fill/60">
            <div className="h-full rounded-full bg-neg" style={{ width: `${rivalWidth}%` }} />
          </div>
        </div>
      </div>

      {q.models.length > 0 ? (
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {q.models.map((m) => (
            <span
              key={m.model_id}
              title={`${m.name}: 우리 ${m.ourMentions}/${m.ourTrials}회 vs ${rivalName} ${m.rivalMentions}/${m.rivalTrials}회`}
              className={`tnum inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[11px] font-medium ${
                m.edge > 0
                  ? 'border-pos-line bg-pos-soft text-pos-text'
                  : m.edge < 0
                    ? 'border-neg-line bg-neg-soft text-neg-text'
                    : 'border-line bg-fill-1 text-fg-muted'
              }`}
            >
              {m.name}
              <span>
                {m.ourMentions}:{m.rivalMentions}
              </span>
            </span>
          ))}
        </div>
      ) : null}
    </li>
  );
}
