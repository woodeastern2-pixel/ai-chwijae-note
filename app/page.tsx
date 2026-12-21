import Link from 'next/link';
import { SearchBox } from '@/components/SearchBox';
import { DemoChips } from '@/components/DemoChips';
import { ScoreGauge } from '@/components/charts/ScoreGauge';
import { Sparkline } from '@/components/charts/Sparkline';
import { getEditionInfo, type EditionInfo } from '@/lib/report/edition';
import { DEMO_MANIFEST } from '@/lib/demo';
import { buildNote, type NoteReport } from '@/lib/report/buildNote';
import { shortSurfaceLabel, surfaceHex } from '@/lib/genrank/labels';
import { dotDate, formatKst, formatNumber, formatScore, pct, weekLabel } from '@/lib/report/format';

export const dynamic = 'force-dynamic';

const FEATURES: { icon: string; tag: string; title: string; body: string }[] = [
  {
    icon: '🔬',
    tag: 'Live Audit',
    title: '실시간 URL AI 가독성 진단 — 우리 페이지를 지금 바로 해부',
    body: '서버가 실제 페이지 HTML을 불러와(8초 타임아웃·최대 1MB) 메타·JSON-LD(LocalBusiness·FAQPage)·콘텐츠 구조·전화/주소/영업시간/가격 신호를 실측하고, GenRank.com 미언급 질문별 커버리지(⭕/⚠️/❌)와 맞춤 JSON-LD + FAQ 보강 시의 Before→After 점수 상승을 시뮬레이션합니다. 봇이 막으면 HTML 붙여넣기·내장 샘플로 즉시 체험.',
  },
  {
    icon: '⚔️',
    tag: '1:1 Duel',
    title: '1위·경쟁사와 질문별 1:1 승패 — 역전 후보 Top 3',
    body: '같은 업종 질문마다 최근 4주 언급률을 우리 브랜드와 1위(또는 드롭다운으로 고른 경쟁사)가 나란히 비교합니다. 우리가 이긴 질문·비긴 질문·1위만 불린 질문을 걸러 보고, 가장 먼저 뒤집을 질문 Top 3에 바로 초안 생성·페이지 진단을 붙입니다.',
  },
  {
    icon: '📊',
    tag: 'Data viz',
    title: 'AI 6곳 언급 레이더 · 스코어 게이지 · 4주 추이',
    body: 'ChatGPT · 네이버 AI 브리핑 · Claude · Gemini · 구글 AI 개요 · 네이버 AI탭 6곳의 언급률을 레이더로 겹쳐 보고, 1위와 우리의 출처 유형(공식·블로그·커뮤니티·언론…)을 비교 바 차트로 비교합니다.',
  },
  {
    icon: '✨',
    tag: 'AX',
    title: 'AX 처방 & 초안 생성기 — 누르면 바로 쓸 수 있게',
    body: '처방 카드마다 [✨ AI 맞춤 초안 생성]을 누르면 부족한 출처 유형·1위가 인용된 도메인·미언급 질문을 조합해 네이버 블로그 초안, 공식 FAQ, JSON-LD 스키마, AI 검색 최적화 체크리스트를 즉시 만듭니다.',
  },
  {
    icon: '🤖',
    tag: 'Inspector',
    title: 'AI 답변 인스펙터 — 실제로 어떻게 불렀는지 비교',
    body: '6개 AI 칩을 눌러 질문마다 몇 번째로 우리를 불렀는지, AI가 부른 이름 순서와 근거로 읽은 페이지 URL, 실제 답변 원문을 나란히 확인합니다.',
  },
];

const READING_NOTES: { title: string; body: string }[] = [
  {
    title: '관찰과 추천을 나눠 읽으세요',
    body: '카드의 "관찰"은 GenRank.com API 응답에 있는 사실이고, "추천 행동"과 초안은 그 사실에서 출발한 가설입니다. 인용과 추천 사이의 인과관계를 보장하지 않습니다.',
  },
  {
    title: 'AI 추천은 품질 순위가 아닙니다',
    body: 'AI 6곳이 같은 질문에 답한 내용을 정리한 GenRank.com의 지수이며, 위에 표시된 측정 주와 방법론 버전의 결과입니다.',
  },
  {
    title: '매주 일요일 새 에디션',
    body: 'GenRank.com의 한국어 지수는 매주 일요일 00:00(KST)에 새로 측정됩니다. 이 노트는 새 에디션이 나오면 같은 주소에서 최신 숫자로 다시 열립니다.',
  },
];

function HeroPreview({ report }: { report: NoteReport }) {
  const label = weekLabel(report.weekStart);
  const called = report.ourCells.filter((c) => c.mentions > 0).length;
  const surfaceCount = report.surfaces.length;
  const gap = report.rival && report.ourScore !== null ? report.rival.gap : null;
  const spark = report.trend.map((p) => (p.total > 1 ? (p.total - p.rank) / (p.total - 1) : 0.5));
  const cellBy = new Map(report.ourCells.map((c) => [c.model_id, c]));
  const rivalBy = new Map((report.rivalCells ?? []).map((c) => [c.model_id, c]));
  const rivalTag = report.rival ? (report.rival.rank === 1 ? '1위' : `${report.rival.rank}위`) : '1위';

  return (
    <div className="top-highlight relative overflow-hidden rounded-3xl border border-line bg-surface/75 p-3.5 card-glow backdrop-blur-xl sm:p-4">
      <div className="flex items-center justify-between gap-2 border-b border-line px-1 pb-2.5">
        <div className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-neg/70" />
          <span className="h-2 w-2 rounded-full bg-warn/70" />
          <span className="h-2 w-2 rounded-full bg-pos/70" />
          <span className="ml-2 font-mono text-[11px] text-fg-muted">AI 취재노트 · 미리보기</span>
        </div>
        <Link href={`/note/${report.entity.id}?demo=1`} className="rounded-lg border border-line bg-fill-2 px-2 py-1 text-[11px] font-medium text-fg-soft transition-colors hover:border-accent/50 hover:text-fg">
          열어 보기 →
        </Link>
      </div>

      <div className="mt-3 flex flex-wrap items-end justify-between gap-2 px-1">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-accent">
            {label} · {report.category?.name} 편
          </p>
          <p className="mt-0.5 font-display text-xl font-extrabold leading-tight text-fg">{report.entity.name}</p>
        </div>
        <span className="rounded-full border border-data-line bg-data-soft px-2 py-0.5 text-[11px] font-semibold text-data-text">데모 스냅샷</span>
      </div>

      <div className="mt-2 grid grid-cols-[auto_1fr] items-center gap-3">
        <ScoreGauge
          score={report.ourScore}
          maxScore={report.rival ? Math.max(report.rival.score, report.ourScore ?? 0) : report.ourScore}
          rank={report.ourRank}
          total={report.totalBrands}
          categoryName={report.category?.name ?? ''}
          rivalName={report.rival?.name ?? null}
          gap={gap}
          size={148}
        />
        <div className="min-w-0 space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-xl border border-line bg-fill-1 px-2.5 py-2">
              <p className="font-mono text-[11px] uppercase tracking-wider text-fg-muted">4주 언급률</p>
              <p className="tnum font-display text-lg font-extrabold leading-tight text-fg">
                {pct(report.scoreSummary.mentions_4w, report.scoreSummary.trials_4w)}%
                <span className="ml-1 font-sans text-[11px] font-normal text-fg-muted">
                  {formatNumber(report.scoreSummary.mentions_4w)}/{formatNumber(report.scoreSummary.trials_4w)}
                </span>
              </p>
            </div>
            <div className="rounded-xl border border-line bg-fill-1 px-2.5 py-2">
              <p className="font-mono text-[11px] uppercase tracking-wider text-fg-muted">불러준 AI</p>
              <p className="tnum font-display text-lg font-extrabold leading-tight text-fg">
                {called}/{surfaceCount}
                <span className="ml-1 font-sans text-[11px] font-normal text-fg-muted">곳</span>
              </p>
            </div>
          </div>
          <div className="rounded-xl border border-line bg-fill-1 px-2.5 py-1.5">
            <div className="flex items-center justify-between">
              <p className="font-mono text-[11px] uppercase tracking-wider text-fg-muted">4주 순위 추이</p>
              <span className="tnum text-[11px] text-fg-soft">{report.ourRank ?? '—'}위</span>
            </div>
            {spark.length > 1 ? <Sparkline values={spark} width={150} height={22} stroke="var(--chart-cyan)" /> : null}
          </div>
        </div>
      </div>

      <ul className="mt-3 space-y-1.5 rounded-2xl border border-line bg-fill-1 p-3">
        {report.surfaces.map((s) => {
          const cell = cellBy.get(s.model_id);
          const rivalCell = rivalBy.get(s.model_id);
          const rate = cell && cell.trials > 0 ? (cell.mentions / cell.trials) * 100 : 0;
          const rivalMentions = rivalCell?.mentions ?? 0;
          return (
            <li key={s.model_id} className="flex items-center gap-2">
              <span className="flex w-[7.4rem] shrink-0 items-center gap-1.5 truncate text-[11px] text-fg-soft">
                <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: surfaceHex(s.model_id) }} />
                <span className="truncate">{shortSurfaceLabel(s.model_id, s.name)}</span>
              </span>
              <div className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-fill-2">
                <div className="h-full rounded-full bg-data" style={{ width: `${cell && cell.mentions > 0 ? Math.max(rate, 4) : 0}%` }} />
              </div>
              <span className="tnum w-[4.6rem] shrink-0 text-right text-[11px] text-fg">
                {cell?.mentions ?? 0}
                <span className="text-fg-muted">/{cell?.trials ?? 0}</span>
                {rivalCell ? <span className="ml-1 text-fg-muted">vs {rivalMentions}</span> : null}
              </span>
            </li>
          );
        })}
      </ul>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 px-1 font-mono text-[11px] text-fg-muted">
        <span>
          출처: GenRank.com · {label} ({dotDate(report.weekStart)})
        </span>
        <span>Methodology {report.methodologyVersion}</span>
      </div>
      {report.rival ? (
        <p className="mt-1.5 px-1 text-[11px] text-fg-muted">
          점선/비교 = {rivalTag} {report.rival.name} ({formatScore(report.rival.score)}점) · 막대 = AI별 언급/질문
        </p>
      ) : null}
    </div>
  );
}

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

  let preview: NoteReport | null = null;
  try {
    preview = await buildNote(DEMO_MANIFEST.brands[0].id, { preferSeed: true });
  } catch {
    preview = null;
  }

  return (
    <>
      {/* ---------- hero (one screen) ---------- */}
      <section className="relative overflow-hidden border-b border-line">
        <div className="mx-auto max-w-6xl px-4 pb-10 pt-7 sm:px-6 sm:pb-12 sm:pt-10">
          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-accent/40 bg-accent/10 px-3 py-1 font-semibold text-fg">
              <span className="h-1.5 w-1.5 rounded-full bg-data elev-dot" />
              GenRank.com 공개 API 기반 · 소상공인 주간 AI 가시성 리포트
            </span>
            <span className="tnum rounded-full border border-line bg-surface/60 px-3 py-1 font-mono text-fg-soft">
              {weekLabel(weekStart)} ({dotDate(weekStart)} 에디션) · Methodology {methodologyVersion}
            </span>
            {edition?.next ? (
              <span className="tnum rounded-full border border-line bg-surface/60 px-3 py-1 font-mono text-fg-muted">
                다음 에디션 {dotDate(edition.next.effective_from)} · v{edition.next.version}
              </span>
            ) : null}
          </div>

          <div className="mt-6 grid items-center gap-8 lg:grid-cols-[1.06fr_0.94fr] lg:gap-10">
            <div className="min-w-0">
              <h1 className="font-display text-[34px] font-extrabold leading-[1.12] tracking-tight text-fg sm:text-[52px]">
                AI가 우리 가게를 부를 때,
                <br />
                <span className="text-gradient">어떤 페이지를 읽었을까?</span>
              </h1>
              <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-fg-soft sm:text-[17px]">
                가게·브랜드 이름을 넣으면 <strong className="text-fg">AI 6곳이 우리를 언급한 답변에서 실제로 인용한 사이트·페이지·유형</strong>을 해부해, 업종 1위와 비교하고{' '}
                <strong className="text-fg">이번 주에 고칠 페이지 3장</strong>과 <strong className="text-fg">바로 쓸 수 있는 AX 초안</strong>까지 만들어 드립니다.
              </p>

              <div className="mt-5 max-w-xl">
                <SearchBox />
              </div>

              <div className="mt-5 rounded-2xl border border-line bg-surface/55 p-4 backdrop-blur">
                <DemoChips />
                <p className="mt-3 text-[11px] leading-relaxed text-fg-muted">
                  데모 버튼은 {weekLabel(DEMO_MANIFEST.weekStart)} 에디션 공개 응답을 저장해 둔 스냅샷으로 열립니다(API 호출 없음). 검색창에서 다른 브랜드를 찾으면 GenRank.com API v2를 서버에서
                  실시간으로 읽습니다.
                </p>
              </div>

              {latestRun ? (
                <p className="mt-3 text-[11px] text-fg-muted">
                  이번 주 전국 에디션 상태:{' '}
                  <strong className="text-fg-soft">
                    {latestRun.status === 'completed' ? '측정 완료' : latestRun.status === 'running' ? '측정 중' : '측정 실패'}
                  </strong>{' '}
                  · 질문 {latestRun.questions_total.toLocaleString('ko-KR')}개 × 6개 AI ·{' '}
                  {latestRun.completed_at ? `완료 ${formatKst(Date.parse(latestRun.completed_at))} KST` : `시작 ${formatKst(Date.parse(latestRun.started_at))} KST`}
                </p>
              ) : null}
            </div>

            <div className="relative min-w-0">
              {preview ? (
                <HeroPreview report={preview} />
              ) : (
                <div className="rounded-3xl border border-line bg-surface/70 p-6 text-sm text-fg-soft">
                  데모 미리보기를 불러오지 못했습니다. 아래 ‘한 번 눌러 바로 열어 보기’ 버튼으로 노트를 열 수 있습니다.
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ---------- 3-line feature summary ---------- */}
      <section id="how" className="scroll-mt-20 border-b border-line">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-fg-muted">How it works</p>
              <h2 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-fg sm:text-3xl">열자마자 보이는 다섯 가지</h2>
            </div>
            <p className="max-w-md text-sm leading-relaxed text-fg-soft">
              “AI 보고 왔어요”라는 환자를 처음 겪고 Gemini에게 우리 동네 치과를 물어봤다가 1위 병원만 나와서 좌절한 날 여는 도구입니다. 이름을 넣으면 1분 안에, AI가 우리를 말할 때 실제로 어떤
              페이지를 근거로 대는지와 이번 주에 고칠 페이지 세 가지, 바로 붙여넣을 초안, 그리고 우리 페이지를 직접 진단해 1위와 질문별로 이기고 지는지를 알려 줍니다.
            </p>
          </div>
          <div className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feature, index) => (
              <article key={feature.tag} className="top-highlight relative rounded-2xl border border-line bg-surface/60 p-5">
                <div className="flex items-center justify-between">
                  <span className="grid h-10 w-10 place-items-center rounded-xl border border-line bg-fill-2 text-lg">{feature.icon}</span>
                  <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-fg-muted">
                    0{index + 1} · {feature.tag}
                  </span>
                </div>
                <h3 className="mt-3 font-display text-[16px] font-bold leading-snug text-fg">{feature.title}</h3>
                <p className="mt-2 text-[13px] leading-relaxed text-fg-soft">{feature.body}</p>
              </article>
            ))}
          </div>
          <blockquote className="mt-5 rounded-2xl border border-line bg-gradient-to-r from-accent/[0.08] to-transparent px-4 py-3 text-[13px] leading-relaxed text-fg-soft">
            <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-accent">한눈에 구조</span>
            <br />
            브랜드 노트 = <strong className="text-fg">상단 고정 KPI 스코어보드</strong> + <strong className="text-fg">📊 한눈에 보기(차트·1:1 승패)</strong> ·{' '}
            <strong className="text-fg">🤖 AI 6곳 실제 답변</strong> · <strong className="text-fg">✨ AX 처방 &amp; 초안 생성기</strong> ·{' '}
            <strong className="text-fg">🗺️ 인용 출처 맵</strong> · <strong className="text-fg">🔬 내 페이지 진단</strong> 5개 탭. 길게 스크롤하지 않고 한 화면 안에서 전환합니다.
          </blockquote>
        </div>
      </section>

      {/* ---------- industries ---------- */}
      <section id="industries" className="scroll-mt-20 border-b border-line">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-fg-muted">Industry maps</p>
              <h2 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-fg sm:text-3xl">브랜드 이름이 기억나지 않아도, 업종으로 먼저 볼 수 있습니다</h2>
            </div>
            <p className="max-w-md text-sm leading-relaxed text-fg-soft">
              업종을 고르면 이번 주 순위 Top 10, AI별 언급 히트맵, 가장 많이 인용된 사이트·페이지, AI가 자주 받는 질문과 실제 답변을 한 화면에서 비교하고 필터링합니다.
            </p>
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {DEMO_MANIFEST.industries.map((industry) => (
              <Link
                key={industry.key}
                href={`/industry/${industry.key}?demo=1`}
                className="group top-highlight relative rounded-2xl border border-line bg-surface/60 p-4 transition-all hover:-translate-y-0.5 hover:border-accent/45 hover:bg-accent/[0.07]"
              >
                <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-fg-muted">업종 취재지도</p>
                <p className="mt-1.5 font-display text-xl font-bold text-fg">{industry.name}</p>
                <p className="mt-1 text-xs text-fg-muted">{industry.blurb}</p>
                <p className="mt-3 text-sm font-semibold text-accent transition-transform group-hover:translate-x-0.5">열어 보기 →</p>
              </Link>
            ))}
            <div className="rounded-2xl border border-dashed border-line bg-surface/30 p-4 text-sm leading-relaxed text-fg-soft">
              <p className="font-semibold text-fg">다른 업종은?</p>
              <p className="mt-1.5 text-[13px]">
                검색창에 브랜드 이름을 넣으면 그 브랜드가 속한 업종의 노트가 열립니다. GenRank.com은 전국 561개 업종의 순위를 공개합니다.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- reading notes + attribution ---------- */}
      <section>
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
          <h2 className="font-display text-2xl font-bold tracking-tight text-fg sm:text-3xl">노트를 읽는 세 가지 약속</h2>
          <div className="mt-4 grid gap-3 md:grid-cols-3">
            {READING_NOTES.map((note, index) => (
              <div key={note.title} className="rounded-2xl border border-line bg-surface/50 p-4">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-accent">약속 0{index + 1}</p>
                <h3 className="mt-1.5 text-sm font-semibold text-fg">{note.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-fg-soft">{note.body}</p>
              </div>
            ))}
          </div>
          <p className="mt-6 text-xs leading-relaxed text-fg-muted">
            모든 수치에는 측정 주({weekLabel(weekStart)} · {dotDate(weekStart)})와 방법론 버전(Methodology {methodologyVersion})을, 화면에는{' '}
            <a href="https://www.genrank.com" target="_blank" rel="noopener noreferrer" className="font-semibold text-fg-soft underline underline-offset-2 hover:text-fg">
              출처: GenRank.com
            </a>
            을 표시합니다. GenRank.com API는 서버에서만 호출하며 어떤 응답도 원본과 다른 값으로 바꿔 제시하지 않습니다.
          </p>
        </div>
      </section>
    </>
  );
}
