import { intentLabel, shortSurfaceLabel, surfaceHex } from '@/lib/genrank/labels';
import type { NoteQuestionView, NoteSurface } from '@/lib/report/buildNote';
import { formatScore } from '@/lib/report/format';
import { GENRANK_LINK_LABEL, questionUrl } from '@/lib/genrank/links';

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
    return <p className="rounded-sm border border-dashed border-line px-3 py-4 text-sm text-fg-soft">이 업종의 질문 데이터를 불러오지 못했습니다.</p>;
  }
  return (
    <ul className="space-y-2.5">
      {rows.map((question) => {
        const statByModel = new Map(question.models.map((m) => [m.model_id, m]));
        const included = (question.inclusionRate ?? 0) > 0;
        const rate = Math.round((question.inclusionRate ?? 0) * 100);
        return (
          <li key={question.slug} className={`rounded-sm border bg-surface/60 p-3.5 sm:p-4 ${included ? 'border-accent/35' : 'border-line'}`}>
            <div className="flex flex-wrap items-center gap-2 text-[11px] text-fg-muted">
              <span className="rounded-sm border border-line bg-fill-2 px-1.5 py-0.5 font-medium text-fg-soft">{intentLabel(question.intent)}</span>
              {question.gatePublished === true ? (
                <span className="rounded-sm bg-pos-soft px-1.5 py-0.5 text-pos-text ring-1 ring-pos-line">정식 순위 공개</span>
              ) : question.gatePublished === false ? (
                <span className="rounded-sm bg-fill-2 px-1.5 py-0.5">공개 전</span>
              ) : null}
              {question.rankScore !== null ? <span className="tnum font-mono">질문 랭킹 {formatScore(question.rankScore)}</span> : null}
              {question.status !== 'active' ? <span className="rounded-sm bg-warn-soft px-1.5 py-0.5 text-warn-text">은퇴한 질문</span> : null}
              <a
                href={questionUrl(question.slug)}
                target="_blank"
                rel="noopener noreferrer"
                className="ml-auto font-mono text-[11px] text-fg-muted underline decoration-line underline-offset-2 hover:text-accent hover:decoration-accent"
              >
                {GENRANK_LINK_LABEL}
              </a>
            </div>
            <p className="mt-1.5 text-[15px] font-semibold leading-snug text-fg">“{question.text}”</p>

            {hasMentions && question.models.length > 0 ? (
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                <span className={`tnum rounded-sm px-2 py-0.5 text-[11px] font-bold ${included ? 'bg-data/15 text-data ring-1 ring-data/30' : 'bg-fill-2 text-fg-soft'}`}>
                  우리 언급률 {rate}%
                </span>
                {surfaces.map((surface) => {
                  const stat = statByModel.get(surface.model_id);
                  if (!stat || stat.trials === 0) {
                    return (
                      <span key={surface.model_id} className="tnum rounded-sm border border-line px-1.5 py-0.5 text-[11px] text-fg-muted/60">
                        {shortSurfaceLabel(surface.model_id, surface.name)} –
                      </span>
                    );
                  }
                  const hit = stat.mentions > 0;
                  return (
                    <span
                      key={surface.model_id}
                      className={`tnum inline-flex items-center gap-1 rounded-sm border px-1.5 py-0.5 text-[11px] font-medium ${
                        hit ? 'border-data/30 bg-data/10 text-data' : 'border-line bg-fill-1 text-fg-muted'
                      }`}
                      title={`${surface.name}: ${stat.mentions}/${stat.trials}회 언급`}
                    >
                      <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: hit ? surfaceHex(surface.model_id) : 'var(--dot-muted)' }} />
                      {shortSurfaceLabel(surface.model_id, surface.name)} {stat.mentions}/{stat.trials}
                    </span>
                  );
                })}
                {question.meanRank !== null ? (
                  <span className="tnum text-xs text-fg-muted">· 언급된 답변 평균 {formatScore(question.meanRank)}위</span>
                ) : null}
              </div>
            ) : hasMentions ? (
              <p className="mt-2 text-xs text-fg-muted">GenRank가 제공한 이 브랜드의 상위 질문 10개에는 아직 없습니다.</p>
            ) : (
              <p className="mt-2 text-xs text-fg-muted">아직 이 브랜드는 이 질문의 AI 답변에 나오지 않았습니다. 이 질문의 1위 브랜드는 아래 “질문 속 실제 답변”에서 볼 수 있습니다.</p>
            )}
          </li>
        );
      })}
    </ul>
  );
}
