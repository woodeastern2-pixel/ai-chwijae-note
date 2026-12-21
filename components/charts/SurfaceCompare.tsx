import { shortSurfaceLabel, surfaceHex, surfaceLabel } from '@/lib/genrank/labels';
import type { NoteSurface } from '@/lib/report/buildNote';

interface SurfaceCompareProps {
  surfaces: NoteSurface[];
  ourCells: { model_id: string; trials: number; mentions: number }[];
  rivalCells?: { model_id: string; trials: number; mentions: number }[] | null;
  rivalTag?: string | null;
  rivalName?: string | null;
}

/** Per-AI mention comparison: our rate (cyan) vs rival rate (violet), with the gap in mentions. */
export function SurfaceCompare({ surfaces, ourCells, rivalCells, rivalTag, rivalName }: SurfaceCompareProps) {
  const cellBy = new Map(ourCells.map((c) => [c.model_id, c]));
  const rivalBy = new Map((rivalCells ?? []).map((c) => [c.model_id, c]));
  if (surfaces.length === 0) {
    return <p className="text-sm text-fg-soft">AI별 언급표를 불러오지 못했습니다.</p>;
  }

  return (
    <ul className="space-y-3">
      {surfaces.map((surface) => {
        const cell = cellBy.get(surface.model_id);
        const rival = rivalBy.get(surface.model_id);
        const mentions = cell?.mentions ?? 0;
        const trials = cell?.trials ?? 0;
        const ourRate = trials > 0 ? (mentions / trials) * 100 : 0;
        const rivalRate = rival && rival.trials > 0 ? (rival.mentions / rival.trials) * 100 : null;
        const diff = rival ? rival.mentions - mentions : null;
        return (
          <li key={surface.model_id}>
            <div className="flex items-baseline justify-between gap-2">
              <span className="flex min-w-0 items-center gap-2">
                <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: surfaceHex(surface.model_id) }} />
                <span className="truncate text-[13px] font-medium text-fg">{surfaceLabel(surface.model_id, surface.name)}</span>
                <span className="tnum shrink-0 text-[11px] text-fg-muted">가중치 {surface.weight}%</span>
              </span>
              <span className="tnum shrink-0 text-xs">
                <span className="text-base font-bold text-fg">{mentions}</span>
                <span className="text-fg-muted">/{trials}</span>
                {rival ? (
                  <span className={`ml-2 rounded-full px-1.5 py-0.5 text-[11px] font-semibold ${diff && diff > 0 ? 'bg-rose-500/15 text-rose-300' : diff && diff < 0 ? 'bg-emerald-500/15 text-emerald-300' : 'bg-white/[0.06] text-fg-soft'}`}>
                    {diff === 0 ? '동일' : diff && diff > 0 ? `-${diff}` : `+${Math.abs(diff ?? 0)}`}
                  </span>
                ) : null}
              </span>
            </div>
            <div className="mt-1.5 space-y-1">
              <div className="flex items-center gap-2" title={`우리 ${mentions}/${trials}회 (${Math.round(ourRate)}%)`}>
                <span className="w-9 shrink-0 text-[10.5px] text-fg-muted">우리</span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/[0.06]">
                  <div className="h-full rounded-full bg-data" style={{ width: `${mentions > 0 ? Math.max(ourRate, 4) : 0}%` }} />
                </div>
              </div>
              {rival && rivalRate !== null ? (
                <div className="flex items-center gap-2" title={`${rivalTag ?? '1위'} ${rivalName ?? ''} ${rival.mentions}/${rival.trials}회 (${Math.round(rivalRate)}%)`}>
                  <span className="w-9 shrink-0 truncate text-[10.5px] text-fg-muted">{rivalTag ?? '1위'}</span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/[0.06]">
                    <div className="h-full rounded-full bg-violet/80" style={{ width: `${rival.mentions > 0 ? Math.max(rivalRate, 4) : 0}%` }} />
                  </div>
                </div>
              ) : null}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
