import type { TrendPoint } from '@/lib/genrank/types';
import { shortDate } from '@/lib/report/format';

/** Last four kept editions' rank for the selected category. */
export function TrendStrip({ trend }: { trend: TrendPoint[] }) {
  if (trend.length === 0) return null;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-[11px] font-bold tracking-widest text-ink-soft">4주 순위 추이</span>
      {trend.map((point, index) => (
        <span key={point.week_start} className="inline-flex items-center gap-1.5">
          <span
            className={`tnum inline-flex items-baseline gap-1 rounded border px-2 py-0.5 text-xs ${
              index === trend.length - 1 ? 'border-ink bg-ink font-semibold text-paper' : 'border-ink/25 bg-white text-ink-soft'
            }`}
          >
            <span>{shortDate(point.week_start)}</span>
            <strong className="text-sm">{point.rank}위</strong>
            <span className="opacity-70">/{point.total}</span>
          </span>
          {index < trend.length - 1 ? <span className="text-ink-soft">→</span> : null}
        </span>
      ))}
    </div>
  );
}
