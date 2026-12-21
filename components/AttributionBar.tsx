import { dotDate, weekLabel } from '@/lib/report/format';

interface AttributionBarProps {
  weekStart: string;
  methodologyVersion: string;
  next?: { version: string; effective_from: string } | null;
  genrankHref?: string;
  className?: string;
}

/** Required attribution line: "출처: GenRank.com" + measured week + methodology version. */
export function AttributionBar({ weekStart, methodologyVersion, next, genrankHref, className = '' }: AttributionBarProps) {
  return (
    <div
      className={`flex flex-wrap items-center gap-x-2.5 gap-y-1 rounded-md border-2 border-ink bg-ink px-3 py-2 text-[12px] leading-snug text-paper sm:text-[13px] ${className}`}
    >
      <a
        href="https://www.genrank.com"
        target="_blank"
        rel="noopener noreferrer"
        className="font-bold underline decoration-paper/50 underline-offset-4 hover:decoration-paper"
      >
        출처: GenRank.com
      </a>
      <span className="text-paper/35">|</span>
      <span>
        <strong className="font-semibold">{weekLabel(weekStart)}</strong> ({dotDate(weekStart)} 에디션)
      </span>
      <span className="text-paper/35">|</span>
      <span>Methodology {methodologyVersion}</span>
      {next ? (
        <>
          <span className="text-paper/35">|</span>
          <span className="text-paper/70">
            다음 에디션 {dotDate(next.effective_from)} · v{next.version}
          </span>
        </>
      ) : null}
      {genrankHref ? (
        <>
          <span className="hidden text-paper/35 sm:inline">|</span>
          <a
            href={genrankHref}
            target="_blank"
            rel="noopener noreferrer"
            className="text-paper/80 underline decoration-paper/30 underline-offset-4 hover:text-paper hover:decoration-paper"
          >
            GenRank.com에서 원본 보기 ↗
          </a>
        </>
      ) : null}
    </div>
  );
}
