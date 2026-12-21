import { SOURCE_TYPE_BADGE, surfaceLabel, typeLabel } from '@/lib/genrank/labels';
import type { CategoryCitationsResponse } from '@/lib/genrank/types';
import type { NoteSurface } from '@/lib/report/buildNote';

interface SurfacePathsProps {
  surfaces: NoteSurface[];
  citations: CategoryCitationsResponse;
}

/** For each AI surface: share of answers that cited something, top source types and top domains. */
export function SurfacePaths({ surfaces, citations }: SurfacePathsProps) {
  const panels = citations.answers.length > 0 ? citations.answers.map((a) => a.model_id) : surfaces.map((s) => s.model_id);
  const nameBy = new Map(surfaces.map((s) => [s.model_id, s.name]));
  const weightBy = new Map(surfaces.map((s) => [s.model_id, s.weight]));

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {panels.map((modelId) => {
        const answers = citations.answers.find((a) => a.model_id === modelId);
        const topTypes = citations.types
          .map((t) => ({ type: t.type, responses: t.by_model.find((m) => m.model_id === modelId)?.responses ?? 0 }))
          .filter((t) => t.responses > 0)
          .sort((a, b) => b.responses - a.responses)
          .slice(0, 2);
        const topDomains = citations.domains
          .map((d) => ({ domain: d.domain, type: d.type, responses: d.by_model.find((m) => m.model_id === modelId)?.responses ?? 0 }))
          .filter((d) => d.responses > 0)
          .sort((a, b) => b.responses - a.responses)
          .slice(0, 3);
        return (
          <div key={modelId} className="flex flex-col rounded-lg border border-ink/25 bg-white p-3">
            <div className="flex items-baseline justify-between gap-2">
              <p className="font-semibold leading-tight">{surfaceLabel(modelId, nameBy.get(modelId))}</p>
              <span className="tnum shrink-0 text-[11px] text-ink-soft">가중치 {weightBy.get(modelId) ?? '—'}%</span>
            </div>
            {answers ? (
              <p className="tnum mt-1 text-xs text-ink-soft">
                답변 {answers.answers}/{answers.asked} · 그중 출처 인용 <strong className="text-ink">{answers.cited_answers}</strong>
              </p>
            ) : null}
            {topTypes.length > 0 ? (
              <div className="mt-2 flex flex-wrap gap-1">
                {topTypes.map((t) => (
                  <span key={t.type} className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[11px] leading-none ${SOURCE_TYPE_BADGE[t.type] ?? 'bg-stone-200 border-stone-300'}`}>
                    {typeLabel(t.type)} <span className="tnum opacity-70">{t.responses}</span>
                  </span>
                ))}
              </div>
            ) : (
              <p className="mt-2 text-[11px] text-ink-soft">유형별 집계 없음</p>
            )}
            {topDomains.length > 0 ? (
              <ul className="mt-2 space-y-1 border-t border-dashed border-stone-300 pt-2 text-xs">
                {topDomains.map((d) => (
                  <li key={d.domain} className="flex items-baseline justify-between gap-2">
                    <span className="break-all">{d.domain}</span>
                    <span className="tnum shrink-0 text-ink-soft">{d.responses}건</span>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
