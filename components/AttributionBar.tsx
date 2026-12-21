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
      className={`flex flex-wrap items-center gap-x-2.5 gap-y-1 rounded-xl border border-line bg-surface/70 px-3 py-2 text-[12px] leading-snug text-fg-soft backdrop-blur sm:text-[13px] ${className}`}
    >
      <a
        href="https://www.genrank.com"
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1.5 font-semibold text-fg transition-colors hover:text-data"
      >
        <span className="inline-block h-1.5 w-1.5 rounded-full bg-data shadow-[0_0_8px_rgba(34,211,238,0.9)]" />
        출처: GenRank.com
      </a>
      <span className="text-fg-muted/60">/</span>
      <span>
        <strong className="tnum font-semibold text-fg">{weekLabel(weekStart)}</strong> <span className="tnum">({dotDate(weekStart)} 에디션)</span>
      </span>
      <span className="text-fg-muted/60">/</span>
      <span className="font-mono text-[12px] text-fg-soft">Methodology {methodologyVersion}</span>
      {next ? (
        <>
          <span className="text-fg-muted/60">/</span>
          <span className="text-fg-muted">
            다음 에디션 <span className="tnum">{dotDate(next.effective_from)}</span> · v{next.version}
          </span>
        </>
      ) : null}
      {genrankHref ? (
        <>
          <span className="hidden text-fg-muted/60 sm:inline">/</span>
          <a
            href={genrankHref}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-accent underline decoration-accent/40 underline-offset-4 hover:decoration-accent"
          >
            GenRank.com에서 원본 보기 ↗
          </a>
        </>
      ) : null}
    </div>
  );
}
