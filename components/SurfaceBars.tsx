import { SURFACE_MODEL_NOTE, surfaceLabel } from '@/lib/genrank/labels';
import type { NoteSurface } from '@/lib/report/buildNote';
import { Meter } from './Meter';

interface SurfaceBarsProps {
  surfaces: NoteSurface[];
  ourCells: { model_id: string; trials: number; mentions: number }[];
  rivalCells?: { model_id: string; trials: number; mentions: number }[] | null;
  rivalTag?: string | null;
  rivalName?: string | null;
}

export function SurfaceBars({ surfaces, ourCells, rivalCells, rivalTag, rivalName }: SurfaceBarsProps) {
  const cellBy = new Map(ourCells.map((c) => [c.model_id, c]));
  const rivalBy = new Map((rivalCells ?? []).map((c) => [c.model_id, c]));

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {surfaces.map((surface) => {
        const cell = cellBy.get(surface.model_id);
        const rival = rivalBy.get(surface.model_id);
        const trials = cell?.trials ?? 0;
        const mentions = cell?.mentions ?? 0;
        return (
          <div key={surface.model_id} className="rounded-lg border border-ink/20 bg-white p-3">
            <div className="flex items-baseline justify-between gap-3">
              <div className="min-w-0">
                <p className="font-semibold leading-tight">{surfaceLabel(surface.model_id, surface.name)}</p>
                <p className="mt-0.5 text-[11px] text-ink-soft">
                  가중치 {surface.weight}% · {SURFACE_MODEL_NOTE[surface.model_id] ?? surface.name}
                </p>
              </div>
              <p className="tnum shrink-0 text-right">
                <span className="text-2xl font-bold leading-none">{mentions}</span>
                <span className="text-sm text-ink-soft">/{trials}회</span>
              </p>
            </div>
            <Meter
              value={mentions}
              max={Math.max(trials, 1)}
              className="mt-2.5"
              barClassName={mentions > 0 ? 'bg-accent' : 'bg-stone-300'}
              label={`${surfaceLabel(surface.model_id, surface.name)} ${mentions}/${trials}`}
            />
            {rival ? (
              <p className="tnum mt-1.5 text-xs text-ink-soft">
                {rivalTag ?? '1위'} {rivalName ? `${rivalName} ` : ''}
                {rival.mentions}/{rival.trials}회
              </p>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
