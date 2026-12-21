import { typeExample, typeHex, typeLabel } from '@/lib/genrank/labels';
import type { CitationType, SurfaceAnswers } from '@/lib/genrank/types';
import { citationTypeResponses, sumBy } from '@/lib/report/rules';
import { DonutChart } from './charts/DonutChart';

interface CitationTypesProps {
  types: CitationType[];
  answers: SurfaceAnswers[];
}

/** Share of source types across a category's answers this week (donut + legend). */
export function CitationTypes({ types, answers }: CitationTypesProps) {
  const rows = citationTypeResponses(types).filter((r) => r.responses > 0);
  if (rows.length === 0) return null;
  const citedAnswers = sumBy(answers, (a) => a.cited_answers);
  return (
    <div className="rounded-2xl border border-line bg-surface/70 p-4 sm:p-5">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-1">
        <h4 className="font-display text-sm font-semibold text-fg">출처 유형 분포</h4>
        <p className="text-[11px] text-fg-muted">이번 주 인용 답변 {citedAnswers.toLocaleString('ko-KR')}건 · 유형은 답변당 한 번 집계</p>
      </div>
      <DonutChart
        centerLabel={citedAnswers.toLocaleString('ko-KR')}
        centerSub="인용 답변"
        segments={rows.map((r) => ({ key: r.type, label: `${typeLabel(r.type)} · ${typeExample(r.type)}`, value: r.responses, color: typeHex(r.type) }))}
      />
    </div>
  );
}
