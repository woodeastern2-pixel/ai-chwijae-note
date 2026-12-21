import { intentLabel, shortSurfaceLabel } from '@/lib/genrank/labels';
import type { NoteQuestionView, NoteSurface } from '@/lib/report/buildNote';
import { formatScore } from '@/lib/report/format';

interface QuestionCardsProps {
  questions: NoteQuestionView[];
  surfaces: NoteSurface[];
  limit?: number;
  hasMentions: boolean;
}

/** Questions measured for a category, with how many times each AI surface named our brand (4-week window). */
export function QuestionCards({ questions, surfaces, limit = 6, hasMentions }: QuestionCardsProps) {
  const rows = questions.slice(0, limit);
  if (rows.length === 0) {
    return <p className="rounded border border-dashed border-ink/30 bg-white/60 px-3 py-4 text-sm text-ink-soft">이 업종의 질문 데이터를 불러오지 못했습니다.</p>;
  }
  return (
    <ul className="space-y-2.5">
      {rows.map((question) => {
        const statByModel = new Map(question.models.map((m) => [m.model_id, m]));
        const included = (question.inclusionRate ?? 0) > 0;
        return (
          <li key={question.slug} className={`rounded-lg border-2 bg-white p-3 sm:p-4 ${included ? 'border-ink' : 'border-ink/20'}`}>
            <div className="flex flex-wrap items-center gap-2 text-[11px] text-ink-soft">
              <span className="rounded border border-ink/40 bg-paper px-1.5 py-0.5 font-medium text-ink">{intentLabel(question.intent)}</span>
              {question.gatePublished === true ? (
                <span className="rounded bg-teal-100 px-1.5 py-0.5 text-teal-900">정식 순위 공개</span>
              ) : question.gatePublished === false ? (
                <span className="rounded bg-stone-200 px-1.5 py-0.5">공개 전</span>
              ) : null}
              {question.rankScore !== null ? <span className="tnum">질문 랭킹 {formatScore(question.rankScore)}</span> : null}
              {question.status !== 'active' ? <span className="rounded bg-amber-100 px-1.5 py-0.5 text-amber-900">은퇴한 질문</span> : null}
            </div>
            <p className="mt-1.5 font-serif text-lg font-bold leading-snug">{question.text}</p>

            {hasMentions && question.models.length > 0 ? (              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                <span className="rounded bg-ink px-2 py-0.5 text-[11px] font-bold text-paper">
                  우리 언급률 {Math.round((question.inclusionRate ?? 0) * 100)}%
                </span>
                {surfaces.map((surface) => {
                  const stat = statByModel.get(surface.model_id);
                  if (!stat || stat.trials === 0) {
                    return (
                      <span key={surface.model_id} className="tnum rounded border border-stone-200 px-1.5 py-0.5 text-[11px] text-stone-400">
                        {shortSurfaceLabel(surface.model_id, surface.name)} –
                      </span>
                    );
                  }
                  const hit = stat.mentions > 0;
                  return (
                    <span
                      key={surface.model_id}
                      className={`tnum rounded border px-1.5 py-0.5 text-[11px] font-medium ${hit ? 'border-accent bg-accent/10 text-accent' : 'border-stone-300 bg-stone-100 text-stone-500'}`}
                      title={`${surface.name}: ${stat.mentions}/${stat.trials}회 불림`}
                    >
                      {shortSurfaceLabel(surface.model_id, surface.name)} {stat.mentions}/{stat.trials}
                    </span>
                  );
                })}
                {question.meanRank !== null ? (
                  <span className="tnum text-xs text-ink-soft">· 불린 답변 평균 {formatScore(question.meanRank)}위</span>
                ) : null}
              </div>
            ) : hasMentions ? (
              <p className="mt-2 text-xs text-ink-soft">GenRank가 제공한 이 브랜드의 상위 질문 10개에는 아직 없습니다.</p>
            ) : (
              <p className="mt-2 text-xs text-ink-soft">아직 이 브랜드는 이 질문의 AI 답변에 나오지 않았습니다. 이 질문의 1위 브랜드는 아래 “질문 속 실제 답변”에서 볼 수 있습니다.</p>
            )}
          </li>
        );
      })}
    </ul>
  );
}
