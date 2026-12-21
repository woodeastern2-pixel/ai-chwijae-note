import Link from 'next/link';
import { ActionCards } from '@/components/ActionCards';
import { AttributionBar } from '@/components/AttributionBar';
import { CategoryTabs } from '@/components/CategoryTabs';
import { CitationDomains } from '@/components/CitationDomains';
import { CitationTypes } from '@/components/CitationTypes';
import { Disclaimer } from '@/components/Disclaimer';
import { ErrorPanel, type ErrorPanelInfo } from '@/components/ErrorPanel';
import { FreshnessNote } from '@/components/FreshnessNote';
import { PrintButton } from '@/components/PrintButton';
import { QuestionAnswers } from '@/components/QuestionAnswers';
import { QuestionCards } from '@/components/QuestionCards';
import { RankingsTable } from '@/components/RankingsTable';
import { SectionHeading } from '@/components/SectionHeading';
import { SourceList } from '@/components/SourceList';
import { SurfaceBars } from '@/components/SurfaceBars';
import { SurfaceMatrix } from '@/components/SurfaceMatrix';
import { SurfacePaths } from '@/components/SurfacePaths';
import { TrendStrip } from '@/components/TrendStrip';
import { TypeBadge } from '@/components/TypeBadge';
import { TypeCompare } from '@/components/TypeCompare';
import { DEMO_MANIFEST } from '@/lib/demo';
import { isGenRankError } from '@/lib/genrank/client';
import { buildNote, type NoteReport } from '@/lib/report/buildNote';
import { dotDate, formatNumber, formatScore, josa, pct, weekLabel } from '@/lib/report/format';
import { typeTotals } from '@/lib/report/rules';

export const dynamic = 'force-dynamic';

interface NotePageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function StatCard({ label, value, sub, highlight = false }: { label: string; value: string; sub?: string; highlight?: boolean }) {
  return (
    <div className={`rounded-lg border-2 px-3 py-2.5 ${highlight ? 'border-ink bg-ink text-paper' : 'border-ink/25 bg-white'}`}>
      <p className={`text-[11px] font-semibold tracking-wide ${highlight ? 'text-paper/70' : 'text-ink-soft'}`}>{label}</p>
      <p className="tnum mt-0.5 text-2xl font-bold leading-none">{value}</p>
      {sub ? <p className={`mt-1 text-[11px] ${highlight ? 'text-paper/70' : 'text-ink-soft'}`}>{sub}</p> : null}
    </div>
  );
}

export default async function NotePage({ params, searchParams }: NotePageProps) {
  const { id } = await params;
  const sp = await searchParams;
  const categoryParam = firstValue(sp.category);
  const demo = firstValue(sp.demo) === '1';

  let report: NoteReport | null = null;
  let errorInfo: ErrorPanelInfo | null = null;
  try {
    report = await buildNote(id, { category: categoryParam, preferSeed: demo });
  } catch (error) {
    if (isGenRankError(error)) {
      errorInfo = {
        code: error.code,
        message: error.message,
        retryAfterSeconds: error.retryAfterSeconds,
        retryAt: error.retryAt,
      };
    } else {
      errorInfo = { code: 'UNKNOWN', message: error instanceof Error ? error.message : undefined };
    }
  }

  if (!report) {
    const retry = categoryParam ? `/note/${encodeURIComponent(id)}?category=${encodeURIComponent(categoryParam)}${demo ? '&demo=1' : ''}` : `/note/${encodeURIComponent(id)}${demo ? '?demo=1' : ''}`;
    return (
      <div className="px-4 py-12 sm:px-6">
        <ErrorPanel info={errorInfo ?? { code: 'UNKNOWN' }} retryHref={retry} />
      </div>
    );
  }

  const { entity, category, categories, weekStart, methodologyVersion, freshness, warnings } = report;
  const label = weekLabel(weekStart);
  const zeroState = !report.hasCategoryMentions;
  const calledCount = report.ourCells.filter((c) => c.mentions > 0).length;
  const surfaceCount = report.surfaces.length;
  const ourTypeTotals = typeTotals(report.ourSources);
  const ourDomains = new Set(report.ourSources.map((s) => s.domain));
  const sharedDomains = report.rivalSources.filter((s) => ourDomains.has(s.domain)).slice(0, 6);
  const rivalOnlyDomains = report.rivalSources.filter((s) => !ourDomains.has(s.domain)).slice(0, 6);
  const sortedOurTypes = Object.entries(ourTypeTotals).sort((a, b) => b[1] - a[1]);

  const header = (
    <header className="border-b-2 border-ink pb-6">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <Link href="/" className="no-print inline-flex items-center gap-1 rounded px-2 py-1 font-semibold text-ink-soft hover:bg-paper-deep hover:text-ink">
          ← 다른 브랜드 찾기
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          {demo ? <span className="rounded-full border border-sky-300 bg-sky-50 px-2.5 py-1 font-semibold text-sky-900">데모 · 저장된 {label} 스냅샷</span> : null}
          <Link href={`/industry/${category?.key ?? DEMO_MANIFEST.industries[0].key}${demo ? '?demo=1' : ''}`} className="no-print rounded px-2 py-1 font-semibold text-ink-soft underline underline-offset-4 hover:text-ink">
            업종 취재지도
          </Link>
          <PrintButton />
        </div>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-[1fr_auto] md:items-start">
        <div>
          <p className="text-xs font-bold tracking-[0.18em] text-ink-soft">AI 취재노트 · {label} · {category ? `${category.name} 편` : '업종 미분류'}</p>
          <h1 className="mt-1.5 font-serif text-[32px] font-black leading-[1.12] tracking-tight sm:text-5xl">{entity.name}</h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-soft">
            {entity.type ? <span className="mr-2 rounded border border-ink/25 bg-white px-1.5 py-0.5 text-[11px]">{entity.type}</span> : null}
            {entity.description ?? ''}
          </p>
          {entity.aliases.length > 1 ? (
            <p className="mt-1 text-[11px] text-ink-soft">다른 이름: {entity.aliases.slice(1, 5).join(' · ')}</p>
          ) : null}
          <div className="mt-3">
            <CategoryTabs entityId={entity.id} categories={categories} currentKey={category?.key ?? null} demo={demo} />
          </div>
          {report.categoryMissing ? (
            <p className="mt-2 text-xs text-amber-800">
              요청한 업종({report.categoryRequested})은 이 브랜드의 순위 업종이 아니어서 {category?.name} 노트를 보여 드립니다.
            </p>
          ) : null}
        </div>
        <div className="flex w-fit rotate-[-2deg] flex-col items-center justify-center rounded-md border-[3px] border-stamp px-4 py-2 text-stamp md:mt-2 md:justify-self-end">
          <span className="font-serif text-2xl font-black leading-none tracking-tight">{label}</span>
          <span className="tnum mt-1 text-[11px] font-semibold tracking-widest">{dotDate(weekStart)} 에디션</span>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <StatCard
          label={category ? `${category.name} 업종 순위` : '업종 순위'}
          value={report.ourRank !== null ? `${report.ourRank}위` : '—'}
          sub={report.totalBrands ? `전체 ${formatNumber(report.totalBrands)}곳 중` : '지수에 오른 업종 없음'}
          highlight={!zeroState && report.ourRank !== null}
        />
        <StatCard label="GenRank 점수" value={report.ourScore !== null ? formatScore(report.ourScore) : '—'} sub="같은 업종·같은 주에서만 비교" />
        <StatCard
          label="최근 4주 언급"
          value={`${formatNumber(report.scoreSummary.mentions_4w)}/${formatNumber(report.scoreSummary.trials_4w)}`}
          sub={`언급률 ${pct(report.scoreSummary.mentions_4w, report.scoreSummary.trials_4w)}% · 질문 ${report.scoreSummary.questions}개`}
        />
        <StatCard
          label="불러준 AI 서비스"
          value={report.ourCells.length > 0 ? `${calledCount}/${surfaceCount}곳` : '—'}
          sub={report.ourCells.length > 0 ? '최근 4주 AI별 언급 기준' : '언급표를 불러오지 못함'}
        />
      </div>

      <div className="mt-4 space-y-2">
        <AttributionBar weekStart={weekStart} methodologyVersion={methodologyVersion} next={report.methodology?.next ?? null} genrankHref={report.genrankLinks.entity} />
        <div className="flex flex-wrap items-center gap-2">
          <FreshnessNote freshness={freshness} />
          {report.trend.length > 0 ? <TrendStrip trend={report.trend} /> : null}
        </div>
        {warnings.length > 0 ? (
          <p className="rounded border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-xs leading-relaxed text-amber-900">
            일부 데이터를 불러오지 못했습니다 — {warnings.join(' ')}
          </p>
        ) : null}
      </div>
    </header>
  );

  if (!category) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-10">
        {header}
        <section className="mt-8">
          <SectionHeading
            index="0"
            eyebrow="업종 미분류"
            title={`아직 ${entity.name}에 순위가 매겨진 업종이 없습니다`}
            lead="GenRank.com은 최근 4주 동안 AI 답변에 이름이 나온 브랜드를 업종별로 순위에 올립니다. 이 이름은 지수에 있지만 아직 업종 순위에는 오르지 않았습니다."
          />
          <div className="mt-4 rounded-lg border-2 border-ink bg-white p-4">
            <p className="text-sm leading-relaxed text-ink-soft">
              대신 업종별 취재지도에서 같은 업종 1위와 AI가 실제로 인용한 출처·페이지·질문을 먼저 확인해 보세요. 이번 주에 무엇을 준비해야 하는지 감을 잡을 수 있습니다.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {DEMO_MANIFEST.industries.map((industry) => (
                <Link
                  key={industry.key}
                  href={`/industry/${industry.key}${demo ? '?demo=1' : ''}`}
                  className="inline-flex items-center gap-2 rounded-md border-2 border-ink bg-paper px-3 py-1.5 text-sm font-semibold hover:bg-paper-deep"
                >
                  {industry.name} <span className="text-[11px] font-normal text-ink-soft">{industry.blurb}</span>
                </Link>
              ))}
            </div>
          </div>
        </section>
        <Disclaimer className="mt-6" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-10">
      {header}

      {zeroState ? (
        <>
          <section className="mt-8">
            <div className="rounded-lg border-2 border-ink bg-white p-5 shadow-[5px_5px_0_0_var(--color-ink)] sm:p-6">
              <p className="text-xs font-bold tracking-widest text-stamp">아직 AI 답변에 이름이 없습니다</p>
              <h2 className="mt-2 font-serif text-2xl font-bold leading-snug sm:text-3xl">
                {report.entityHasAnyMentions
                  ? `‘${category.name}’ 업종 AI 답변에서는 ${josa(entity.name, '이/가')} 아직 불리지 않았습니다`
                  : `아직 AI 답변에 ${josa(entity.name, '이/가')} 나오지 않았습니다`}
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-soft">
                GenRank.com은 최근 4주 동안 AI 답변에 이름이 나온 브랜드만 순위에 올립니다. 소상공인 대부분이 아직 이 상태입니다. 그래서 여기서는 막연한 조언 대신,{' '}
                <strong className="text-ink">
                  같은 업종 {report.rival ? `1위 ${josa(report.rival.name, '와/과')} ` : ''}AI가 실제로 인용한 출처·페이지·질문
                </strong>
                을 먼저 보여 드립니다. 이번 주에 고칠 페이지 세 장도 여기서 출발합니다.
              </p>
              <p className="tnum mt-2 text-xs text-ink-soft">
                ※ 최근 4주 언급 {formatNumber(report.scoreSummary.mentions_4w)}/{formatNumber(report.scoreSummary.trials_4w)}회 · 등장 질문 {report.scoreSummary.questions}개 · {label} 에디션 기준
              </p>
            </div>
          </section>

          <section className="mt-8 space-y-4">
            <SectionHeading
              index="⑥"
              eyebrow="이번 주 고칠 페이지 3장"
              title="이 업종에서 먼저 시작할 페이지 3장"
              lead="관찰은 이 업종의 실제 인용 데이터에서, 추천 행동은 그 관찰에서 출발한 가설입니다."
            />
            <ActionCards actions={report.actions} />
            <Disclaimer />
          </section>

          <section className="mt-12 space-y-4">
            <SectionHeading
              index="1위"
              eyebrow="같은 업종 순위"
              title={`${category.name} 이번 주 순위 Top ${report.rankings.length || 10}`}
              lead="우리가 아직 없어도 지금 AI가 부르는 브랜드는 이렇습니다. 브랜드 이름을 누르면 그 브랜드의 노트가 열립니다."
            />
            <RankingsTable rankings={report.rankings} ourId={entity.id} demo={demo} />
          </section>
        </>
      ) : null}

      {!zeroState ? (
        <section className="mt-10 space-y-4">
          <SectionHeading
            index="①"
            eyebrow="AI별 언급"
            title={
              calledCount > 0
                ? `${surfaceCount}곳 중 ${calledCount}곳의 AI가 ${josa(entity.name, '을/를')} 불렀습니다`
                : `${josa(entity.name, '을/를')} 부른 AI는 아직 없습니다`
            }
            lead={`최근 4주${report.windowFrom ? ` (${dotDate(report.windowFrom)} ~ ${dotDate(report.windowTo)})` : ''} 동안 ${category.name} 업종 질문에 대해 6개 AI 서비스가 이름을 부른 횟수입니다. 막대 끝 숫자가 언급/질문 횟수입니다.`}
          />
          <SurfaceBars
            surfaces={report.surfaces}
            ourCells={report.ourCells}
            rivalCells={report.rivalCells}
            rivalTag={report.rival ? (report.rival.rank === 1 ? '1위' : `${report.rival.rank}위`) : null}
            rivalName={report.rival?.name}
          />
          {report.matrixRows ? (
            <div className="space-y-2">
              <h3 className="font-serif text-lg font-bold">업종 AI별 언급 매트릭스</h3>
              <p className="text-xs text-ink-soft">
                {category.name} 상위 10곳(우리 행 고정)이 각 AI 서비스 답변에서 불린 횟수입니다. 칸이 진할수록 그 AI가 자주 불렀습니다. 출처: GenRank.com · {label}
              </p>
              <SurfaceMatrix surfaces={report.surfaces} rows={report.matrixRows} ourId={entity.id} rivalId={report.rival?.id} />
            </div>
          ) : null}
        </section>
      ) : null}

      {!zeroState ? (
        <section className="mt-12 space-y-4">
          <SectionHeading
            index="②"
            eyebrow="근거 지도"
            title={`${josa(entity.name, '을/를')} 언급한 답변이 인용한 출처`}
            lead="최근 4주 동안 우리를 부른 AI 답변이 실제로 근거로 삼은 도메인입니다. 유형(포털·리뷰·중개·공공·언론…) 분류는 GenRank.com 기준입니다."
          />
          {sortedOurTypes.length > 0 ? (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-xs font-semibold text-ink-soft">우리 답변의 출처 유형 분포</span>
              {sortedOurTypes.map(([type, count]) => (
                <span key={type} className="inline-flex items-center gap-1.5 rounded-full border border-ink/20 bg-white px-2.5 py-1 text-xs">
                  <TypeBadge type={type} /> <strong className="tnum">{count}</strong>
                </span>
              ))}
            </div>
          ) : null}
          <SourceList sources={report.ourSources} limit={10} emptyText="우리를 언급한 답변에서 인용된 출처가 아직 없습니다." />
          <p className="text-[11px] leading-relaxed text-ink-soft">
            근거: GenRank.com <code className="rounded bg-paper-deep px-1">/entities/{'{id}'}/graph</code> · 최근 4주{report.windowFrom ? ` (${dotDate(report.windowFrom)} ~ ${dotDate(report.windowTo)})` : ''} · 브랜드별 인용은 도메인 단위로만 제공됩니다.
          </p>
          {report.coMentions.length > 0 ? (
            <div>
              <h3 className="font-serif text-lg font-bold">같이 불린 브랜드</h3>
              <p className="mb-2 text-xs text-ink-soft">같은 답변에서 함께 이름이 나온 브랜드입니다. (내 노트를 여는 브랜드 후보이기도 합니다)</p>
              <ul className="flex flex-wrap gap-2">
                {report.coMentions.map((mention) => (
                  <li key={mention.id}>
                    <Link
                      href={`/note/${mention.id}${demo ? '?demo=1' : ''}`}
                      className="inline-flex items-center gap-2 rounded-full border border-ink/30 bg-white px-3 py-1.5 text-sm hover:border-ink hover:bg-paper-deep"
                    >
                      <span className="font-medium">{mention.name}</span>
                      <span className="tnum text-[11px] text-ink-soft">
                        {mention.answers}개 답변 · AI {mention.surfaces}곳
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </section>
      ) : null}

      {!zeroState && report.rival ? (
        <section className="mt-12 space-y-4">
          <SectionHeading
            index="③"
            eyebrow="1위와의 격차"
            title={
              report.ourRank === 1
                ? `우리가 1위입니다 — 2위 ${josa(report.rival.name, '와/과')} 비교`
                : `1위 ${josa(report.rival.name, '와/과')} 우리의 출처 차이`
            }
            lead={
              report.ourRank === 1
                ? `같은 주, 같은 업종 안에서만 비교할 수 있는 점수입니다. 차이 ${Math.abs(report.rival.gap)}점 — 1위 우리 ${formatScore(report.ourScore)}점 vs 2위 ${report.rival.name} ${formatScore(report.rival.score)}점.`
                : `같은 주, 같은 업종 안에서만 비교할 수 있는 점수입니다. 차이 ${Math.abs(report.rival.gap)}점 — 1위 ${report.rival.name} ${formatScore(report.rival.score)}점 vs 우리 ${formatScore(report.ourScore)}점.`
            }
          />
          <TypeCompare
            ourSources={report.ourSources}
            rivalSources={report.rivalSources}
            ourName={entity.name}
            rivalName={report.rival.name}
            rivalTag={report.rival.rank === 1 ? '1위' : `${report.rival.rank}위`}
          />
          {report.rivalSources.length > 0 ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-lg border border-ink/25 bg-white p-3">
                <h3 className="text-sm font-bold">
                  {report.rival.rank}위 {report.rival.name}만 인용받은 곳 <span className="font-normal text-ink-soft">(우리에겐 없음)</span>
                </h3>
                <ul className="mt-2 flex flex-wrap gap-1.5">
                  {rivalOnlyDomains.length > 0 ? (
                    rivalOnlyDomains.map((s) => (
                      <li key={s.domain} className="inline-flex items-center gap-1.5 rounded border border-ink/20 bg-paper px-2 py-1 text-xs">
                        <span className="font-medium">{s.domain}</span>
                        <span className="tnum text-ink-soft">{s.answers}회</span>
                        <TypeBadge type={s.type} />
                      </li>
                    ))
                  ) : (
                    <li className="text-xs text-ink-soft">1위만 인용받은 도메인이 없습니다.</li>
                  )}
                </ul>
              </div>
              <div className="rounded-lg border border-ink/25 bg-white p-3">
                <h3 className="text-sm font-bold">둘 다 인용받는 공통 출처</h3>
                <ul className="mt-2 flex flex-wrap gap-1.5">
                  {sharedDomains.length > 0 ? (
                    sharedDomains.map((s) => (
                      <li key={s.domain} className="inline-flex items-center gap-1.5 rounded border border-teal-300 bg-teal-50 px-2 py-1 text-xs">
                        <span className="font-medium">{s.domain}</span>
                        <span className="tnum text-ink-soft">1위 {s.answers}회</span>
                      </li>
                    ))
                  ) : (
                    <li className="text-xs text-ink-soft">겹치는 인용 도메인이 없습니다.</li>
                  )}
                </ul>
              </div>
            </div>
          ) : (
            <p className="rounded border border-dashed border-ink/30 bg-white/60 px-3 py-3 text-sm text-ink-soft">
              비교 브랜드의 인용 출처를 불러오지 못해 출처 유형 비교만 보여 드립니다.
            </p>
          )}
        </section>
      ) : null}

      <section className="mt-12 space-y-4">
        <SectionHeading
          index="④"
          eyebrow="인용된 페이지 · AI별 취재 경로"
          title="이 업종에서 실제로 인용된 페이지, 그리고 AI마다 다른 취재 경로"
          lead={`${category.name} 답변이 이번 주 가장 많이 참고한 사이트와 페이지입니다. 아래로 내려가면 AI 서비스마다 주로 읽는 출처 유형과 도메인이 어떻게 다른지 보입니다.`}
        />
        {report.citations ? (
          <>
            <CitationTypes types={report.citations.types} answers={report.citations.answers} />
            <div className="space-y-2">
              <h3 className="font-serif text-lg font-bold">이번 주 많이 인용된 사이트와 페이지</h3>
              <CitationDomains domains={report.citations.domains} limit={8} />
            </div>
            <div className="space-y-2">
              <h3 className="font-serif text-lg font-bold">AI 서비스별 취재 경로</h3>
              <p className="text-xs text-ink-soft">서피스별 이번 주 답변 수와 출처 인용 수, 그리고 그 서피스가 많이 인용한 출처 유형·도메인입니다.</p>
              <SurfacePaths surfaces={report.surfaces} citations={report.citations} />
            </div>
            <p className="text-[11px] leading-relaxed text-ink-soft">
              근거: GenRank.com <code className="rounded bg-paper-deep px-1">/categories/{category.key}/citations</code> · {label} ({dotDate(report.citations.week_start ?? weekStart)}). 페이지 URL·제목은 업종 단위 인용이며, 브랜드별 URL은 GenRank API가 제공하지 않아 ②에서는 도메인 단위로 보여 드립니다.
            </p>
          </>
        ) : (
          <p className="rounded border border-dashed border-ink/30 bg-white/60 px-3 py-4 text-sm text-ink-soft">
            이번 주 {category.name} 업종의 인용 출처 데이터를 불러오지 못했습니다. 잠시 뒤 다시 열어 주세요.
          </p>
        )}
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeading
          index="⑤"
          eyebrow="질문 미리보기"
          title={zeroState ? 'AI가 이 업종에서 자주 받는 질문과 실제 답변' : '지금 우리가 불리고 있는 질문 미리보기'}
          lead={
            zeroState
              ? '아직 우리가 불리지 않아도, 이 업종에서 AI가 어떤 질문을 받고 어떤 브랜드를 부르는지 먼저 알아 두면 준비할 페이지가 보입니다.'
              : '이 업종에서 측정 중인 질문입니다. 우리가 불린 질문을 앞에 두었고, 각 질문 아래에는 이번 주 AI 6곳의 실제 답변과 인용 링크가 이어집니다.'
          }
        />
        <QuestionCards questions={report.questions} surfaces={report.surfaces} limit={6} hasMentions={!zeroState} />

        {report.questionResults.length > 0 ? (
          <div className="space-y-5">
            {report.questionResults.map((result) => (
              <div key={result.slug} className="space-y-2.5">
                <h3 className="border-l-4 border-ink pl-3 font-serif text-xl font-bold leading-snug">
                  “{result.text}”
                  <span className="mt-1 block text-[11px] font-normal text-ink-soft">
                    {label} · Methodology {result.methodologyVersion} · 실제 답변 6곳
                  </span>
                </h3>
                <QuestionAnswers result={result} entityName={zeroState ? '' : entity.name} highlightEntity={!zeroState} />
              </div>
            ))}
          </div>
        ) : null}
      </section>

      {!zeroState ? (
        <section className="mt-12 space-y-4">
          <SectionHeading
            index="⑥"
            eyebrow="이번 주 고칠 페이지 3장"
            title="이번 주에 고칠 페이지 3장"
            lead="위의 관찰(Observed)에서 출발한 추천 행동입니다. 인과관계를 보장하지 않으며, 카드마다 근거가 된 GenRank.com 데이터 경로를 적어 두었습니다."
          />
          <ActionCards actions={report.actions} />
          <Disclaimer />
        </section>
      ) : null}

      <section className="mt-10 rounded-lg border-2 border-dashed border-ink/40 bg-white/70 p-4 text-xs leading-relaxed text-ink-soft">
        <p>
          <strong className="text-ink">데이터 안내</strong> · 이 노트의 모든 숫자는 {label} ({dotDate(weekStart)}) 에디션의 GenRank.com API v2 응답입니다. 측정 창: 최근 4주
          {report.windowFrom ? ` (${dotDate(report.windowFrom)} ~ ${dotDate(report.windowTo)})` : ''} · Methodology {methodologyVersion}. 순위 점수는 같은 업종·같은 주 안에서만 비교할 수
          있습니다.
        </p>
        <p className="mt-1.5">API는 응답을 서버에 주차별로 캐시해 호출 한도(분당 30·하루 1,000·한 달 10,000건) 안에서 씁니다. 새 에디션은 매주 일요일 00:00(KST)에 반영됩니다.</p>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
          <a href={report.genrankLinks.entity} target="_blank" rel="noopener noreferrer" className="font-semibold text-ink underline underline-offset-2">
            GenRank.com에서 {entity.name} 보기 ↗
          </a>
          {report.genrankLinks.category ? (
            <a href={report.genrankLinks.category} target="_blank" rel="noopener noreferrer" className="font-semibold text-ink underline underline-offset-2">
              GenRank.com에서 {category.name} 순위 보기 ↗
            </a>
          ) : null}
          <Link href={`/industry/${category.key}${demo ? '?demo=1' : ''}`} className="font-semibold text-ink underline underline-offset-2">
            이 업종 취재지도 전체 보기 →
          </Link>
        </div>
        <p className="mt-2 text-[11px]">
          업종 데이터 각주: {category.name}{josa(category.name, '은/는').slice(category.name.length)} GenRank.com이 분류한 업종 이름입니다. 이 노트는 GenRank.com 공식 서비스가 아니며, GenRank.com은 어떤 브랜드도 보증하지 않습니다.
        </p>
      </section>
    </div>
  );
}
