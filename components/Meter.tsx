import { clamp01 } from '@/lib/report/format';

interface MeterProps {
  value: number;
  max: number;
  className?: string;
  barClassName?: string;
  label?: string;
}

/** Simple horizontal bar. `value`/`max` are raw counts. */
export function Meter({ value, max, className = '', barClassName = 'bg-data', label }: MeterProps) {
  const ratio = max > 0 ? clamp01(value / max) : 0;
  return (
    <div
      className={`h-1.5 w-full overflow-hidden rounded-full bg-white/[0.07] ${className}`}
      role="img"
      aria-label={label ?? `${value} / ${max}`}
    >
      <div className={`h-full rounded-full ${barClassName}`} style={{ width: `${Math.max(ratio * 100, value > 0 ? 4 : 0)}%` }} />
    </div>
  );
}
