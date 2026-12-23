import { intentLabel } from '@/lib/genrank/labels';
import type { CategoryQuestion } from '@/lib/genrank/types';
import { formatScore } from '@/lib/report/format';
import { GENRANK_LINK_LABEL, questionUrl } from '@/lib/genrank/links';

/** Category questions ordered by GenRank's question rank score, with search signals and publish gate. */
export function IndustryQuestions({ questions }: { questions: CategoryQuestion[] }) {
  if (questions.length === 0) {
    return <p className="rounded-sm border border-dashed border-line px-3 py-4 text-sm text-fg-soft">이 업종의 질문 데이터를 불러오지 못했습니다.</p>;
  }
  return (
    <ol className="space-y-2.5">
      {questions.map((question, index) => {
        const signals = question.signals;
        return (
          <li key={question.slug} className="rounded-sm border border-line bg-surface/60 p-3.5 sm:p-4">
            <div className="flex flex-wrap items-center gap-2 text-[11px] text-fg-muted">
              <span className="tnum grid h-6 w-6 place-items-center rounded-sm bg-fill-2 font-display text-xs font-bold text-fg">{index + 1}</span>
              <span className="rounded-sm border border-line bg-fill-2 px-1.5 py-0.5 font-medium text-fg-soft">{intentLabel(question.intent)}</span>
              {question.gate?.published ? (
                <span className="rounded-sm bg-pos-soft px-1.5 py-0.5 text-pos-text ring-1 ring-pos-line">정식 순위 공개</span>
              ) : (
                <span className="rounded-sm bg-fill-2 px-1.5 py-0.5">공개 전</span>
              )}
              <span className="tnum font-mono">질문 랭킹 {formatScore(question.rank?.score)}</span>
              <span className="tnum font-mono">측정 {question.weeks_measured}주</span>
            </div>
            <p className="mt-2 text-[15px] font-semibold leading-snug text-fg">“{question.text}”</p>
            <p className="tnum mt-1.5 text-[11px] text-fg-muted">
              검색 신호: 네이버 PC {signals?.naver_pc?.toLocaleString('ko-KR') ?? '—'} · 네이버 모바일 {signals?.naver_mobile?.toLocaleString('ko-KR') ?? '—'} · 구글{' '}
              {signals?.google?.toLocaleString('ko-KR') ?? '—'}
              {question.estimates?.length ? ` · ${question.estimates.length}개 AI가 중요도 추정` : ''}
            </p>
            <p className="mt-1 text-[11px] text-fg-muted">
              공개 게이트: 4주 · 언급 업체 {question.gate?.entities ?? 0}곳 · AI {question.gate?.models_agreeing ?? 0}곳 일치 ·{' '}
              <a
                href={questionUrl(question.slug)}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-accent underline decoration-accent/40 underline-offset-2 hover:decoration-accent"
              >
                {GENRANK_LINK_LABEL}
              </a>
            </p>
          </li>
        );
      })}
    </ol>
  );
}
