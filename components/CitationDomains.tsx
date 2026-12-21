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
    return <p className="rounded border border-dashed border-ink/30 bg-white/60 px-3 py-4 text-sm text-ink-soft">이번 주 인용 출처 데이터가 없습니다.</p>;
  }
  return (
    <ol className="space-y-2">
      {rows.map((domain, index) => (
        <li key={domain.domain} className="rounded-lg border border-ink/25 bg-white p-3">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <div className="flex min-w-0 items-center gap-2">
              <span className="tnum font-serif text-sm font-bold text-ink-soft">{index + 1}</span>
              <span className="break-all font-semibold">{domain.domain}</span>
              <TypeBadge type={domain.type} />
            </div>
            <p className="tnum text-xs text-ink-soft">
              <strong className="text-sm text-ink">{domain.responses}</strong>개 답변 · 질문 {domain.questions}개 · AI {domain.models}곳
            </p>
          </div>
          {showUrls && domain.urls.length > 0 ? (
            <ul className="mt-2 space-y-1 border-t border-dashed border-stone-300 pt-2">
              {domain.urls.map((page) => {
                const href = safeHref(page.url);
                return (
                  <li key={page.url} className="flex items-start justify-between gap-2 text-xs leading-snug">
                    <span className="min-w-0">
                      {href ? (
                        <a href={href} target="_blank" rel="noopener noreferrer nofollow" className="underline decoration-ink/30 underline-offset-2 hover:decoration-ink">
                          {page.title || page.url}
                        </a>
                      ) : (
                        <span>{page.title || page.url}</span>
                      )}
                      <span className="mt-0.5 block break-all text-[11px] text-ink-soft">{page.url}</span>
                    </span>
                    <span className="tnum shrink-0 text-[11px] text-ink-soft">{page.responses}개 답변</span>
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
