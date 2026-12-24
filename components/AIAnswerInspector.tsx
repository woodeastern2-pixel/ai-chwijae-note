'use client';

import { useMemo, useState, type ReactNode } from 'react';
import type { NoteQuestionResultView } from '@/lib/report/buildNote';
import { SOURCE_TYPE_BADGE, SURFACE_MODEL_NOTE, shortSurfaceLabel, surfaceGlyph, surfaceHex, surfaceLabel, typeLabel } from '@/lib/genrank/labels';
import { escapeRegExp, josaSuffix, truncate } from '@/lib/report/format';
import { GENRANK_LINK_LABEL, questionUrl } from '@/lib/genrank/links';

interface AIAnswerInspectorProps {
  results: NoteQuestionResultView[];
  entityName: string;
  highlightEntity?: boolean;
}

function safeHref(url: string): string | null {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? parsed.toString() : null;
  } catch {
    return null;
  }
}

function highlightText(text: string, name: string): ReactNode[] {
  if (!name) return [text];
  const parts = text.split(new RegExp(`(${escapeRegExp(name)})`, 'g'));
  return parts.map((part, i) =>
    part === name ? (
      <mark key={i} className="rounded bg-data/25 px-0.5 font-semibold text-fg">
        {part}
      </mark>
    ) : (
      <span key={i}>{part}</span>
    ),
  );
}

/**
 * "AI 답변 인스펙터 / 시뮬레이터": pick a question, then click through the AI chips to see
 * what each AI actually answered — whether/where it called our brand, the order of names,
 * the URLs it cited, and the full answer text.
 */
export function AIAnswerInspector({ results, entityName, highlightEntity = true }: AIAnswerInspectorProps) {
  const [resultIndex, setResultIndex] = useState(0);
  const [pickedModel, setPickedModel] = useState<string | null>(null);
  const trackEntity = highlightEntity && Boolean(entityName);

  const safeIndex = Math.min(resultIndex, Math.max(results.length - 1, 0));
  const result = results[safeIndex] ?? null;

  const orderedSurfaces = useMemo(() => {
    if (!result) return [];
    return [...result.surfaces].sort((a, b) => b.weight - a.weight);
  }, [result]);

  if (!result) {
    return (
      <p className="rounded-sm border border-dashed border-line px-3 py-4 text-sm text-fg-soft">
        이번 주 실제 AI 답변 데이터를 불러오지 못했습니다. 잠시 뒤 다시 열어 주세요.
      </p>
    );
  }

  const activeSurface =
    orderedSurfaces.find((s) => s.model_id === pickedModel) ??
    orderedSurfaces.find((s) => s.mentionsUs) ??
    orderedSurfaces[0];
  const spoken = orderedSurfaces.filter((s) => s.mentionsUs).length;
  const excerpt = truncate(activeSurface.responseText || '', 260);
  const activeSurfaceName = surfaceLabel(activeSurface.model_id, activeSurface.name);
  const alternativeNames = activeSurface.entities.slice(0, 3).map((e) => e.name).join(', ');

  return (
    <div className="space-y-4">
      {/* question switcher */}
      {results.length > 1 ? (
        <div className="flex flex-wrap gap-1.5">
          {results.map((r, i) => (
            <button
              key={r.slug}
              type="button"
              onClick={() => {
                setResultIndex(i);
                setPickedModel(null);
              }}
              className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                i === safeIndex
                  ? 'border-accent/60 bg-accent/15 text-fg'
                  : 'border-line bg-fill-1 text-fg-soft hover:border-line-strong hover:text-fg'
              }`}
            >
              질문 {i + 1} · {truncate(r.text, 26)}
            </button>
          ))}
        </div>
      ) : null}

      <div className="rounded-sm border border-line bg-surface/60 p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-fg-muted">질문 속 실제 답변</p>
            <h3 className="mt-1.5 font-display text-lg font-bold leading-snug text-fg sm:text-xl">“{result.text}”</h3>
            <a
              href={questionUrl(result.slug)}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 inline-block font-mono text-[11px] text-fg-muted underline decoration-line underline-offset-2 hover:text-accent hover:decoration-accent"
            >
              {GENRANK_LINK_LABEL}
            </a>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[11px] text-fg-muted">
            <span className="rounded-sm border border-line bg-fill-1 px-2 py-1 font-mono">{result.weekStart}</span>
            <span className="rounded-sm border border-line bg-fill-1 px-2 py-1 font-mono">Methodology {result.methodologyVersion}</span>
            <span className="tnum rounded-sm border border-line bg-fill-1 px-2 py-1">실제 답변 {orderedSurfaces.length}곳</span>
          </div>
        </div>

        {/* AI chips */}
        <div className="mt-4 flex gap-2 overflow-x-auto pb-1 no-scrollbar" role="tablist" aria-label="AI 서비스 선택">
          {orderedSurfaces.map((surface) => {
            const active = surface.model_id === activeSurface.model_id;
            const label = shortSurfaceLabel(surface.model_id, surface.name);
            return (
              <button
                key={surface.model_id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setPickedModel(surface.model_id)}
                className={`group flex shrink-0 items-center gap-2 rounded-sm border px-3 py-2 text-left transition-all ${
                  active ? 'border-accent/60 bg-accent/15 elev-chip' : 'border-line bg-fill-1 hover:border-line-strong hover:bg-fill-2'
                }`}
              >
                <span
                  className="grid h-7 w-7 shrink-0 place-items-center rounded-sm text-[11px] font-bold text-canvas"
                  style={{ backgroundColor: surfaceHex(surface.model_id) }}
                >
                  {surfaceGlyph(surface.model_id)}
                </span>
                <span>
                  <span className="block text-[13px] font-semibold leading-tight text-fg">{label}</span>
                  <span className="tnum block text-[11px] leading-tight text-fg-muted">
                    {trackEntity
                      ? surface.mentionsUs
                        ? surface.usRank
                          ? `${surface.usRank}순위로 꼽음`
                          : '언급'
                        : surface.status !== 'ok'
                          ? '응답 없음'
                          : '우리 없음'
                      : `${surface.entities.length}곳 언급`}
                  </span>
                </span>
              </button>
            );
          })}
        </div>

        {/* active AI detail */}
        <div className="mt-4 rounded-sm border border-line bg-inset p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span
                className="grid h-9 w-9 place-items-center rounded-sm text-xs font-bold text-canvas"
                style={{ backgroundColor: surfaceHex(activeSurface.model_id) }}
              >
                {surfaceGlyph(activeSurface.model_id)}
              </span>
              <div>
                <h4 className="text-[15px] font-semibold leading-tight text-fg">{surfaceLabel(activeSurface.model_id, activeSurface.name)}</h4>
                <p className="tnum mt-0.5 text-[11px] text-fg-muted">
                  {SURFACE_MODEL_NOTE[activeSurface.model_id] ?? activeSurface.name} · 가중치 {Math.round(activeSurface.weight * 100)}%
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {activeSurface.status !== 'ok' ? (
                <span className="rounded-sm bg-fill-2 px-2 py-1 text-[11px] text-fg-soft">
                  {activeSurface.status === 'failed' ? '응답 실패' : activeSurface.status === 'empty' ? '빈 답변' : '응답 없음'}
                </span>
              ) : null}
              {trackEntity && activeSurface.mentionsUs ? (
                <span className="rounded-sm bg-pos-soft px-2 py-1 text-[11px] font-bold text-pos-text ring-1 ring-pos-line">
                  {entityName} {activeSurface.usRank ? `${activeSurface.usRank}번째로 꼽음` : '언급'}
                </span>
              ) : trackEntity ? (
                <span className="rounded-sm border border-line bg-fill-2 px-2 py-1 text-[11px] text-fg-soft">우리 브랜드 없음</span>
              ) : null}
            </div>
          </div>

          <p className="mt-3 text-sm leading-relaxed text-fg-soft">
            {trackEntity ? (
              activeSurface.mentionsUs ? (
                <>
                  <strong className="text-fg">{activeSurfaceName}</strong>
                  {josaSuffix(activeSurfaceName, '은/는')} 이 답변에서{' '}
                  {activeSurface.usRank ? (
                    <>
                      <strong className="tnum text-data">{activeSurface.usRank}번째</strong>로 <strong className="text-fg">{entityName}</strong>
                      {josaSuffix(entityName, '을/를')} 꼽았습니다
                    </>
                  ) : (
                    <>
                      <strong className="text-fg">{entityName}</strong>
                      {josaSuffix(entityName, '을/를')} 언급했습니다
                    </>
                  )}
                  {activeSurface.entities.length > 0 ? ` — 모두 ${activeSurface.entities.length}곳 중 한 곳.` : '.'}
                </>
              ) : (
                <>
                  <strong className="text-fg">{activeSurfaceName}</strong>
                  {josaSuffix(activeSurfaceName, '은/는')} 이 답변에서{' '}
                  <strong className="text-fg">{entityName}</strong>
                  {josaSuffix(entityName, '을/를')} 언급하지 않았습니다.
                  {activeSurface.entities.length > 0 ? (
                    <>
                      {' '}대신 {alternativeNames}
                      {activeSurface.entities.length > 3 ? ` 외 ${activeSurface.entities.length - 3}곳` : ''}
                      {josaSuffix(alternativeNames, '을/를')} 꼽았습니다.
                    </>
                  ) : null}
                </>
              )
            ) : (
              <>
                이 답변에서 AI가 언급한 브랜드는 모두 <strong className="tnum text-fg">{activeSurface.entities.length}곳</strong>, 인용한 페이지는{' '}
                <strong className="tnum text-fg">{activeSurface.citations.length}개</strong>입니다.
              </>
            )}
          </p>

          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {/* order of brands */}
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-fg-muted">AI가 꼽은 이름 순서</p>
              {activeSurface.entities.length > 0 ? (
                <ol className="mt-2 space-y-1">
                  {activeSurface.entities.slice(0, 8).map((entity, index) => {
                    const ours = trackEntity && entity.name === entityName;
                    return (
                      <li
                        key={`${entity.id}-${index}`}
                        className={`flex items-center gap-2 rounded-sm px-2 py-1 text-[13px] ${ours ? 'bg-data/15 ring-1 ring-data/30' : ''}`}
                      >
                        <span className={`tnum grid h-5 w-5 shrink-0 place-items-center rounded-sm font-mono text-[11px] ${ours ? 'bg-data text-canvas font-bold' : 'bg-fill-2 text-fg-soft'}`}>
                          {entity.rank || index + 1}
                        </span>
                        <span className={ours ? 'font-semibold text-fg' : 'text-fg-soft'}>{entity.name}</span>
                        {ours ? <span className="ml-auto rounded-full bg-data/20 px-1.5 py-0.5 text-[10px] font-bold text-data">우리</span> : null}
                      </li>
                    );
                  })}
                </ol>
              ) : (
                <p className="mt-2 text-xs text-fg-muted">이 답변에서 추출된 브랜드 이름이 없습니다.</p>
              )}
              {activeSurface.entities.length > 8 ? (
                <p className="mt-1 text-[11px] text-fg-muted">외 {activeSurface.entities.length - 8}곳</p>
              ) : null}
            </div>

            {/* citations */}
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-fg-muted">근거로 읽은 페이지</p>
              {activeSurface.citations.length > 0 ? (
                <ul className="mt-2 space-y-1.5">
                  {activeSurface.citations.slice(0, 6).map((citation, index) => {
                    const href = safeHref(citation.url);
                    const label = citation.title || citation.domain;
                    return (
                      <li key={`${citation.url}-${index}`} className="rounded-sm border border-line bg-fill-1 px-2.5 py-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <span className="min-w-0">
                            {href ? (
                              <a
                                href={href}
                                target="_blank"
                                rel="noopener noreferrer nofollow"
                                className="line-clamp-2 text-xs font-medium leading-snug text-fg-soft underline-offset-2 hover:text-fg hover:underline"
                                title={citation.url}
                              >
                                {label}
                              </a>
                            ) : (
                              <span className="line-clamp-2 text-xs font-medium leading-snug text-fg-soft">{label}</span>
                            )}
                            <span className="mt-0.5 block break-all font-mono text-[10.5px] text-fg-muted">{citation.domain}</span>
                          </span>
                          {citation.type ? (
                            <span className={`shrink-0 rounded border px-1.5 py-0.5 text-[10px] leading-none ${SOURCE_TYPE_BADGE[citation.type] ?? 'bg-type-other-soft text-type-other border-type-other-line'}`}>
                              {typeLabel(citation.type)}
                            </span>
                          ) : null}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="mt-2 text-xs text-fg-muted">이 답변에는 인용 링크가 없습니다.</p>
              )}
              {activeSurface.citations.length > 6 ? (
                <p className="mt-1 text-[11px] text-fg-muted">외 {activeSurface.citations.length - 6}개 인용</p>
              ) : null}
            </div>
          </div>

          {/* answer text */}
          <div className="mt-4">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-fg-muted">실제 답변 원문</p>
            {excerpt ? (
              <>
                <blockquote className="mt-2 rounded-sm border-l-2 border-data/50 bg-fill-1 px-3.5 py-3 text-[13px] leading-relaxed text-fg-soft">
                  {trackEntity ? highlightText(excerpt, entityName) : excerpt}
                </blockquote>
                {activeSurface.responseText.length > 260 ? (
                  <details className="mt-2">
                    <summary className="cursor-pointer text-xs font-semibold text-accent underline underline-offset-2">답변 원문 전체 보기</summary>
                    <div className="mt-2 max-h-80 overflow-y-auto whitespace-pre-wrap rounded-sm border border-line bg-inset p-3.5 text-xs leading-relaxed text-fg-soft">
                      {activeSurface.responseText}
                    </div>
                  </details>
                ) : null}
              </>
            ) : (
              <p className="mt-2 text-xs text-fg-muted">응답 원문이 비어 있습니다.</p>
            )}
          </div>
        </div>

        <p className="mt-3 text-[11px] leading-relaxed text-fg-muted">
          근거: GenRank.com <code className="rounded bg-fill-2 px-1 font-mono">/questions/{result.slug}/results</code> · {result.weekStart} 주 실제 답변 · 오른쪽 칩을 눌러 AI를 바꿔 볼 수 있습니다. ({spoken}/{orderedSurfaces.length}곳이{' '}
          {trackEntity ? entityName : '이 브랜드를'} 언급)
        </p>
      </div>
    </div>
  );
}
