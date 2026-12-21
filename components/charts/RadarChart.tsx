import { shortSurfaceLabel, surfaceHex, surfaceLabel } from '@/lib/genrank/labels';
import { josa } from '@/lib/report/format';
import type { NoteSurface } from '@/lib/report/buildNote';

interface RadarChartProps {
  surfaces: NoteSurface[];
  ourCells: { model_id: string; trials: number; mentions: number }[];
  rivalCells?: { model_id: string; trials: number; mentions: number }[] | null;
  ourName: string;
  rivalName?: string | null;
}

interface AxisPoint {
  x: number;
  y: number;
}

function pointAt(cx: number, cy: number, radius: number, angleDeg: number): AxisPoint {
  const rad = (angleDeg * Math.PI) / 180;
  return { x: cx + radius * Math.cos(rad), y: cy + radius * Math.sin(rad) };
}

function polygon(points: AxisPoint[]): string {
  return points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
}

/** 6-axis radar: mention rate (mentions/trials) of our brand vs the comparison brand on each AI surface. */
export function RadarChart({ surfaces, ourCells, rivalCells, ourName, rivalName }: RadarChartProps) {
  if (surfaces.length < 3 || ourCells.length === 0) return null;
  const n = surfaces.length;
  const cx = 170;
  const cy = 162;
  const R = 98;
  const ourBy = new Map(ourCells.map((c) => [c.model_id, c]));
  const rivalBy = new Map((rivalCells ?? []).map((c) => [c.model_id, c]));

  const rate = (cell: { mentions: number; trials: number } | undefined) => (cell && cell.trials > 0 ? cell.mentions / cell.trials : 0);

  const axes = surfaces.map((s, i) => {
    const angle = -90 + (i * 360) / n;
    const ourCell = ourBy.get(s.model_id);
    const rivalCell = rivalBy.get(s.model_id);
    const ourRate = rate(ourCell);
    const rivalRate = rate(rivalCell);
    return { surface: s, angle, ourCell, rivalCell, ourRate, rivalRate };
  });

  const rings = [0.25, 0.5, 0.75, 1];
  const ourPoints = axes.map((a) => pointAt(cx, cy, R * a.ourRate, a.angle));
  const rivalPoints = axes.map((a) => pointAt(cx, cy, R * a.rivalRate, a.angle));

  const labelPos = (a: (typeof axes)[number]) => {
    const p = pointAt(cx, cy, R + 24, a.angle);
    const cos = Math.cos((a.angle * Math.PI) / 180);
    const sin = Math.sin((a.angle * Math.PI) / 180);
    const anchor: 'start' | 'end' | 'middle' = cos > 0.35 ? 'start' : cos < -0.35 ? 'end' : 'middle';
    const dy = sin > 0.6 ? 10 : sin < -0.6 ? -4 : 3;
    return { ...p, anchor, dy };
  };

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-fg-soft">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2 w-2 rounded-full bg-data" /> 우리 {ourName}
        </span>
        {rivalName ? (
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2 w-2 rounded-full bg-violet" /> {rivalName}
          </span>
        ) : null}
        <span className="text-fg-muted">축 = AI별 언급률 (언급/질문)</span>
      </div>
      <svg viewBox="0 0 340 330" className="h-auto w-full" role="img" aria-label={`${josa(ourName, '와/과')} ${rivalName ?? '비교 브랜드'}의 AI별 언급률 레이더 차트`}>
        <defs>
          <linearGradient id="radar-fill" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" style={{ stopColor: 'var(--chart-cyan)' }} stopOpacity="0.38" />
            <stop offset="100%" style={{ stopColor: 'var(--chart-indigo)' }} stopOpacity="0.22" />
          </linearGradient>
        </defs>
        {rings.map((f) => (
          <polygon
            key={f}
            points={polygon(axes.map((a) => pointAt(cx, cy, R * f, a.angle)))}
            style={{ fill: f === 1 ? 'var(--chart-surface)' : 'none', stroke: 'var(--chart-grid)' }}
            strokeWidth="1"
          />
        ))}
        {axes.map((a) => {
          const end = pointAt(cx, cy, R, a.angle);
          return (
            <line
              key={a.surface.model_id}
              x1={cx}
              y1={cy}
              x2={end.x}
              y2={end.y}
              style={{ stroke: 'var(--chart-axis)' }}
              strokeWidth="1"
            />
          );
        })}
        {rings.map((f) => {
          const p = pointAt(cx, cy, R * f, -90);
          return (
            <text key={f} x={cx + 4} y={p.y + 3} style={{ fill: 'var(--chart-label-muted)' }} fontSize="10">
              {Math.round(f * 100)}%
            </text>
          );
        })}

        {rivalName ? (
          <polygon
            points={polygon(rivalPoints)}
            style={{ fill: 'var(--chart-violet-soft)', stroke: 'var(--chart-violet)' }}
            strokeWidth="1.6"
            strokeDasharray="4 4"
            strokeLinejoin="round"
          />
        ) : null}
        <polygon
          points={polygon(ourPoints)}
          fill="url(#radar-fill)"
          style={{ stroke: 'var(--chart-cyan)' }}
          strokeWidth="2"
          strokeLinejoin="round"
        />

        {axes.map((a, i) => (
          <g key={a.surface.model_id}>
            <circle
              cx={ourPoints[i].x}
              cy={ourPoints[i].y}
              r="3.6"
              style={{ fill: 'var(--chart-cyan)', stroke: 'var(--chart-point-stroke)' }}
              strokeWidth="1.4"
            >
              <title>{`${surfaceLabel(a.surface.model_id, a.surface.name)} — ${ourName} ${a.ourCell?.mentions ?? 0}/${a.ourCell?.trials ?? 0}회 (${Math.round(a.ourRate * 100)}%)`}</title>
            </circle>
            {rivalName ? (
              <circle
                cx={rivalPoints[i].x}
                cy={rivalPoints[i].y}
                r="3"
                style={{ fill: 'var(--chart-violet)', stroke: 'var(--chart-point-stroke)' }}
                strokeWidth="1.2"
              >
                <title>{`${surfaceLabel(a.surface.model_id, a.surface.name)} — ${rivalName} ${a.rivalCell?.mentions ?? 0}/${a.rivalCell?.trials ?? 0}회 (${Math.round(a.rivalRate * 100)}%)`}</title>
              </circle>
            ) : null}
            {(() => {
              const lp = labelPos(a);
              return (
                <text x={lp.x} y={lp.y + lp.dy} textAnchor={lp.anchor} style={{ fill: 'var(--chart-label)' }} fontSize="11.5" fontWeight="600">
                  {shortSurfaceLabel(a.surface.model_id, a.surface.name)}
                  <tspan x={lp.x} dy="13" style={{ fill: 'var(--chart-label-soft)' }} fontSize="10.5" fontWeight="400">
                    {Math.round(a.ourRate * 100)}% · {a.ourCell?.mentions ?? 0}/{a.ourCell?.trials ?? 0}
                  </tspan>
                </text>
              );
            })()}
          </g>
        ))}
      </svg>
      <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs sm:grid-cols-3">
        {axes.map((a) => (
          <li key={a.surface.model_id} className="flex items-center justify-between gap-2">
            <span className="inline-flex min-w-0 items-center gap-1.5">
              <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: surfaceHex(a.surface.model_id) }} />
              <span className="truncate text-fg-soft">{shortSurfaceLabel(a.surface.model_id, a.surface.name)}</span>
            </span>
            <span className="tnum shrink-0 text-fg">
              {a.ourCell?.mentions ?? 0}
              <span className="text-fg-muted">/{a.ourCell?.trials ?? 0}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
