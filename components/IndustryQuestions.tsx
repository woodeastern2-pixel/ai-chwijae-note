import { intentLabel } from '@/lib/genrank/labels';
import type { CategoryQuestion } from '@/lib/genrank/types';
import { formatScore } from '@/lib/report/format';

/** Category questions ordered by GenRank's question rank score, with search signals and publish gate. */
export function IndustryQuestions({ questions }: { questions: CategoryQuestion[] }) {
  if (questions.length === 0) {
    return <p className="rounded-xl border border-dashed border-line px-3 py-4 text-sm text-fg-soft">이 업종의 질문 데이터를 불러오지 못했습니다.</p>;
  }
  return (
    <ol className="space-y-2.5">
      {questions.map((question, index) => {
        const signals = question.signals;
        return (
          <li key={question.slug} className="rounded-xl border border-line bg-surface/60 p-3.5 sm:p-4">
            <div className="flex flex-wrap items-center gap-2 text-[11px] text-fg-muted">
              <span className="tnum grid h-6 w-6 place-items-center rounded-lg bg-white/[0.06] font-display text-xs font-bold text-fg">{index + 1}</span>
              <span className="rounded-md border border-line bg-white/[0.04] px-1.5 py-0.5 font-medium text-fg-soft">{intentLabel(question.intent)}</span>
              {question.gate?.published ? (
                <span className="rounded-md bg-emerald-400/10 px-1.5 py-0.5 text-emerald-300 ring-1 ring-emerald-400/25">정식 순위 공개</span>
              ) : (
                <span className="rounded-md bg-white/[0.05] px-1.5 py-0.5">공개 전</span>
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
                href={`https://www.genrank.com/ko-kr/q/${encodeURIComponent(question.slug)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-accent underline decoration-accent/40 underline-offset-2 hover:decoration-accent"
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
