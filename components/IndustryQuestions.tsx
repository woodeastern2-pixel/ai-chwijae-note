import { intentLabel } from '@/lib/genrank/labels';
import type { CategoryQuestion } from '@/lib/genrank/types';
import { formatScore } from '@/lib/report/format';

/** Category questions ordered by GenRank's question rank score, with search signals and publish gate. */
export function IndustryQuestions({ questions }: { questions: CategoryQuestion[] }) {
  if (questions.length === 0) {
    return <p className="rounded border border-dashed border-ink/30 bg-white/60 px-3 py-4 text-sm text-ink-soft">이 업종의 질문 데이터를 불러오지 못했습니다.</p>;
  }
  return (
    <ol className="space-y-2.5">
      {questions.map((question, index) => {
        const signals = question.signals;
        return (
          <li key={question.slug} className="rounded-lg border-2 border-ink bg-white p-3 sm:p-4">
            <div className="flex flex-wrap items-center gap-2 text-[11px] text-ink-soft">
              <span className="tnum font-serif text-base font-bold text-ink">{index + 1}</span>
              <span className="rounded border border-ink/40 bg-paper px-1.5 py-0.5 font-medium text-ink">{intentLabel(question.intent)}</span>
              {question.gate?.published ? (
                <span className="rounded bg-teal-100 px-1.5 py-0.5 text-teal-900">정식 순위 공개</span>
              ) : (
                <span className="rounded bg-stone-200 px-1.5 py-0.5">공개 전</span>
              )}
              <span className="tnum">질문 랭킹 {formatScore(question.rank?.score)}</span>
              <span className="tnum">측정 {question.weeks_measured}주</span>
            </div>
            <p className="mt-1.5 font-serif text-lg font-bold leading-snug">{question.text}</p>
            <p className="tnum mt-1.5 text-[11px] text-ink-soft">
              검색 신호: 네이버 PC {signals?.naver_pc?.toLocaleString('ko-KR') ?? '—'} · 네이버 모바일 {signals?.naver_mobile?.toLocaleString('ko-KR') ?? '—'} · 구글{' '}
              {signals?.google?.toLocaleString('ko-KR') ?? '—'}
              {question.estimates?.length ? ` · ${question.estimates.length}개 AI가 중요도 추정` : ''}
            </p>
            <p className="mt-1 text-[11px] text-ink-soft">
              공개 게이트: 4주 · 언급 업체 {question.gate?.entities ?? 0}곳 · AI {question.gate?.models_agreeing ?? 0}곳 일치 ·{' '}
              <a
                href={`https://www.genrank.com/ko-kr/q/${encodeURIComponent(question.slug)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-ink underline underline-offset-2"
              >
                GenRank.com 질문 페이지 ↗
              </a>
            </p>
          </li>
        );
      })}
    </ol>
  );
}
