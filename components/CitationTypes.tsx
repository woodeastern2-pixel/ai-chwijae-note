import { SOURCE_TYPE_BAR, typeExample, typeLabel } from '@/lib/genrank/labels';
import type { CitationType, SurfaceAnswers } from '@/lib/genrank/types';
import { citationTypeResponses, sumBy } from '@/lib/report/rules';

interface CitationTypesProps {
  types: CitationType[];
  answers: SurfaceAnswers[];
}

/** Share of source types across a category's answers this week (sum of per-surface responses). */
export function CitationTypes({ types, answers }: CitationTypesProps) {
  const rows = citationTypeResponses(types).filter((r) => r.responses > 0);
  if (rows.length === 0) return null;
  const max = rows[0].responses;
  const citedAnswers = sumBy(answers, (a) => a.cited_answers);
  return (
    <div className="rounded-lg border-2 border-ink bg-white p-3 sm:p-4">
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-1">
        <h4 className="font-semibold">출처 유형 분포</h4>
        <p className="text-[11px] text-ink-soft">이번 주 인용 답변 {citedAnswers.toLocaleString('ko-KR')}건 · 유형은 답변당 한 번 집계</p>
      </div>
      <ul className="space-y-2">
        {rows.map((row) => (
          <li key={row.type}>
            <div className="flex items-baseline justify-between gap-2 text-sm">
              <span className="font-medium">
                {typeLabel(row.type)} <span className="text-[11px] font-normal text-ink-soft">{typeExample(row.type)}</span>
              </span>
              <span className="tnum shrink-0 text-xs">
                <strong className="text-sm">{row.share}%</strong> <span className="text-ink-soft">({row.responses}건)</span>
              </span>
            </div>
            <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-paper-deep">
              <div className={`h-full rounded-full ${SOURCE_TYPE_BAR[row.type] ?? 'bg-ink'}`} style={{ width: `${(row.responses / max) * 100}%` }} />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
