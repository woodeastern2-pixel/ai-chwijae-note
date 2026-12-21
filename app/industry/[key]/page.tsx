import Link from 'next/link';
import { AttributionBar } from '@/components/AttributionBar';
import { CitationDomains } from '@/components/CitationDomains';
import { CitationTypes } from '@/components/CitationTypes';
import { Disclaimer } from '@/components/Disclaimer';
import { ErrorPanel, type ErrorPanelInfo } from '@/components/ErrorPanel';
import { FreshnessNote } from '@/components/FreshnessNote';
import { IndustryQuestions } from '@/components/IndustryQuestions';
import { PrintButton } from '@/components/PrintButton';
import { QuestionAnswers } from '@/components/QuestionAnswers';
import { RankingsTable } from '@/components/RankingsTable';
import { SectionHeading } from '@/components/SectionHeading';
import { SurfaceMatrix } from '@/components/SurfaceMatrix';
import { SurfacePaths } from '@/components/SurfacePaths';
import { isGenRankError } from '@/lib/genrank/client';
import { buildIndustry, type IndustryReport } from '@/lib/report/buildIndustry';
import { dotDate, formatNumber, weekLabel } from '@/lib/report/format';

export const dynamic = 'force-dynamic';

interface IndustryPageProps {
  params: Promise<{ key: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function IndustryPage({ params, searchParams }: IndustryPageProps) {
  const { key } = await params;
  const sp = await searchParams;
  const demo = firstValue(sp.demo) === '1';

  let report: IndustryReport | null = null;
  let errorInfo: ErrorPanelInfo | null = null;
  try {
    report = await buildIndustry(key, { preferSeed: demo });
  } catch (error) {
    if (isGenRankError(error)) {
      errorInfo = { code: error.code, message: error.message, retryAfterSeconds: error.retryAfterSeconds, retryAt: error.retryAt };
    } else {
      errorInfo = { code: 'UNKNOWN', message: error instanceof Error ? error.message : undefined };
    }
  }

  if (!report) {
    return (
      <div className="px-4 py-12 sm:px-6">
        <ErrorPanel info={errorInfo ?? { code: 'UNKNOWN' }} retryHref={`/industry/${encodeURIComponent(key)}${demo ? '?demo=1' : ''}`} />
      </div>
    );
  }

  const label = weekLabel(report.weekStart);
  const surfaces = (report.matrix?.surfaces ?? []).map((s) => ({ model_id: s.model_id, name: s.name, weight: s.weight }));

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-10">
      <header className="border-b-2 border-ink pb-6">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <Link href="/#industries" className="no-print inline-flex items-center gap-1 rounded px-2 py-1 font-semibold text-ink-soft hover:bg-paper-deep hover:text-ink">
            ← AI 취재노트 홈
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            {demo ? <span className="rounded-full border border-sky-300 bg-sky-50 px-2.5 py-1 font-semibold text-sky-900">데모 · 저장된 {label} 스냅샷</span> : null}
            <PrintButton />
          </div>
        </div>

        <p className="mt-4 text-xs font-bold tracking-[0.18em] text-ink-soft">업종별 취재지도 · {label} · {report.nameEn}</p>
        <h1 className="mt-1.5 font-serif text-[32px] font-black leading-[1.12] tracking-tight sm:text-5xl">{report.name}</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-soft">
          AI 6곳이 이 업종 질문에 답할 때 <strong className="text-ink">누가 불리고, 무엇을 읽고 인용하는지</strong>를 한 장에 모은 지도입니다. 브랜드 이름을 누르면 그
          브랜드의 주간 취재노트가 열립니다.
        </p>

        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <div className="rounded-lg border-2 border-ink bg-ink px-3 py-2.5 text-paper">
            <p className="text-[11px] font-semibold text-paper/70">순위 브랜드</p>
            <p className="tnum mt-0.5 text-2xl font-bold leading-none">{formatNumber(report.totalBrands)}곳</p>
          </div>
          <div className="rounded-lg border-2 border-ink/25 bg-white px-3 py-2.5">
            <p className="text-[11px] font-semibold text-ink-soft">측정 질문(활성)</p>
            <p className="tnum mt-0.5 text-2xl font-bold leading-none">{formatNumber(report.questionCount)}개</p>
          </div>
          <div className="rounded-lg border-2 border-ink/25 bg-white px-3 py-2.5">
            <p className="text-[11px] font-semibold text-ink-soft">지역 질문</p>
            <p className="tnum mt-0.5 text-2xl font-bold leading-none">{formatNumber(report.categoryListItem?.regional_questions ?? 0)}개</p>
          </div>
          <div className="rounded-lg border-2 border-ink/25 bg-white px-3 py-2.5">
            <p className="text-[11px] font-semibold text-ink-soft">측정 주</p>
            <p className="tnum mt-0.5 text-lg font-bold leading-none">{label}</p>
            <p className="tnum mt-1 text-[11px] text-ink-soft">{dotDate(report.weekStart)} 에디션</p>
          </div>
        </div>

        <div className="mt-4 space-y-2">
          <AttributionBar weekStart={report.weekStart} methodologyVersion={report.methodologyVersion} next={report.methodology?.next ?? null} genrankHref={report.genrankLinks.category} />
          <FreshnessNote freshness={report.freshness} />
          {report.warnings.length > 0 ? (
            <p className="rounded border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-xs leading-relaxed text-amber-900">
              일부 데이터를 불러오지 못했습니다 — {report.warnings.join(' ')}
            </p>
          ) : null}
        </div>
      </header>

      <section className="mt-10 space-y-4">
        <SectionHeading
          index="①"
          eyebrow="이번 주 순위"
          title={`${label} ${report.name} 순위 Top ${report.rankings.length}`}
          lead="직전 에디션 대비 순위 변동(▲ 상승·▼ 하락·NEW)을 함께 표시합니다. 점수는 같은 업종·같은 주 안에서만 비교할 수 있습니다."
        />
        <RankingsTable rankings={report.rankings} demo={demo} />
        {report.previousWeek ? <p className="text-[11px] text-ink-soft">직전 에디션: {dotDate(report.previousWeek)} · Methodology {report.methodologyVersion}</p> : null}
      </section>

      {report.matrix ? (
        <section className="mt-12 space-y-4">
          <SectionHeading
            index="②"
            eyebrow="AI별 언급 매트릭스"
            title="같은 질문인데, 부르는 AI마다 다른 브랜드"
            lead="상위 10곳이 각 AI 서비스 답변에서 불린 횟수입니다(최근 4주, 서피스당 20회 질문). 칸이 진할수록 그 AI가 자주 불렀습니다."
          />
          <SurfaceMatrix surfaces={surfaces} rows={report.matrix.rows} linkToNotes />
        </section>
      ) : null}

      <section className="mt-12 space-y-4">
        <SectionHeading
          index="③"
          eyebrow="인용 출처 지도"
          title="AI는 이 업종에서 어디를 읽었나"
          lead={`${report.name} 답변들이 이번 주 가장 많이 인용한 사이트와 페이지, 그리고 출처 유형 분포입니다.`}
        />
        {report.citations ? (
          <>
            <CitationTypes types={report.citations.types} answers={report.citations.answers} />
            <CitationDomains domains={report.citations.domains} limit={10} />
            {surfaces.length > 0 ? (
              <div className="space-y-2">
                <h3 className="font-serif text-lg font-bold">AI 서비스별 취재 경로</h3>
                <SurfacePaths surfaces={surfaces} citations={report.citations} />
              </div>
            ) : null}
            <p className="text-[11px] leading-relaxed text-ink-soft">
              근거: GenRank.com <code className="rounded bg-paper-deep px-1">/categories/{report.key}/citations</code> · {label} ({dotDate(report.citations.week_start ?? report.weekStart)})
            </p>
          </>
        ) : (
          <p className="rounded border border-dashed border-ink/30 bg-white/60 px-3 py-4 text-sm text-ink-soft">이번 주 인용 출처 데이터를 불러오지 못했습니다.</p>
        )}
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeading
          index="④"
          eyebrow="자주 받는 질문"
          title="AI가 이 업종에서 받는 질문"
          lead="GenRank.com 질문 랭킹 점수(검색 수요 + AI 추정) 순으로 정렬했습니다. ‘정식 순위 공개’는 4주 동안 충분한 업체가 언급되고 AI 두 곳 이상이 같은 업체를 언급해 공개 게이트를 통과한 질문입니다."
        />
        <IndustryQuestions questions={report.questions} />
      </section>

      {report.topQuestionResult ? (
        <section className="mt-12 space-y-4">
          <SectionHeading
            index="⑤"
            eyebrow="질문 속 실제 답변"
            title={`대표 질문 “${report.topQuestionResult.text}”의 이번 주 실제 답변`}
            lead="AI 6곳이 실제로 어떤 순서로 브랜드 이름을 부르고 어디를 인용했는지 원문과 함께 봅니다."
          />
          <QuestionAnswers result={report.topQuestionResult} entityName="" highlightEntity={false} />
        </section>
      ) : null}

      <section className="mt-10 space-y-3">
        <Disclaimer />
        <div className="rounded-lg border-2 border-dashed border-ink/40 bg-white/70 p-4 text-xs leading-relaxed text-ink-soft">
          <p>
            <strong className="text-ink">데이터 안내</strong> · 모든 숫자는 {label} ({dotDate(report.weekStart)}) 에디션의 GenRank.com API v2 응답입니다. 측정 창: 최근 4주 · Methodology{' '}
            {report.methodologyVersion}.
          </p>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
            <a href={report.genrankLinks.category} target="_blank" rel="noopener noreferrer" className="font-semibold text-ink underline underline-offset-2">
              GenRank.com에서 {report.name} 순위 보기 ↗
            </a>
            <Link href={`/#industries`} className="font-semibold text-ink underline underline-offset-2">
              다른 업종 지도 보기 →
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
