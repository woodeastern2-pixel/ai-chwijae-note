import type { CitationDomain } from '@/lib/genrank/types';
import { TypeBadge } from './TypeBadge';

interface CitationDomainsProps {
  domains: CitationDomain[];
  limit?: number;
  showUrls?: boolean;
}

function safeHref(url: string): string | null {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? parsed.toString() : null;
  } catch {
    return null;
  }
}

/** Most-cited domains of a category this week, with each domain's most cited pages. */
export function CitationDomains({ domains, limit = 8, showUrls = true }: CitationDomainsProps) {
  const rows = domains.slice(0, limit);
  if (rows.length === 0) {
    return <p className="rounded-xl border border-dashed border-line px-3 py-4 text-sm text-fg-soft">이번 주 인용 출처 데이터가 없습니다.</p>;
  }
  const max = Math.max(...rows.map((d) => d.responses), 1);
  return (
    <ol className="space-y-2">
      {rows.map((domain, index) => (
        <li key={domain.domain} className="rounded-xl border border-line bg-surface/60 p-3 transition-colors hover:border-line-strong">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
            <div className="flex min-w-0 items-center gap-2">
              <span className="tnum w-5 shrink-0 text-right font-mono text-xs text-fg-muted">{index + 1}</span>
              <span className="break-all text-sm font-semibold text-fg">{domain.domain}</span>
              <TypeBadge type={domain.type} />
            </div>
            <p className="tnum text-xs text-fg-soft">
              <strong className="text-sm text-fg">{domain.responses}</strong>개 답변 · 질문 {domain.questions}개 · AI {domain.models}곳
            </p>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
            <div className="h-full rounded-full bg-gradient-to-r from-accent to-data" style={{ width: `${Math.max((domain.responses / max) * 100, 4)}%` }} />
          </div>
          {showUrls && domain.urls.length > 0 ? (
            <ul className="mt-2.5 space-y-1.5 border-t border-line pt-2.5">
              {domain.urls.map((page) => {
                const href = safeHref(page.url);
                return (
                  <li key={page.url} className="flex items-start justify-between gap-2 text-xs leading-snug">
                    <span className="min-w-0">
                      {href ? (
                        <a href={href} target="_blank" rel="noopener noreferrer nofollow" className="text-fg-soft underline decoration-fg-muted/40 underline-offset-2 hover:text-fg hover:decoration-accent">
                          {page.title || page.url}
                        </a>
                      ) : (
                        <span className="text-fg-soft">{page.title || page.url}</span>
                      )}
                      <span className="mt-0.5 block break-all font-mono text-[11px] text-fg-muted">{page.url}</span>
                    </span>
                    <span className="tnum shrink-0 text-[11px] text-fg-muted">{page.responses}개 답변</span>
                  </li>
                );
              })}
            </ul>
          ) : null}
        </li>
      ))}
    </ol>
  );
}
