import Link from 'next/link';
import type { CategoryRankingRow } from '@/lib/genrank/types';
import { formatScore } from '@/lib/report/format';

interface RankingsTableProps {
  rankings: CategoryRankingRow[];
  ourId?: string;
  demo?: boolean;
}

function Delta({ rank, previous }: { rank: number; previous: number | null }) {
  if (previous === null || previous === undefined) return <span className="text-[10px] text-ink-soft">NEW</span>;
  const diff = previous - rank;
  if (diff > 0) return <span className="text-[11px] font-bold text-accent">▲ {diff}</span>;
  if (diff < 0) return <span className="text-[11px] font-bold text-stamp">▼ {Math.abs(diff)}</span>;
  return <span className="text-[11px] text-ink-soft">–</span>;
}

export function RankingsTable({ rankings, ourId, demo = false }: RankingsTableProps) {
  if (rankings.length === 0) {
    return <p className="rounded border border-dashed border-ink/30 bg-white/60 px-3 py-4 text-sm text-ink-soft">이번 주 순위 데이터가 없습니다.</p>;
  }
  return (
    <div className="overflow-hidden rounded-lg border-2 border-ink bg-white">
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="border-b-2 border-ink bg-paper-deep/70 text-left text-xs">
            <th className="w-16 px-3 py-2">순위</th>
            <th className="px-2 py-2">브랜드</th>
            <th className="w-20 px-2 py-2 text-right">점수</th>
            <th className="w-16 px-3 py-2 text-right">변동</th>
          </tr>
        </thead>
        <tbody>
          {rankings.map((row) => {
            const isUs = row.id === ourId;
            return (
              <tr key={row.id} className={`border-b border-stone-200 last:border-b-0 ${isUs ? 'bg-highlight/70 font-semibold' : ''}`}>
                <td className="tnum px-3 py-2 font-serif text-lg font-bold">{row.rank}</td>
                <td className="px-2 py-2">
                  <Link href={`/note/${row.id}${demo ? '?demo=1' : ''}`} className="underline decoration-ink/25 underline-offset-2 hover:decoration-ink">
                    {row.name}
                  </Link>
                  {isUs ? <span className="ml-1.5 rounded bg-ink px-1.5 py-0.5 text-[10px] font-bold text-paper">우리</span> : null}
                </td>
                <td className="tnum px-2 py-2 text-right">{formatScore(row.score)}</td>
                <td className="tnum px-3 py-2 text-right">
                  <Delta rank={row.rank} previous={row.previous_rank} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
