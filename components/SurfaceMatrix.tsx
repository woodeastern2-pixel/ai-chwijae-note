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
  if (!max || mentions <= 0) return 'bg-white/[0.03] text-fg-muted';
  const ratio = mentions / max;
  if (ratio >= 0.75) return 'bg-data text-canvas font-bold';
  if (ratio >= 0.5) return 'bg-cyan-400/45 text-cyan-50 font-semibold';
  if (ratio >= 0.25) return 'bg-indigo-400/30 text-indigo-50';
  return 'bg-indigo-400/15 text-indigo-100';
}

/** 4-week mentions per AI surface for the top rows of a category (our row pinned + highlighted). */
export function SurfaceMatrix({ surfaces, rows, ourId, rivalId, linkToNotes = true }: SurfaceMatrixProps) {
  if (rows.length === 0 || surfaces.length === 0) return null;
  const maxBySurface = new Map<string, number>();
  for (const s of surfaces) {
    maxBySurface.set(s.model_id, Math.max(...rows.map((r) => r.cells.find((c) => c.model_id === s.model_id)?.mentions ?? 0), 1));
  }

  return (
    <div className="overflow-x-auto rounded-2xl border border-line bg-surface/60 no-scrollbar">
      <table className="w-full min-w-[640px] border-collapse text-sm">
        <thead>
          <tr className="border-b border-line bg-surface-2/80 text-left">
            <th className="sticky left-0 z-10 bg-surface-2 px-3 py-2.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-fg-muted">
              순위 · 브랜드
            </th>
            {surfaces.map((s) => (
              <th key={s.model_id} className="px-2 py-2.5 text-center text-[11px] font-semibold leading-tight text-fg-soft">
                <span className="hidden sm:inline">{surfaceLabel(s.model_id, s.name)}</span>
                <span className="sm:hidden">{shortSurfaceLabel(s.model_id, s.name)}</span>
                <span className="tnum block text-[10px] font-normal text-fg-muted">{s.weight}%</span>
              </th>
            ))}
            <th className="px-2 py-2.5 text-center text-[11px] font-semibold text-fg-soft">합계</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const isUs = row.id === ourId;
            const isRival = row.id === rivalId;
            return (
              <tr key={row.id} className={`border-b border-line last:border-b-0 ${isUs ? 'bg-accent/[0.12]' : ''}`}>
                <td className={`sticky left-0 z-10 px-3 py-2 ${isUs ? 'bg-[#151a2b]' : 'bg-surface'}`}>
                  <span className="tnum mr-2 inline-block w-5 text-right font-mono text-xs text-fg-muted">{row.rank ?? '—'}</span>
                  {linkToNotes && row.rank !== null ? (
                    <Link href={`/note/${row.id}`} className="text-[13px] font-medium text-fg underline-offset-2 hover:text-data hover:underline">
                      {row.name}
                    </Link>
                  ) : (
                    <span className="text-[13px] font-medium text-fg">{row.name}</span>
                  )}
                  {isUs ? <span className="ml-1.5 rounded-full bg-data/15 px-1.5 py-0.5 text-[10px] font-bold text-data ring-1 ring-data/30">우리</span> : null}
                  {isRival && !isUs ? (
                    <span className="ml-1.5 rounded-full border border-violet/40 px-1.5 py-0.5 text-[10px] font-bold text-violet">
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
                        className={`tnum inline-block w-full rounded-md px-1.5 py-1 text-[13px] ${heatClass(mentions, maxBySurface.get(s.model_id) ?? 1)}`}
                        title={`${surfaceLabel(s.model_id, s.name)}: ${mentions}/${trials}회`}
                      >
                        {mentions}
                      </span>
                    </td>
                  );
                })}
                <td className="tnum px-2 py-2 text-center text-fg">
                  {row.total.mentions}
                  <span className="block text-[10px] font-normal text-fg-muted">/{row.total.trials}</span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
