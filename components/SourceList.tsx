import type { SourceDomain } from '@/lib/genrank/types';
import { Meter } from './Meter';
import { TypeBadge } from './TypeBadge';

interface SourceListProps {
  sources: SourceDomain[];
  limit?: number;
  emptyText?: string;
}

/** Domains cited by the answers that named a brand (entity graph `sources[]`). */
export function SourceList({ sources, limit = 10, emptyText = '아직 인용 출처가 없습니다.' }: SourceListProps) {
  const rows = sources.slice(0, limit);
  if (rows.length === 0) return <p className="rounded border border-dashed border-ink/30 bg-white/60 px-3 py-4 text-sm text-ink-soft">{emptyText}</p>;
  const max = Math.max(...rows.map((s) => s.answers), 1);
  return (
    <ol className="divide-y divide-stone-200 overflow-hidden rounded-lg border-2 border-ink bg-white">
      {rows.map((source, index) => (
        <li key={source.domain} className="grid grid-cols-[1.5rem_1fr] gap-2 px-3 py-2.5 sm:grid-cols-[1.5rem_1.4fr_1fr_auto] sm:items-center sm:gap-3">
          <span className="tnum pt-0.5 text-right font-serif text-sm font-bold text-ink-soft sm:pt-0">{index + 1}</span>
          <div className="min-w-0">
            <p className="break-all text-sm font-semibold leading-tight">{source.domain}</p>
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              <TypeBadge type={source.type} />
              <span className="text-[11px] text-ink-soft">질문 {source.questions}개 · AI {source.surfaces}곳</span>
            </div>
          </div>
          <div className="col-start-2 sm:col-start-auto">
            <Meter value={source.answers} max={max} barClassName="bg-ink" label={`${source.domain} ${source.answers}회`} />
          </div>
          <p className="tnum col-start-2 text-xs text-ink-soft sm:col-start-auto sm:text-right sm:text-sm">
            <strong className="text-base font-bold text-ink">{source.answers}</strong>회 인용
          </p>
        </li>
      ))}
    </ol>
  );
}
