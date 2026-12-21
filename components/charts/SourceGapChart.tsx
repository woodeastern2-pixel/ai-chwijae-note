import { SOURCE_TYPE_ORDER, typeExample, typeLabel } from '@/lib/genrank/labels';
import type { SourceDomain } from '@/lib/genrank/types';
import { typeTotals } from '@/lib/report/rules';
import { TypeBadge } from '@/components/TypeBadge';

interface SourceGapChartProps {
  ourSources: SourceDomain[];
  rivalSources: SourceDomain[];
  ourName: string;
  rivalName: string;
  rivalTag: string;
}

/**
 * Paired horizontal bar chart: how many answers cited each source type, rival (violet) vs us (cyan).
 * Highlights the types the rival has and we have zero of.
 */
export function SourceGapChart({ ourSources, rivalSources, ourName, rivalName, rivalTag }: SourceGapChartProps) {
  const ours = typeTotals(ourSources);
  const rivals = typeTotals(rivalSources);
  const types = SOURCE_TYPE_ORDER.filter((t) => (ours[t] ?? 0) > 0 || (rivals[t] ?? 0) > 0).sort(
    (a, b) => (rivals[b] ?? 0) - (rivals[a] ?? 0) || (ours[b] ?? 0) - (ours[a] ?? 0),
  );
  if (types.length === 0) {
    return <p className="text-sm text-fg-soft">출처 유형 데이터를 불러오지 못했습니다.</p>;
  }
  const max = Math.max(...types.map((t) => Math.max(ours[t] ?? 0, rivals[t] ?? 0)), 1);
  const missing = types.filter((t) => t !== 'other' && (rivals[t] ?? 0) > 0 && (ours[t] ?? 0) === 0);

  const Bar = ({ value, color, label }: { value: number; color: string; label: string }) => (
    <div className="flex items-center gap-2" title={label}>
      <div className="h-2.5 min-w-0 flex-1 overflow-hidden rounded-full bg-white/[0.06]">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${value > 0 ? Math.max((value / max) * 100, 4) : 0}%` }} />
      </div>
      <span className="tnum w-6 shrink-0 text-right text-xs font-semibold text-fg">{value}</span>
    </div>
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-fg-soft">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm bg-violet" /> {rivalTag} {rivalName}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm bg-data" /> 우리 {ourName}
        </span>
        <span className="text-fg-muted">숫자 = 최근 4주 그 유형 출처가 인용된 답변 수 합</span>
      </div>

      <ul className="space-y-2.5">
        {types.map((type) => {
          const rival = rivals[type] ?? 0;
          const our = ours[type] ?? 0;
          const gap = rival > 0 && our === 0;
          return (
            <li
              key={type}
              className={`grid grid-cols-[6.2rem_1fr] gap-2.5 rounded-lg px-2 py-1.5 sm:grid-cols-[8rem_1fr] sm:items-center sm:gap-3 ${
                gap ? 'bg-rose-500/[0.07] ring-1 ring-rose-400/25' : ''
              }`}
            >
              <div className="flex min-w-0 flex-col gap-0.5">
                <TypeBadge type={type} className="w-fit" />
                <span className="hidden truncate text-[10.5px] text-fg-muted sm:block">{typeExample(type)}</span>
              </div>
              <div className="space-y-1">
                <Bar value={rival} color="bg-violet" label={`${rivalLabel(rivalTag)} ${rivalName} ${typeLabel(type)} ${rival}회`} />
                <Bar value={our} color="bg-data" label={`우리 ${ourName} ${typeLabel(type)} ${our}회`} />
              </div>
              {gap ? (
                <span className="col-start-2 w-fit rounded-full bg-rose-500/15 px-2 py-0.5 text-[11px] font-bold text-rose-300 ring-1 ring-rose-400/30 sm:col-start-auto sm:col-span-2 sm:justify-self-start">
                  우리 0회 · 격차 {rival}회
                </span>
              ) : null}
            </li>
          );
        })}
      </ul>

      {missing.length > 0 ? (
        <p className="rounded-lg border border-rose-400/25 bg-rose-500/[0.07] px-3 py-2 text-[13px] leading-relaxed text-rose-100">
          <strong className="font-bold text-rose-300">{rivalTag}에게 있고 우리에게 없는 출처 유형:</strong> {missing.map(typeLabel).join(', ')}
        </p>
      ) : null}
    </div>
  );
}

function rivalLabel(tag: string) {
  return tag || '1위';
}
