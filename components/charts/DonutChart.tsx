interface DonutSegment {
  key: string;
  label: string;
  value: number;
  color: string;
}

interface DonutChartProps {
  segments: DonutSegment[];
  centerLabel?: string;
  centerSub?: string;
  size?: number;
}

/** Compact SVG donut for category citation-type distribution. */
export function DonutChart({ segments, centerLabel, centerSub, size = 148 }: DonutChartProps) {
  const rows = segments.filter((s) => s.value > 0);
  const total = rows.reduce((sum, s) => sum + s.value, 0);
  if (rows.length === 0 || total === 0) return null;
  const r = 54;
  const c = 2 * Math.PI * r;
  const strokeW = 16;
  let acc = 0;

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center sm:gap-6">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg viewBox="0 0 140 140" className="h-full w-full" role="img" aria-label="출처 유형 분포 도넛 차트">
          <circle cx="70" cy="70" r={r} fill="none" style={{ stroke: 'var(--chart-track)' }} strokeWidth={strokeW} />
          {rows.map((s) => {
            const len = (s.value / total) * c;
            const dash = `${Math.max(len - 1.5, 0.5)} ${c - Math.max(len - 1.5, 0.5)}`;
            const el = (
              <circle
                key={s.key}
                cx="70"
                cy="70"
                r={r}
                fill="none"
                style={{ stroke: s.color }}
                strokeWidth={strokeW}
                strokeDasharray={dash}
                strokeDashoffset={-acc}
                transform="rotate(-90 70 70)"
              >
                <title>{`${s.label} ${Math.round((s.value / total) * 100)}% (${s.value}건)`}</title>
              </circle>
            );
            acc += len;
            return el;
          })}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="tnum font-display text-xl font-bold leading-none text-fg">{centerLabel ?? total.toLocaleString('ko-KR')}</span>
          {centerSub ? <span className="mt-1 text-[11px] text-fg-muted">{centerSub}</span> : null}
        </div>
      </div>
      <ul className="w-full space-y-1.5 text-xs">
        {rows.map((s) => (
          <li key={s.key} className="flex items-center justify-between gap-3">
            <span className="inline-flex min-w-0 items-center gap-2">
              <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ backgroundColor: s.color }} />
              <span className="truncate text-fg-soft">{s.label}</span>
            </span>
            <span className="tnum shrink-0 text-fg">
              {Math.round((s.value / total) * 100)}%
              <span className="ml-1 text-fg-muted">({s.value})</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
