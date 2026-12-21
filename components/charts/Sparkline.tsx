interface SparklineProps {
  /** Values on a 0..1 quality scale (higher = better). */
  values: number[];
  width?: number;
  height?: number;
  stroke?: string;
  className?: string;
}

/** Tiny area sparkline for KPI chips (pure SVG, no interaction). */
export function Sparkline({ values, width = 72, height = 24, stroke = 'var(--chart-cyan)', className = '' }: SparklineProps) {
  if (values.length < 2) return null;
  const pad = 2;
  const w = width - pad * 2;
  const h = height - pad * 2;
  const pts = values.map((v, i) => {
    const x = pad + (i / (values.length - 1)) * w;
    const y = pad + (1 - Math.max(0, Math.min(1, v))) * h;
    return [x, y] as const;
  });
  const line = pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const area = `${line} L${pts[pts.length - 1][0].toFixed(1)},${height} L${pts[0][0].toFixed(1)},${height} Z`;
  const last = pts[pts.length - 1];
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className={className} aria-hidden="true">
      <path d={area} style={{ fill: stroke }} opacity="0.12" />
      <path d={line} fill="none" style={{ stroke }} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={last[0]} cy={last[1]} r="2.2" style={{ fill: stroke }} />
    </svg>
  );
}
