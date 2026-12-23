import type { LeadStory as LeadStoryType } from '@/lib/report/newsroom';
import { GENRANK_LINK_LABEL } from '@/lib/genrank/links';

interface LeadStoryProps {
  lead: LeadStoryType;
  entityName: string;
  categoryName: string;
  issue: string;
  editionDate: string;
  demo?: boolean;
}

/** 1면 톱기사 — 발견 엔진이 고른 이번 주 최고 발견을 신문 1면 기사로 조판한다. */
export function LeadStory({ lead, entityName, categoryName, issue, editionDate, demo = false }: LeadStoryProps) {
  return (
    <article className="border-y border-line-strong bg-surface" aria-label="1면 톱기사">
      <div className="mx-auto grid gap-0 lg:grid-cols-[1fr_16rem]">
        <div className="min-w-0 px-4 py-5 sm:px-6 sm:py-7">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="bg-accent px-1.5 py-0.5 font-mono text-[11px] font-bold tracking-wide text-canvas">{lead.kicker}</span>
            <span className="font-mono text-[11px] text-fg-muted">
              {issue} · {editionDate} · {categoryName || '업종 미분류'} 편{demo ? ' · 데모 스냅샷' : ''}
            </span>
          </div>

          <h1 className="mt-3 break-keep font-display text-[26px] font-black leading-[1.22] tracking-tight text-fg sm:text-[36px]">{lead.headline}</h1>

          <p className="mt-3 max-w-3xl border-l-2 border-accent pl-3 font-display text-[15px] font-semibold leading-relaxed text-fg-soft sm:text-[17px]">{lead.deck}</p>

          <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
            <div className="max-w-2xl space-y-2.5 text-[14px] leading-relaxed text-fg-soft">
              {lead.body.map((paragraph, index) => (
                <p key={index} className={index === 0 ? 'font-medium text-fg' : ''}>
                  {paragraph}
                </p>
              ))}
            </div>
            {lead.url ? (
              <a
                href={lead.url}
                target="_blank"
                rel="noopener noreferrer"
                className="justify-self-start font-mono text-[11px] font-semibold text-accent underline decoration-accent/50 underline-offset-4 hover:decoration-accent sm:justify-self-end"
              >
                {GENRANK_LINK_LABEL}
              </a>
            ) : null}
          </div>
        </div>

        {/* 취재수첩 숫자판 */}
        <aside className="border-t border-line-strong bg-surface-2 px-4 py-4 sm:px-5 lg:border-l lg:border-t-0">
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-fg-muted">1면 취재 숫자 · {entityName}</p>
          <dl className="mt-2 divide-y divide-line">
            {lead.facts.map((fact) => (
              <div key={fact.label} className="flex items-baseline justify-between gap-2 py-2">
                <dt className="text-[12px] text-fg-soft">{fact.label}</dt>
                <dd className="tnum break-keep text-right font-display text-[15px] font-bold text-fg">{fact.value}</dd>
              </div>
            ))}
          </dl>
        </aside>
      </div>
    </article>
  );
}
