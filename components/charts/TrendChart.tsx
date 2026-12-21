import type { TrendPoint } from '@/lib/genrank/types';
import { shortDate } from '@/lib/report/format';

interface TrendChartProps {
  trend: TrendPoint[];
  className?: string;
}

/** 4-edition rank trend as a line + area chart (higher on the chart = closer to #1). */
export function TrendChart({ trend, className = '' }: TrendChartProps) {
  if (trend.length === 0) {
    return <p className="text-xs text-fg-muted">직전 에디션 추이가 없습니다.</p>;
  }
  const W = 360;
  const H = 168;
  const padX = 30;
  const padTop = 28;
  const padBottom = 30;
  const innerW = W - padX * 2;
  const innerH = H - padTop - padBottom;
  const points = trend.map((p, i) => {
    const quality = p.total > 1 ? (p.total - p.rank) / (p.total - 1) : 0.5;
    const x = trend.length === 1 ? W / 2 : padX + (i / (trend.length - 1)) * innerW;
    const y = padTop + (1 - Math.max(0, Math.min(1, quality))) * innerH;
    return { ...p, quality, x, y };
  });
  const line = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const baseline = padTop + innerH;
  const area = `${line} L${points[points.length - 1].x.toFixed(1)},${baseline} L${points[0].x.toFixed(1)},${baseline} Z`;
  const last = points[points.length - 1];

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={`h-auto w-full ${className}`} role="img" aria-label="최근 4개 에디션 순위 추이 차트">
      <defs>
        <linearGradient id="trend-area" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" style={{ stopColor: 'var(--chart-cyan)' }} stopOpacity="0.35" />
          <stop offset="100%" style={{ stopColor: 'var(--chart-cyan)' }} stopOpacity="0" />
        </linearGradient>
      </defs>
      {[0, 0.5, 1].map((f) => (
        <line
          key={f}
          x1={padX}
          x2={W - padX}
          y1={padTop + f * innerH}
          y2={padTop + f * innerH}
          style={{ stroke: 'var(--chart-grid)' }}
          strokeDasharray={f === 1 ? undefined : '3 5'}
        />
      ))}
      <path d={area} fill="url(#trend-area)" />
      <path d={line} fill="none" style={{ stroke: 'var(--chart-cyan)' }} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />

      {points.map((p, i) => {
        const isLast = i === points.length - 1;
        return (
          <g key={p.week_start}>
            <circle
              cx={p.x}
              cy={p.y}
              r={isLast ? 5 : 3.6}
              style={{ fill: isLast ? 'var(--chart-cyan)' : 'var(--chart-point-stroke)', stroke: 'var(--chart-cyan)' }}
              strokeWidth="2"
            >
              <title>{`${p.week_start} · ${p.rank}위 / ${p.total}곳`}</title>
            </circle>
            <text
              x={p.x}
              y={p.y - 10}
              textAnchor="middle"
              style={{ fill: isLast ? 'var(--chart-label)' : 'var(--chart-label-soft)' }}
              fontSize="12"
              fontWeight={isLast ? 700 : 500}
            >
              {p.rank}위
            </text>
            <text x={p.x} y={H - 10} textAnchor="middle" style={{ fill: 'var(--chart-label-muted)' }} fontSize="10.5">
              {shortDate(p.week_start)}
            </text>
            <text x={p.x} y={H - 22} textAnchor="middle" style={{ fill: 'var(--chart-label-faint)' }} fontSize="10">
              /{p.total}곳
            </text>
          </g>
        );
      })}
    </svg>
  );
}
