import { SOURCE_TYPE_BADGE, SOURCE_TYPE_BAR, SOURCE_TYPE_ORDER, typeLabel } from '@/lib/genrank/labels';
import type { SourceDomain } from '@/lib/genrank/types';
import { typeTotals } from '@/lib/report/rules';

interface TypeCompareProps {
  ourSources: SourceDomain[];
  rivalSources: SourceDomain[];
  ourName: string;
  rivalName: string;
  rivalTag: string;
}

/** Side-by-side source-type counts: rival vs us (sum of `answers` per type in the 4-week graph window). */
export function TypeCompare({ ourSources, rivalSources, ourName, rivalName, rivalTag }: TypeCompareProps) {
  const ours = typeTotals(ourSources);
  const rivals = typeTotals(rivalSources);
  const types = SOURCE_TYPE_ORDER.filter((t) => (ours[t] ?? 0) > 0 || (rivals[t] ?? 0) > 0);
  if (types.length === 0) return null;
  const max = Math.max(...types.map((t) => Math.max(ours[t] ?? 0, rivals[t] ?? 0)), 1);
  const missing = types.filter((t) => t !== 'other' && (rivals[t] ?? 0) > 0 && (ours[t] ?? 0) === 0);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-soft">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm bg-ink" /> {rivalTag} {rivalName}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm bg-accent" /> 우리 {ourName}
        </span>
        <span>숫자 = 그 유형 출처가 인용된 답변 수 합(최근 4주)</span>
      </div>

      <div className="overflow-hidden rounded-lg border-2 border-ink bg-white">
        {types.map((type) => {
          const rival = rivals[type] ?? 0;
          const our = ours[type] ?? 0;
          const gap = rival > 0 && our === 0;
          return (
            <div key={type} className={`grid grid-cols-[5.5rem_1fr] gap-2 border-b border-stone-200 px-3 py-2 last:border-b-0 sm:grid-cols-[7rem_1fr_5.5rem] sm:items-center ${gap ? 'bg-stamp/[0.04]' : ''}`}>
              <div>
                <span className={`inline-block rounded border px-1.5 py-0.5 text-[11px] font-medium leading-none ${SOURCE_TYPE_BADGE[type] ?? 'bg-stone-200 border-stone-300'}`}>
                  {typeLabel(type)}
                </span>
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-paper-deep">
                    <div className={`h-full rounded-full ${gap ? 'bg-ink/70' : 'bg-ink'}`} style={{ width: `${(rival / max) * 100}%` }} />
                  </div>
                  <span className="tnum w-7 text-right text-xs font-semibold">{rival}</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-paper-deep">
                    <div className={`h-full rounded-full ${SOURCE_TYPE_BAR[type] ?? 'bg-accent'}`} style={{ width: `${(our / max) * 100}%` }} />
                  </div>
                  <span className={`tnum w-7 text-right text-xs font-semibold ${gap ? 'text-stamp' : ''}`}>{our}</span>
                </div>
              </div>
              <div className="col-start-2 sm:col-start-auto sm:text-right">
                {gap ? <span className="rounded bg-stamp px-1.5 py-0.5 text-[10px] font-bold text-white">우리 0회</span> : null}
              </div>
            </div>
          );
        })}
      </div>

      {missing.length > 0 ? (
        <p className="rounded-md border-l-4 border-stamp bg-stamp/5 px-3 py-2 text-sm leading-relaxed">
          <strong className="text-stamp">1위에게 있고 우리에게 없는 출처 유형:</strong> {missing.map(typeLabel).join(', ')}
        </p>
      ) : null}
    </div>
  );
}
