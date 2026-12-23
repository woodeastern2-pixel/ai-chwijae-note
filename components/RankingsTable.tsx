import Link from 'next/link';
import type { CategoryRankingRow } from '@/lib/genrank/types';
import { formatScore } from '@/lib/report/format';
import { GENRANK_LINK_LABEL, entityUrlFor } from '@/lib/genrank/links';

interface RankingsTableProps {
  rankings: CategoryRankingRow[];
  ourId?: string;
  demo?: boolean;
}

function Delta({ rank, previous }: { rank: number; previous: number | null }) {
  if (previous === null || previous === undefined) return <span className="font-mono text-[10px] font-semibold text-data">NEW</span>;
  const diff = previous - rank;
  if (diff > 0) return <span className="tnum text-[11px] font-bold text-pos">▲ {diff}</span>;
  if (diff < 0) return <span className="tnum text-[11px] font-bold text-neg">▼ {Math.abs(diff)}</span>;
  return <span className="text-[11px] text-fg-muted">–</span>;
}

export function RankingsTable({ rankings, ourId, demo = false }: RankingsTableProps) {
  if (rankings.length === 0) {
    return <p className="rounded-sm border border-dashed border-line px-3 py-4 text-sm text-fg-soft">이번 주 순위 데이터가 없습니다.</p>;
  }
  const topScore = Math.max(...rankings.map((r) => r.score), 1);
  return (
    <div className="overflow-hidden rounded-sm border border-line bg-surface/60">
      <div className="grid grid-cols-[2.2rem_1fr_auto] gap-3 border-b border-line bg-surface-2/70 px-3 py-2 font-mono text-[11px] uppercase tracking-wider text-fg-muted">
        <span>순위</span>
        <span>브랜드 · 점수</span>
        <span className="text-right">점수 · 변동</span>
      </div>
      <ol>
        {rankings.map((row) => {
          const isUs = row.id === ourId;
          const width = Math.max((row.score / topScore) * 100, 3);
          return (
            <li
              key={row.id}
              className={`grid grid-cols-[2.2rem_1fr_auto] items-center gap-3 border-b border-line px-3 py-2.5 transition-colors last:border-b-0 ${
                isUs ? 'bg-accent/[0.12]' : 'hover:bg-fill-1'
              }`}
            >
              <span
                className={`tnum grid h-7 w-7 place-items-center rounded-sm font-display text-sm font-bold ${
                  row.rank <= 3 ? 'bg-fg text-canvas' : 'bg-fill-2 text-fg-soft'
                }`}
              >
                {row.rank}
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Link
                    href={`/note/${row.id}${demo ? '?demo=1' : ''}`}
                    className="truncate text-sm font-medium text-fg underline-offset-2 transition-colors hover:text-data hover:underline"
                  >
                    {row.name}
                  </Link>
                  {isUs ? <span className="rounded-full bg-data/15 px-1.5 py-0.5 text-[10px] font-bold text-data ring-1 ring-data/30">우리</span> : null}
                  <a
                    href={entityUrlFor(row)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono text-[10.5px] text-fg-muted underline decoration-line underline-offset-2 hover:text-accent hover:decoration-accent"
                  >
                    {GENRANK_LINK_LABEL}
                  </a>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-fill-2">
                  <div
                    className={`h-full rounded-full ${isUs ? 'bg-data' : 'bg-track-fill'}`}
                    style={{ width: `${width}%` }}
                  />
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="tnum font-display text-sm font-bold text-fg">{formatScore(row.score)}</span>
                <span className="w-9 text-right">
                  <Delta rank={row.rank} previous={row.previous_rank} />
                </span>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
