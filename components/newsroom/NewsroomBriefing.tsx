import type { NewsroomReport } from '@/lib/report/newsroom';
import type { SourceDomain } from '@/lib/genrank/types';
import { GENRANK_LINK_LABEL } from '@/lib/genrank/links';
import { typeLabel } from '@/lib/genrank/labels';
import { formatNumber } from '@/lib/report/format';

interface NewsroomBriefingProps {
  newsroom: NewsroomReport;
  entityName: string;
  rivalName: string | null;
  ourSources: SourceDomain[];
  onFocusQuestion?: (slug: string) => void;
}

/** 교차취재 브리핑 — 단독 보도/진술 불일치 · 단일 출처 의존도 경보 · 공동 출연. */
export function NewsroomBriefing({ newsroom, entityName, rivalName, ourSources }: NewsroomBriefingProps) {
  const { exclusive, concentration, coMention } = newsroom;
  const topSources = ourSources.slice(0, 5);
  const maxAnswers = Math.max(...topSources.map((s) => s.answers), 1);

  return (
    <section className="space-y-4" aria-label="교차취재 브리핑">
      <div className="flex flex-wrap items-end justify-between gap-2 border-b border-line-strong pb-2">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-accent">교차취재 브리핑 · Newsroom Findings</p>
          <h2 className="mt-1 font-display text-[22px] font-black leading-tight text-fg sm:text-[26px]">AI 6인이 서로 다른 말을 한 곳</h2>
        </div>
        <p className="max-w-xl text-[13px] leading-relaxed text-fg-soft">{exclusive.summary}</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        {/* 1. 단독 보도 / 진술 엇갈림 */}
        <div className="rounded-sm border border-line-strong bg-surface p-4 lg:col-span-6">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="font-display text-[17px] font-bold text-fg">단독 보도 · 진술 불일치</h3>
            <span className="font-mono text-[11px] text-fg-muted">GenRank /questions · /overview</span>
          </div>

          {exclusive.solo.length === 0 && exclusive.splits.length === 0 ? (
            <p className="mt-3 rounded-sm border border-dashed border-line px-3 py-4 text-[13px] text-fg-soft">
              이번 주에는 1~2곳 AI만 언급한 질문이나 AI마다 1위가 엇갈린 질문이 없었다.
            </p>
          ) : null}

          {exclusive.solo.length > 0 ? (
            <div className="mt-3 space-y-2">
              <p className="font-mono text-[11px] uppercase tracking-wider text-fg-muted">1~2곳 AI만 언급한 질문 — 단독 보도</p>
              {exclusive.solo.map((s) => (
                <article key={s.questionSlug} className="rounded-sm border border-accent-line bg-accent-soft px-3 py-2.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-sm bg-accent px-1.5 py-0.5 font-mono text-[10.5px] font-bold text-canvas">{s.label}</span>
                    <span className="tnum font-mono text-[11px] text-fg-muted">
                      우리 언급률 {Math.round(s.inclusionRate * 100)}% · {s.mentions}/{s.trials}회
                    </span>
                  </div>
                  <p className="mt-1.5 break-keep font-display text-[15px] font-bold leading-snug text-fg">“{s.questionText}”</p>
                  <a
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 inline-block font-mono text-[10.5px] text-fg-muted underline decoration-line underline-offset-2 hover:text-accent hover:decoration-accent"
                  >
                    {GENRANK_LINK_LABEL}
                  </a>
                </article>
              ))}
            </div>
          ) : null}

          {exclusive.splits.length > 0 ? (
            <div className="mt-3 space-y-2">
              <p className="font-mono text-[11px] uppercase tracking-wider text-fg-muted">AI마다 1위가 다른 질문 — 진술 엇갈림</p>
              {exclusive.splits.map((sp) => (
                <article key={sp.questionSlug} className="rounded-sm border border-line bg-surface-2 px-3 py-2.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="stamp text-[10.5px]">AI 6인 진술 엇갈림</span>
                    <span className="font-mono text-[11px] text-fg-muted">
                      1위 {sp.distinctTops.length}곳 · {sp.weMentioned ? '우리 일부 언급' : '우리 미언급'}
                    </span>
                  </div>
                  <p className="mt-1.5 break-keep font-display text-[15px] font-bold leading-snug text-fg">“{sp.questionText}”</p>
                  <ul className="mt-2 grid gap-1 sm:grid-cols-2">
                    {sp.topBySurface.map((t) => (
                      <li key={t.modelId} className="flex items-baseline justify-between gap-2 rounded-sm bg-fill-1 px-2 py-1 text-[11.5px]">
                        <span className="shrink-0 text-fg-muted">{t.aiName}</span>
                        <span className="truncate text-right font-semibold text-fg">{t.topName ?? '—'}</span>
                      </li>
                    ))}
                  </ul>
                  <a
                    href={sp.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1.5 inline-block font-mono text-[10.5px] text-fg-muted underline decoration-line underline-offset-2 hover:text-accent hover:decoration-accent"
                  >
                    {GENRANK_LINK_LABEL}
                  </a>
                </article>
              ))}
            </div>
          ) : null}
        </div>

        {/* 2. 단일 출처 의존도 */}
        <div className="rounded-sm border border-line-strong bg-surface p-4 lg:col-span-3">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="font-display text-[17px] font-bold text-fg">취재원 집중도</h3>
            <span className={`stamp text-[10.5px] ${concentration.verdict === 'good' ? '!border-pos !text-pos' : ''}`}>{concentration.verdictLabel}</span>
          </div>

          {concentration.totalAnswers > 0 ? (
            <>
              <div className="mt-3 grid grid-cols-3 gap-1.5">
                <div className="rounded-sm border border-line bg-fill-1 px-2 py-1.5">
                  <p className="font-mono text-[10px] text-fg-muted">1위 비중</p>
                  <p className="tnum font-display text-xl font-black text-fg">{Math.round(concentration.topShare * 100)}%</p>
                </div>
                <div className="rounded-sm border border-line bg-fill-1 px-2 py-1.5">
                  <p className="font-mono text-[10px] text-fg-muted">HHI</p>
                  <p className="tnum font-display text-xl font-black text-fg">{formatNumber(concentration.hhi)}</p>
                </div>
                <div className="rounded-sm border border-line bg-fill-1 px-2 py-1.5">
                  <p className="font-mono text-[10px] text-fg-muted">도메인</p>
                  <p className="tnum font-display text-xl font-black text-fg">{concentration.domainCount}</p>
                </div>
              </div>
              <p className="mt-2 text-[12px] leading-relaxed text-fg-soft">{concentration.summary}</p>

              <ul className="mt-3 space-y-1.5">
                {topSources.map((s) => (
                  <li key={s.domain} className="grid grid-cols-[1fr_auto] items-center gap-x-2">
                    <span className="truncate text-[11.5px] text-fg-soft">{s.domain}</span>
                    <span className="tnum font-mono text-[11px] text-fg">{s.answers}회</span>
                    <div className="col-span-2 h-1.5 w-full bg-fill-2">
                      <div className="h-full bg-data" style={{ width: `${Math.max((s.answers / maxAnswers) * 100, 3)}%` }} />
                    </div>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="mt-3 text-[13px] text-fg-soft">아직 우리를 언급한 답변의 인용 출처가 없다.</p>
          )}

          {concentration.blindSpots.length > 0 ? (
            <div className="mt-3 border-l-2 border-neg pl-2.5">
              <p className="font-mono text-[10.5px] font-semibold uppercase tracking-wider text-neg">
                {rivalName ? `${rivalName}` : '경쟁사'}만 인용하는 사각지대
              </p>
              <ul className="mt-1 space-y-1">
                {concentration.blindSpots.map((b) => (
                  <li key={b.domain} className="flex items-baseline justify-between gap-2 text-[11.5px]">
                    <span className="break-all text-fg redpen">{b.domain}</span>
                    <span className="tnum shrink-0 text-fg-muted">
                      {b.answers}회 · {typeLabel(b.type)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>

        {/* 3. 공동 출연 */}
        <div className="rounded-sm border border-line-strong bg-surface p-4 lg:col-span-3">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="font-display text-[17px] font-bold text-fg">공동 출연</h3>
            <span className="rounded-sm border border-line px-1.5 py-0.5 font-mono text-[10.5px] font-semibold text-fg-soft">{coMention.relationLabel}</span>
          </div>
          <p className="mt-2 text-[12px] leading-relaxed text-fg-soft">{coMention.sentence}</p>

          {coMention.partners.length > 0 ? (
            <ol className="mt-3 space-y-2">
              {coMention.partners.map((p, index) => (
                <li key={p.id}>
                  <div className="flex items-baseline justify-between gap-2 text-[12px]">
                    <span className="truncate font-semibold text-fg">
                      <span className="tnum mr-1 font-mono text-[10.5px] text-fg-muted">{index + 1}</span>
                      {p.name}
                    </span>
                    <span className="tnum shrink-0 font-mono text-[11px] text-fg-soft">{p.answers}답변</span>
                  </div>
                  <div className="mt-1 h-1.5 w-full bg-fill-2">
                    <div className="h-full bg-violet" style={{ width: `${Math.max(p.relative * 100, 4)}%` }} />
                  </div>
                  <p className="mt-0.5 font-mono text-[10px] text-fg-muted">
                    질문 {p.questions}개 · AI {p.surfaces}곳{p.name === rivalName ? ' · 업종 1위' : ''}
                  </p>
                </li>
              ))}
            </ol>
          ) : (
            <p className="mt-3 text-[12px] text-fg-muted">같은 답변에서 함께 언급된 브랜드 기록이 없다.</p>
          )}
          <p className="mt-2 font-mono text-[10px] leading-relaxed text-fg-muted">근거: GenRank.com /entities/{'{id}'}/graph co_mentions · 최근 4주</p>
        </div>
      </div>
    </section>
  );
}
