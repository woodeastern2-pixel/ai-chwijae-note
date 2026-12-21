import type { ReactNode } from 'react';
import { SOURCE_TYPE_BADGE, surfaceLabel, typeLabel } from '@/lib/genrank/labels';
import type { NoteQuestionResultView } from '@/lib/report/buildNote';
import { escapeRegExp, truncate } from '@/lib/report/format';

interface QuestionAnswersProps {
  result: NoteQuestionResultView;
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

export function highlightText(text: string, name: string): ReactNode[] {
  if (!name) return [text];
  const parts = text.split(new RegExp(`(${escapeRegExp(name)})`, 'g'));
  return parts.map((part, i) =>
    part === name ? (
      <mark key={i} className="rounded bg-highlight px-0.5 font-semibold text-ink">
        {part}
      </mark>
    ) : (
      <span key={i}>{part}</span>
    ),
  );
}

/** The raw AI answers for one question this week: order of brands named + the pages each AI cited. */
export function QuestionAnswers({ result, entityName, highlightEntity = true }: QuestionAnswersProps) {
  const surfaces = [...result.surfaces].sort((a, b) => b.weight - a.weight);
  const trackEntity = highlightEntity && Boolean(entityName);
  return (
    <div className="space-y-3">
      {surfaces.map((surface) => {
        const cited = surface.citations.slice(0, 8);
        const excerpt = truncate(surface.responseText || '', 240);
        return (
          <article key={surface.model_id} className="rounded-lg border-2 border-ink bg-white p-3 sm:p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h4 className="font-semibold">{surfaceLabel(surface.model_id, surface.name)}</h4>
                <span className="tnum text-[11px] text-ink-soft">가중치 {Math.round(surface.weight * 100)}%</span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {surface.status !== 'ok' ? (
                  <span className="rounded bg-stone-200 px-1.5 py-0.5 text-[11px] text-stone-700">
                    {surface.status === 'failed' ? '응답 실패' : surface.status === 'empty' ? '빈 답변' : '응답 없음'}
                  </span>
                ) : null}
                {trackEntity && surface.mentionsUs ? (
                  <span className="rounded bg-accent px-2 py-0.5 text-[11px] font-bold text-white">
                    {entityName} {surface.usRank ? `${surface.usRank}순위로 부름` : '언급'}
                  </span>
                ) : trackEntity ? (
                  <span className="rounded border border-stone-300 bg-paper px-2 py-0.5 text-[11px] text-ink-soft">우리 브랜드 없음</span>
                ) : null}
              </div>
            </div>

            {surface.entities.length > 0 ? (
              <p className="mt-2 text-sm leading-relaxed">
                <span className="mr-1.5 text-[11px] font-bold tracking-wide text-ink-soft">AI가 부른 이름 순서</span>
                {surface.entities.slice(0, 6).map((entity, index) => (
                  <span key={`${entity.id}-${index}`} className="mr-1 inline-block">
                    <span className="tnum text-[11px] text-ink-soft">{entity.rank}.</span>{' '}
                    {trackEntity && entity.name === entityName ? (
                      <mark className="rounded bg-highlight px-0.5 font-semibold">{entity.name}</mark>
                    ) : (
                      <span>{entity.name}</span>
                    )}
                    {index < Math.min(surface.entities.length, 6) - 1 ? <span className="text-ink-soft"> · </span> : null}
                  </span>
                ))}
                {surface.entities.length > 6 ? <span className="text-xs text-ink-soft">외 {surface.entities.length - 6}곳</span> : null}
              </p>
            ) : null}

            {cited.length > 0 ? (
              <div className="mt-2">
                <p className="text-[11px] font-bold tracking-wide text-ink-soft">이 답변이 인용한 곳</p>
                <ul className="mt-1 flex flex-wrap gap-1.5">
                  {cited.map((citation, index) => {
                    const href = safeHref(citation.url);
                    const label = citation.title || citation.domain;
                    return (
                      <li key={`${citation.url}-${index}`}>
                        {href ? (
                          <a
                            href={href}
                            target="_blank"
                            rel="noopener noreferrer nofollow"
                            className="inline-flex max-w-full items-center gap-1.5 rounded border border-ink/25 bg-paper px-2 py-1 text-xs hover:border-ink hover:bg-paper-deep"
                            title={citation.url}
                          >
                            {citation.type ? (
                              <span className={`rounded border px-1 py-0.5 text-[10px] leading-none ${SOURCE_TYPE_BADGE[citation.type] ?? 'bg-stone-200 border-stone-300'}`}>
                                {typeLabel(citation.type)}
                              </span>
                            ) : null}
                            <span className="max-w-[16rem] truncate font-medium">{label}</span>
                            <span className="text-[10px] text-ink-soft">{citation.domain}</span>
                          </a>
                        ) : (
                          <span className="text-xs">{label}</span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            ) : (
              <p className="mt-2 text-xs text-ink-soft">이 답변에는 인용 링크가 없습니다.</p>
            )}

            {excerpt ? (
              <p className="mt-2.5 border-l-2 border-ink/30 pl-2.5 text-sm leading-relaxed text-ink-soft">
                {trackEntity ? highlightText(excerpt, entityName) : excerpt}
              </p>
            ) : null}
            {surface.responseText && surface.responseText.length > 240 ? (
              <details className="mt-2">
                <summary className="text-xs font-semibold text-ink underline underline-offset-2">답변 원문 전체 보기</summary>
                <div className="mt-2 max-h-80 overflow-y-auto whitespace-pre-wrap rounded border border-stone-200 bg-paper/60 p-3 text-xs leading-relaxed text-ink-soft">
                  {surface.responseText}
                </div>
              </details>
            ) : null}
          </article>
        );
      })}
    </div>
  );
}
