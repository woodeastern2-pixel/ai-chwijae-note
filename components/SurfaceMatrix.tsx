import Link from 'next/link';
import { shortSurfaceLabel, surfaceLabel } from '@/lib/genrank/labels';
import type { CategoryMatrixResponse } from '@/lib/genrank/types';
import type { NoteSurface } from '@/lib/report/buildNote';

interface SurfaceMatrixProps {
  surfaces: NoteSurface[];
  rows: CategoryMatrixResponse['rows'];
  ourId?: string;
  rivalId?: string | null;
  linkToNotes?: boolean;
}

function heatClass(mentions: number, max: number): string {
  if (!max || mentions <= 0) return 'bg-stone-100 text-stone-400';
  const ratio = mentions / max;
  if (ratio >= 0.75) return 'bg-accent text-white';
  if (ratio >= 0.5) return 'bg-teal-300 text-ink';
  if (ratio >= 0.25) return 'bg-teal-100 text-ink';
  return 'bg-teal-50 text-ink';
}

/** 4-week mentions per AI surface for the top rows of a category (our row pinned + highlighted). */
export function SurfaceMatrix({ surfaces, rows, ourId, rivalId, linkToNotes = true }: SurfaceMatrixProps) {
  if (rows.length === 0 || surfaces.length === 0) return null;
  const maxBySurface = new Map<string, number>();
  for (const s of surfaces) {
    maxBySurface.set(s.model_id, Math.max(...rows.map((r) => r.cells.find((c) => c.model_id === s.model_id)?.mentions ?? 0), 1));
  }

  return (
    <div className="overflow-x-auto rounded-lg border-2 border-ink bg-white no-scrollbar">
      <table className="w-full min-w-[640px] border-collapse text-sm">
        <thead>
          <tr className="border-b-2 border-ink bg-paper-deep/70 text-left">
            <th className="sticky left-0 z-10 bg-paper-deep/95 px-3 py-2 text-xs font-bold">
              순위 · 브랜드
            </th>
            {surfaces.map((s) => (
              <th key={s.model_id} className="px-2 py-2 text-center text-[11px] font-semibold leading-tight">
                <span className="hidden sm:inline">{surfaceLabel(s.model_id, s.name)}</span>
                <span className="sm:hidden">{shortSurfaceLabel(s.model_id, s.name)}</span>
                <span className="block text-[10px] font-normal text-ink-soft">{s.weight}%</span>
              </th>
            ))}
            <th className="px-2 py-2 text-center text-[11px] font-semibold">
              합계
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const isUs = row.id === ourId;
            const isRival = row.id === rivalId;
            return (
              <tr
                key={row.id}
                className={`border-b border-stone-200 last:border-b-0 ${isUs ? 'bg-highlight/70 font-semibold' : isRival ? 'bg-white' : 'bg-white'}`}
              >
                <td className={`sticky left-0 z-10 px-3 py-2 ${isUs ? 'bg-highlight' : 'bg-white'}`}>
                  <span className="tnum mr-2 inline-block w-5 text-right text-ink-soft">{row.rank ?? '—'}</span>
                  {linkToNotes && row.rank !== null ? (
                    <Link href={`/note/${row.id}`} className="hover:underline hover:underline-offset-2">
                      {row.name}
                    </Link>
                  ) : (
                    <span>{row.name}</span>
                  )}
                  {isUs ? <span className="ml-1.5 rounded bg-ink px-1.5 py-0.5 text-[10px] font-bold text-paper">우리</span> : null}
                  {isRival ? (
                    <span className="ml-1.5 rounded border border-ink px-1.5 py-0.5 text-[10px] font-bold">
                      {row.rank === 1 ? '1위' : `${row.rank}위`}
                    </span>
                  ) : null}
                </td>
                {surfaces.map((s) => {
                  const cell = row.cells.find((c) => c.model_id === s.model_id);
                  const mentions = cell?.mentions ?? 0;
                  const trials = cell?.trials ?? 0;
                  return (
                    <td key={s.model_id} className="px-1.5 py-1 text-center">
                      <span
                        className={`tnum inline-block w-full rounded px-1.5 py-1 text-[13px] font-semibold ${heatClass(mentions, maxBySurface.get(s.model_id) ?? 1)}`}
                        title={`${surfaceLabel(s.model_id, s.name)}: ${mentions}/${trials}회`}
                      >
                        {mentions}
                      </span>
                    </td>
                  );
                })}
                <td className="tnum px-2 py-2 text-center">
                  {row.total.mentions}
                  <span className="block text-[10px] font-normal text-ink-soft">/{row.total.trials}</span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
