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
  if (rows.length === 0) return <p className="rounded-xl border border-dashed border-line px-3 py-4 text-sm text-fg-soft">{emptyText}</p>;
  const max = Math.max(...rows.map((s) => s.answers), 1);
  return (
    <ol className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface/60">
      {rows.map((source, index) => (
        <li key={source.domain} className="grid grid-cols-[1.5rem_1fr] gap-2 px-3 py-3 sm:grid-cols-[1.5rem_1.4fr_1fr_auto] sm:items-center sm:gap-4">
          <span className="tnum pt-0.5 text-right font-mono text-xs text-fg-muted sm:pt-0">{index + 1}</span>
          <div className="min-w-0">
            <p className="break-all text-sm font-semibold leading-tight text-fg">{source.domain}</p>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              <TypeBadge type={source.type} />
              <span className="text-[11px] text-fg-muted">질문 {source.questions}개 · AI {source.surfaces}곳</span>
            </div>
          </div>
          <div className="col-start-2 sm:col-start-auto">
            <Meter value={source.answers} max={max} barClassName="bg-gradient-to-r from-accent to-data" label={`${source.domain} ${source.answers}회`} />
          </div>
          <p className="tnum col-start-2 text-xs text-fg-soft sm:col-start-auto sm:text-right sm:text-sm">
            <strong className="font-display text-base font-bold text-fg">{source.answers}</strong>회 인용
          </p>
        </li>
      ))}
    </ol>
  );
}
