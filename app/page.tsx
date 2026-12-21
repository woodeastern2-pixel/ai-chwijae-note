import Link from 'next/link';
import { SearchBox } from '@/components/SearchBox';
import { DemoChips } from '@/components/DemoChips';
import { getEditionInfo, type EditionInfo } from '@/lib/report/edition';
import { DEMO_MANIFEST } from '@/lib/demo';
import { dotDate, formatKst, weekLabel } from '@/lib/report/format';

export const dynamic = 'force-dynamic';

const SECTIONS: { index: string; title: string; body: string }[] = [
  {
    index: '①',
    title: 'AI 6곳이 우리를 부른 횟수',
    body: 'ChatGPT · 네이버 AI 브리핑 · Claude · Gemini · 구글 AI 개요 · 네이버 AI탭. 4주 동안 각 AI가 우리를 몇 번, 몇 번째로 불렀는지 가중치와 함께 봅니다.',
  },
  {
    index: '②',
    title: '근거 지도 — 인용한 출처',
    body: '우리를 언급한 답변이 실제로 인용한 도메인과 출처 유형(포털·리뷰·중개·공공·언론·커뮤니티…), 함께 불린 브랜드를 해부합니다.',
  },
  {
    index: '③',
    title: '1위와의 격차',
    body: '업종 1위 브랜드가 인용받은 출처 유형·도메인과 나란히 비교해, "1위에게 있고 우리에겐 없는 출처 유형"을 찾아냅니다.',
  },
  {
    index: '④',
    title: '실제로 인용된 페이지 · AI별 취재 경로',
    body: '이 업종에서 가장 많이 인용된 사이트의 페이지 URL·제목과, AI 서비스마다 주로 읽는 출처가 어떻게 다른지 보여 줍니다.',
  },
  {
    index: '⑤',
    title: '질문 속 실제 답변',
    body: '우리를 부르는 질문에서 6곳이 실제로 어떤 순서로 이름을 부르고 어디를 인용했는지 답변 원문과 함께 확인합니다.',
  },
  {
    index: '⑥',
    title: '이번 주 고칠 페이지 3장',
    body: '관찰(Observed)과 추천 행동(This week)을 분리한 액션 카드 3장으로, 이번 주에 손볼 페이지를 구체적으로 알려 드립니다.',
  },
];

const READING_NOTES: { title: string; body: string }[] = [
  {
    title: '관찰과 추천을 나눠 읽으세요',
    body: '카드의 "관찰"은 GenRank.com API 응답에 있는 사실이고, "추천 행동"은 그 사실에서 출발한 가설입니다. 인용과 추천 사이의 인과관계를 보장하지 않습니다.',
  },
  {
    title: 'AI 추천은 품질 순위가 아닙니다',
    body: 'AI 6곳이 같은 질문에 답한 내용을 정리한 GenRank.com의 지수이며, 위에 표시된 측정 주(예: 2026-52주)와 방법론 버전(Methodology 7.2)의 결과입니다.',
  },
  {
    title: '매주 일요일 새 에디션',
    body: 'GenRank.com의 한국어 지수는 매주 일요일 00:00(KST)에 새로 측정됩니다. 이 노트는 새 에디션이 나오면 같은 주소에서 최신 숫자로 다시 열립니다.',
  },
];

export default async function HomePage() {
  let edition: EditionInfo | null = null;
  try {
    edition = await getEditionInfo();
  } catch {
    edition = null;
  }
  const weekStart = edition?.weekStart ?? DEMO_MANIFEST.weekStart;
  const methodologyVersion = edition?.methodologyVersion ?? DEMO_MANIFEST.methodologyVersion;
  const latestRun = edition?.latestRun ?? null;

  return (
    <>
      <section className="paper-dots border-b-2 border-ink">
        <div className="mx-auto max-w-5xl px-4 pb-10 pt-8 sm:px-6 sm:pb-14 sm:pt-12">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded-full border border-ink bg-white px-3 py-1 font-semibold">GenRank.com 공개 API 기반 · 소상공인 주간 리포트</span>
            <span className="rounded-full border border-ink/30 bg-paper px-3 py-1">
              {weekLabel(weekStart)} ({dotDate(weekStart)} 에디션) · Methodology {methodologyVersion}
            </span>
            {edition?.next ? (
              <span className="rounded-full border border-ink/30 bg-paper px-3 py-1 text-ink-soft">
                다음 에디션 {dotDate(edition.next.effective_from)} · v{edition.next.version}
              </span>
            ) : null}
          </div>

          <h1 className="mt-5 font-serif text-[34px] font-black leading-[1.16] tracking-tight sm:text-6xl">
            AI가 우리 가게를 부를 때,
            <br />
            <span className="hl">어떤 페이지를 읽었을까?</span>
          </h1>
          <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-ink-soft sm:text-lg">
            가게·브랜드 이름을 넣으면 <strong className="text-ink">AI 6곳이 우리를 언급한 답변에서 실제로 인용한 사이트·페이지·유형</strong>을 해부해,
            업종 1위와 비교하고 <strong className="text-ink">이번 주에 고칠 페이지 3장</strong>을 만들어 드립니다.
          </p>

          <div className="mt-6 max-w-2xl">
            <SearchBox />
          </div>

          <div className="mt-7 rounded-lg border-2 border-dashed border-ink/45 bg-white/75 p-4">
            <p className="mb-3 text-xs font-bold tracking-widest text-ink-soft">
              심사위원·처음 오신 분께 — 검색어나 API 키 고민 없이 한 번 눌러 보세요
            </p>
            <DemoChips />
            <p className="mt-3 text-[11px] leading-relaxed text-ink-soft">
              데모 버튼은 {weekLabel(DEMO_MANIFEST.weekStart)} 에디션 공개 응답을 저장해 둔 스냅샷으로 열립니다(API 호출 없음). 검색창에서 다른 브랜드를 찾으면
              GenRank.com API v2를 서버에서 실시간으로 읽습니다.
            </p>
          </div>

          {latestRun ? (
            <p className="mt-4 text-xs text-ink-soft">
              이번 주 전국 에디션 상태:{' '}
              <strong className="text-ink">
                {latestRun.status === 'completed' ? '측정 완료' : latestRun.status === 'running' ? '측정 중' : '측정 실패'}
              </strong>{' '}
              · 질문 {latestRun.questions_total.toLocaleString('ko-KR')}개 × 6개 AI ·{' '}
              {latestRun.completed_at ? `완료 ${formatKst(Date.parse(latestRun.completed_at))} KST` : `시작 ${formatKst(Date.parse(latestRun.started_at))} KST`}
            </p>
          ) : null}
        </div>
      </section>

      <section id="how" className="scroll-mt-20 border-b-2 border-ink">
        <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
          <p className="text-xs font-bold tracking-widest text-ink-soft">이런 분이 여는 노트</p>
          <blockquote className="mt-3 max-w-3xl border-l-4 border-ink pl-4 font-serif text-xl font-bold leading-relaxed sm:text-2xl">
            “강서구에서 치과를 운영하는 원장님이 ‘AI 보고 왔어요’라는 환자를 처음 겪고, Gemini에게 우리 동네 치과를 물어봤다가 1위 병원만 나와서 좌절한 날
            여는 도구다.”
          </blockquote>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-soft">
            이름을 넣으면 1분 안에, AI가 우리 병원을 말할 때 실제로 어떤 페이지를 근거로 대는지(그리고 1위 병원은 어디서 인용되는지)와 이번 주에 고칠 페이지
            세 가지를 알려 줍니다. 아직 AI 답변에 이름이 없어도 괜찮습니다 — 같은 동네·업종의 1위와 그들이 인용한 출처 유형에서 시작할 수 있게 안내합니다.
          </p>

          <div className="mt-10">
            <h2 className="font-serif text-2xl font-bold sm:text-3xl">한 장의 노트에 담기는 것</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {SECTIONS.map((section) => (
                <div key={section.index} className="rounded-lg border-2 border-ink bg-white p-4">
                  <span className="grid h-8 w-8 place-items-center rounded-full bg-ink font-serif text-lg font-bold text-paper">{section.index}</span>
                  <h3 className="mt-2 font-serif text-lg font-bold leading-snug">{section.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{section.body}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section id="industries" className="scroll-mt-20 border-b-2 border-ink">
        <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="text-xs font-bold tracking-widest text-ink-soft">업종별 취재지도</p>
              <h2 className="mt-1 font-serif text-2xl font-bold sm:text-3xl">브랜드 이름이 기억나지 않아도, 업종으로 먼저 볼 수 있습니다</h2>
            </div>
            <p className="max-w-md text-sm leading-relaxed text-ink-soft">
              업종을 고르면 이번 주 순위 Top 10, AI별 언급 매트릭스, 가장 많이 인용된 사이트·페이지, AI가 자주 받는 질문을 한 장에 보여 줍니다.
            </p>
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {DEMO_MANIFEST.industries.map((industry) => (
              <Link
                key={industry.key}
                href={`/industry/${industry.key}?demo=1`}
                className="group rounded-lg border-2 border-ink bg-white p-4 shadow-[4px_4px_0_0_var(--color-ink)] transition-transform hover:-translate-y-0.5"
              >
                <p className="text-[11px] font-semibold tracking-widest text-ink-soft">업종 취재지도</p>
                <p className="mt-1 font-serif text-xl font-bold">{industry.name}</p>
                <p className="mt-1 text-xs text-ink-soft">{industry.blurb}</p>
                <p className="mt-3 text-sm font-semibold text-ink group-hover:underline group-hover:underline-offset-4">열어 보기 →</p>
              </Link>
            ))}
            <div className="rounded-lg border-2 border-dashed border-ink/40 bg-paper/60 p-4 text-sm leading-relaxed text-ink-soft">
              <p className="font-semibold text-ink">다른 업종은?</p>
              <p className="mt-1">
                검색창에 브랜드 이름을 넣으면 그 브랜드가 속한 업종의 노트가 열립니다. GenRank.com은 전국 561개 업종의 순위를 공개합니다.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section>
        <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
          <h2 className="font-serif text-2xl font-bold sm:text-3xl">노트를 읽는 세 가지 약속</h2>
          <div className="mt-4 grid gap-3 md:grid-cols-3">
            {READING_NOTES.map((note, index) => (
              <div key={note.title} className="rounded-lg border-l-4 border-accent bg-white p-4">
                <p className="text-[11px] font-bold tracking-widest text-accent">약속 0{index + 1}</p>
                <h3 className="mt-1 font-semibold">{note.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{note.body}</p>
              </div>
            ))}
          </div>
          <p className="mt-6 text-xs leading-relaxed text-ink-soft">
            모든 수치에는 측정 주({weekLabel(weekStart)} · {dotDate(weekStart)})와 방법론 버전(Methodology {methodologyVersion})을, 화면에는{' '}
            <a href="https://www.genrank.com" target="_blank" rel="noopener noreferrer" className="font-semibold text-ink underline underline-offset-2">
              출처: GenRank.com
            </a>
            을 표시합니다. GenRank.com API는 서버에서만 호출하며 어떤 응답도 원본과 다른 값으로 바꿔 제시하지 않습니다.
          </p>
        </div>
      </section>
    </>
  );
}
