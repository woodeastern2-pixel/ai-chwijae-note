import { formatScore, josaSuffix } from '@/lib/report/format';

interface ScoreGaugeProps {
  score: number | null;
  /** The score of the brand we compare against (1st place, or 2nd when we are 1st). */
  maxScore: number | null;
  rank: number | null;
  total: number | null;
  categoryName: string;
  rivalName?: string | null;
  /** rival.score - our.score (positive = we are behind). */
  gap?: number | null;
  size?: number;
}

/** Circular score gauge: our GenRank score relative to the comparison brand (circumference ring + centre numeral). */
export function ScoreGauge({ score, maxScore, rank, total, categoryName, rivalName, gap, size = 188 }: ScoreGaugeProps) {
  const r = 70;
  const c = 2 * Math.PI * r;
  const ratio = score !== null && maxScore && maxScore > 0 ? Math.max(0, Math.min(1, score / maxScore)) : 0;
  const sizeClass = size <= 160 ? 'h-36 w-36' : 'h-48 w-48';
  const scoreText = score !== null ? formatScore(score) : '—';

  return (
    <div className="flex flex-col items-center">
      <div className={`relative ${sizeClass}`}>
        <svg viewBox="0 0 180 180" className="h-full w-full" role="img" aria-label={`GenRank 점수 ${scoreText}점, ${categoryName} ${rank ?? '—'}위`}>
          <defs>
            <linearGradient id="score-gauge-grad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" style={{ stopColor: 'var(--chart-cyan)' }} />
              <stop offset="100%" style={{ stopColor: 'var(--chart-indigo)' }} />
            </linearGradient>
          </defs>
          <circle cx="90" cy="90" r={r} fill="none" style={{ stroke: 'var(--chart-track)' }} strokeWidth="11" />
          {/* inner tick ring for a technical dash */}
          <circle cx="90" cy="90" r="56" fill="none" style={{ stroke: 'var(--chart-ring)' }} strokeWidth="1" strokeDasharray="2 5" />
          <circle
            cx="90"
            cy="90"
            r={r}
            fill="none"
            stroke="url(#score-gauge-grad)"
            strokeWidth="11"
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={c * (1 - ratio)}
            transform="rotate(-90 90 90)"
          />
          <text x="90" y="90" textAnchor="middle" style={{ fill: 'var(--chart-label)' }} fontFamily="var(--font-display)" fontSize="36" fontWeight="800" letterSpacing="-1">
            {scoreText}
          </text>
          <text x="90" y="108" textAnchor="middle" style={{ fill: 'var(--chart-label-muted)' }} fontSize="11" fontWeight="500">
            GENRANK SCORE
          </text>
          <text x="90" y="128" textAnchor="middle" style={{ fill: 'var(--chart-label-soft)' }} fontSize="12" fontWeight="600">
            {categoryName} {rank !== null ? `${rank}위` : '순위 밖'}
            {total ? ` / ${total.toLocaleString('ko-KR')}곳` : ''}
          </text>
        </svg>
      </div>
      {rivalName ? (
        <p className="mt-1 text-center text-xs leading-relaxed text-fg-soft">
          {gap !== null && gap !== undefined ? (
            gap > 0 ? (
              <>
                <span className="font-semibold text-fg">{rivalName}</span>
                {josaSuffix(rivalName, '와/과')} <span className="tnum font-semibold text-neg">{formatScore(gap)}점</span> 차이
              </>
            ) : (
              <>
                <span className="font-semibold text-fg">{rivalName}</span>보다 <span className="tnum font-semibold text-pos">{formatScore(Math.abs(gap))}점</span> 앞섬
              </>
            )
          ) : (
            <>{rivalName} 비교</>
          )}
        </p>
      ) : null}
    </div>
  );
}
