import { SOURCE_TYPE_BADGE, surfaceHex, surfaceLabel, typeLabel } from '@/lib/genrank/labels';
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
        const citedRate = answers && answers.answers > 0 ? Math.round((answers.cited_answers / answers.answers) * 100) : null;
        return (
          <div key={modelId} className="flex flex-col rounded-xl border border-line bg-surface/60 p-3.5">
            <div className="flex items-baseline justify-between gap-2">
              <p className="flex items-center gap-2 text-sm font-semibold text-fg">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: surfaceHex(modelId) }} />
                {surfaceLabel(modelId, nameBy.get(modelId))}
              </p>
              <span className="tnum shrink-0 font-mono text-[11px] text-fg-muted">가중치 {weightBy.get(modelId) ?? '—'}%</span>
            </div>
            {answers ? (
              <p className="tnum mt-1.5 text-xs text-fg-soft">
                답변 {answers.answers}/{answers.asked} · 출처 인용 <strong className="text-fg">{answers.cited_answers}</strong>
                {citedRate !== null ? <span className="text-fg-muted"> ({citedRate}%)</span> : null}
              </p>
            ) : null}
            {topTypes.length > 0 ? (
              <div className="mt-2.5 flex flex-wrap gap-1">
                {topTypes.map((t) => (
                  <span key={t.type} className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[11px] leading-none ${SOURCE_TYPE_BADGE[t.type] ?? 'bg-type-other-soft text-type-other border-type-other-line'}`}>
                    {typeLabel(t.type)} <span className="tnum opacity-70">{t.responses}</span>
                  </span>
                ))}
              </div>
            ) : (
              <p className="mt-2 text-[11px] text-fg-muted">유형별 집계 없음</p>
            )}
            {topDomains.length > 0 ? (
              <ul className="mt-2.5 space-y-1.5 border-t border-line pt-2.5 text-xs">
                {topDomains.map((d) => (
                  <li key={d.domain} className="flex items-baseline justify-between gap-2">
                    <span className="break-all text-fg-soft">{d.domain}</span>
                    <span className="tnum shrink-0 text-fg-muted">{d.responses}건</span>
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
