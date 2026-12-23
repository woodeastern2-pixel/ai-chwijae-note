import Link from 'next/link';
import { SearchBox } from '@/components/SearchBox';
import { DemoChips } from '@/components/DemoChips';
import { NotebookBar } from '@/components/notebook/NotebookBar';
import { ScoreGauge } from '@/components/charts/ScoreGauge';
import { Sparkline } from '@/components/charts/Sparkline';
import { getEditionInfo, type EditionInfo } from '@/lib/report/edition';
import { DEMO_MANIFEST } from '@/lib/demo';
import { buildNote, type NoteReport } from '@/lib/report/buildNote';
import { buildNewsroom } from '@/lib/report/newsroom';
import { issueLabel } from '@/lib/report/notebook';
import { shortSurfaceLabel, surfaceHex } from '@/lib/genrank/labels';
import { dotDate, formatKst, formatNumber, formatScore, pct, weekLabel } from '@/lib/report/format';

export const dynamic = 'force-dynamic';

const DESK_SECTIONS: { no: string; tag: string; title: string; body: string }[] = [
  {
    no: '01',
    tag: '1면 · 취재 요약',
    title: '이번 주 톱기사 — 단독 보도, 진술 불일치, 취재원 집중 경보',
    body: '단순 언급률이 아니라 GenRank.com 응답만으로 새 발견을 계산합니다. AI 1~2곳만 우리를 부른 단독 보도 질문, AI마다 1위가 엇갈린 질문, 상위 1개 도메인에 쏠린 인용 집중도(HHI), 같은 답변에서 함께 불리는 공동 출연 브랜드를 한 장의 1면 기사로 엮습니다.',
  },
  {
    no: '02',
    tag: '교차취재 · AI 6인',
    title: 'AI 6인의 실제 답변 인스펙터 — 누가 몇 번째로 불렀나',
    body: 'ChatGPT · 네이버 AI 브리핑 · Claude · Gemini · 구글 AI 개요 · 네이버 AI탭의 실제 답변 원문과 불린 순서, 근거로 읽은 페이지 URL을 질문별로 나란히 대조합니다. 질문 카드와 AI별 언급 교차표도 함께 봅니다.',
  },
  {
    no: '03',
    tag: '1:1 대조 · 승패',
    title: '1위·경쟁사와 질문별 1:1 승패 — 역전 후보 Top 3',
    body: '같은 업종 질문마다 최근 4주 언급률을 우리와 1위(또는 고른 경쟁사)가 나란히 비교합니다. 이긴 질문·비긴 질문·1위만 불린 질문을 걸러 보고, 가장 먼저 뒤집을 질문 Top 3에 초안 생성과 페이지 진단을 바로 붙입니다.',
  },
  {
    no: '04',
    tag: '취재원 · 인용 출처',
    title: '출처 유형 갭과 사각지대 도메인 — 1위만 읽는 곳',
    body: '우리를 부른 답변과 1위를 부른 답변이 각각 어떤 유형의 출처(포털·커뮤니티·언론·공공기관…)를 많이 읽었는지 비교하고, 1위만 인용받고 우리 답변에는 한 번도 없는 사각지대 도메인을 교정 빨간펜으로 표시합니다.',
  },
  {
    no: '05',
    tag: '교정지 · 초안·마감표',
    title: '주간 마감 체크리스트와 바로 쓸 수 있는 초안',
    body: '이번 주 발행·수정할 취재원·초안·페이지를 브랜드별로 체크해 저장하고, 다음 열람 때 마지막 스냅샷과 순위·언급률 변화를 비교합니다. 처방 카드마다 네이버 블로그 초안 · 공식 FAQ · JSON-LD · 체크리스트를 실제 수치로 조합해 만듭니다.',
  },
  {
    no: '06',
    tag: '현장검증 · 페이지 진단',
    title: '실시간 URL AI 가독성 진단 — Before → After',
    body: '서버가 실제 페이지 HTML을 불러와(8초 타임아웃·최대 1MB) 메타·JSON-LD(LocalBusiness·FAQPage)·콘텐츠 구조·전화/주소/영업시간/가격 신호를 실측하고, GenRank.com 미언급 질문별 커버리지와 맞춤 JSON-LD + FAQ 보강 후 점수 상승을 시뮬레이션합니다.',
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
  let leadHeadline = `${report.entity.name}, ${report.category?.name ?? ''} AI 답변 ${report.ourRank ?? '—'}위`;
  try {
    leadHeadline = buildNewsroom(report).lead.headline;
  } catch {
    // keep fallback headline
  }

  return (
    <div className="border border-line-strong bg-surface">
      <div className="flex items-center justify-between gap-2 border-b border-line-strong bg-surface-2 px-3 py-2">
        <span className="font-mono text-[11px] text-fg-soft">1면 미리보기 · {issueLabel(report.weekStart)}</span>
        <Link
          href={`/note/${report.entity.id}?demo=1`}
          className="rounded-sm border border-line-strong bg-canvas px-2 py-0.5 text-[11px] font-semibold text-fg transition-colors hover:bg-fg hover:text-canvas"
        >
          1면 열어 보기 →
        </Link>
      </div>

      <div className="px-3.5 pb-3.5 pt-3 sm:px-4">
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-accent">
          {label} · {report.category?.name} 편 · {report.entity.name}
        </p>
        <p className="mt-1 break-keep font-display text-[19px] font-black leading-snug text-fg sm:text-[21px]">{leadHeadline}</p>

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
              <div className="border border-line bg-fill-1 px-2.5 py-2">
                <p className="font-mono text-[10.5px] uppercase tracking-wider text-fg-muted">4주 언급률</p>
                <p className="tnum font-display text-lg font-black leading-tight text-fg">
                  {pct(report.scoreSummary.mentions_4w, report.scoreSummary.trials_4w)}%
                  <span className="ml-1 font-sans text-[11px] font-normal text-fg-muted">
                    {formatNumber(report.scoreSummary.mentions_4w)}/{formatNumber(report.scoreSummary.trials_4w)}
                  </span>
                </p>
              </div>
              <div className="border border-line bg-fill-1 px-2.5 py-2">
                <p className="font-mono text-[10.5px] uppercase tracking-wider text-fg-muted">불러준 AI</p>
                <p className="tnum font-display text-lg font-black leading-tight text-fg">
                  {called}/{surfaceCount}
                  <span className="ml-1 font-sans text-[11px] font-normal text-fg-muted">곳</span>
                </p>
              </div>
            </div>
            <div className="border border-line bg-fill-1 px-2.5 py-1.5">
              <div className="flex items-center justify-between">
                <p className="font-mono text-[10.5px] uppercase tracking-wider text-fg-muted">4주 순위 추이</p>
                <span className="tnum text-[11px] text-fg-soft">{report.ourRank ?? '—'}위</span>
              </div>
              {spark.length > 1 ? <Sparkline values={spark} width={150} height={22} stroke="var(--chart-cyan)" /> : null}
            </div>
          </div>
        </div>

        <ul className="mt-3 space-y-1.5 border-t border-line pt-2.5">
          {report.surfaces.map((s) => {
            const cell = cellBy.get(s.model_id);
            const rivalCell = rivalBy.get(s.model_id);
            const rate = cell && cell.trials > 0 ? (cell.mentions / cell.trials) * 100 : 0;
            const rivalMentions = rivalCell?.mentions ?? 0;
            return (
              <li key={s.model_id} className="flex items-center gap-2">
                <span className="flex w-[7.4rem] shrink-0 items-center gap-1.5 truncate text-[11px] text-fg-soft">
                  <span className="h-1.5 w-1.5 shrink-0" style={{ backgroundColor: surfaceHex(s.model_id) }} />
                  <span className="truncate">{shortSurfaceLabel(s.model_id, s.name)}</span>
                </span>
                <div className="relative h-1.5 flex-1 overflow-hidden bg-fill-2">
                  <div className="h-full bg-data" style={{ width: `${cell && cell.mentions > 0 ? Math.max(rate, 4) : 0}%` }} />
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

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-2 font-mono text-[10.5px] text-fg-muted">
          <span>출처: GenRank.com · {label} ({dotDate(report.weekStart)}) · 데모 스냅샷</span>
          <span>Methodology {report.methodologyVersion}</span>
        </div>
        {report.rival ? (
          <p className="mt-1 text-[10.5px] text-fg-muted">
            막대 = AI별 언급/질문 · vs = {rivalTag} {report.rival.name} ({formatScore(report.rival.score)}점)
          </p>
        ) : null}
      </div>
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
  const issue = issueLabel(weekStart);

  let preview: NoteReport | null = null;
  try {
    preview = await buildNote(DEMO_MANIFEST.brands[0].id, { preferSeed: true });
  } catch {
    preview = null;
  }

  return (
    <>
      {/* ---------- 내 취재수첩 바 ---------- */}
      <NotebookBar weekStart={weekStart} />

      {/* ---------- 1면 히어로 ---------- */}
      <section className="border-b border-line-strong">
        <div className="mx-auto max-w-6xl px-4 pb-8 pt-5 sm:px-6 sm:pb-10 sm:pt-7">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-line pb-2 font-mono text-[11px] uppercase tracking-[0.14em] text-fg-muted">
            <span className="text-accent">{issue} 에디션</span>
            <span>/</span>
            <span className="tnum">{weekLabel(weekStart)} ({dotDate(weekStart)})</span>
            <span>/</span>
            <span>Methodology {methodologyVersion}</span>
            {edition?.next ? (
              <>
                <span>/</span>
                <span className="tnum normal-case tracking-normal">다음 에디션 {dotDate(edition.next.effective_from)} · v{edition.next.version}</span>
              </>
            ) : null}
            <span className="ml-auto hidden normal-case tracking-normal sm:inline">GenRank.com 지수 기반 · 매주 일요일 00:00 KST 발행</span>
          </div>

          <div className="mt-6 grid items-start gap-8 lg:grid-cols-[1.04fr_0.96fr] lg:gap-10">
            <div className="min-w-0">
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent">1면 · AI 6인의 편집국 데스크</p>
              <h1 className="mt-2 break-keep font-display text-[34px] font-black leading-[1.14] tracking-tight text-fg sm:text-[50px]">
                AI가 우리 가게를 부를 때,
                <br />
                <span className="redpen">어떤 페이지를 읽었을까?</span>
              </h1>
              <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-fg-soft sm:text-[17px]">
                AI 취재노트는 흔한 진단 화면이 아니라 <strong className="text-fg">AI 6인의 교차취재 편집국</strong>입니다. ChatGPT·네이버 AI 브리핑·Claude·Gemini·구글 AI 개요·네이버 AI탭의
                답변을 교차 확인해, <strong className="text-fg">단독 보도 질문</strong>·<strong className="text-fg">진술 불일치</strong>·<strong className="text-fg">취재원 집중 경보</strong>를
                찾아내고 이번 주에 고칠 페이지와 초안, 마감표까지 만듭니다.
              </p>

              <div className="mt-5 max-w-xl">
                <SearchBox />
              </div>

              <div className="mt-4 border border-line bg-surface p-4">
                <DemoChips />
                <p className="mt-3 text-[11px] leading-relaxed text-fg-muted">
                  데모 버튼은 {weekLabel(DEMO_MANIFEST.weekStart)} 에디션 공개 응답을 저장해 둔 스냅샷으로 열립니다(API 호출 없음). 검색창에서 다른 브랜드를 찾으면 GenRank.com API v2를 서버에서 실시간으로
                  읽습니다.
                </p>
              </div>

              {latestRun ? (
                <p className="mt-3 text-[11px] text-fg-muted">
                  이번 주 전국 에디션 상태:{' '}
                  <strong className="text-fg-soft">{latestRun.status === 'completed' ? '측정 완료' : latestRun.status === 'running' ? '측정 중' : '측정 실패'}</strong> · 질문{' '}
                  {latestRun.questions_total.toLocaleString('ko-KR')}개 × 6개 AI ·{' '}
                  {latestRun.completed_at ? `완료 ${formatKst(Date.parse(latestRun.completed_at))} KST` : `시작 ${formatKst(Date.parse(latestRun.started_at))} KST`}
                </p>
              ) : null}
            </div>

            <div className="relative min-w-0">
              {preview ? (
                <HeroPreview report={preview} />
              ) : (
                <div className="border border-line bg-surface p-6 text-sm text-fg-soft">데모 미리보기를 불러오지 못했습니다. 아래 ‘한 번 눌러 바로 열어 보기’ 버튼으로 노트를 열 수 있습니다.</div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ---------- 편집국이 하는 일 ---------- */}
      <section id="how" className="scroll-mt-20 border-b border-line">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
          <div className="flex flex-wrap items-end justify-between gap-3 border-b border-line-strong pb-3">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-fg-muted">In this newsroom · 편집국 데스크 구성</p>
              <h2 className="mt-1.5 font-display text-[24px] font-black tracking-tight text-fg sm:text-[30px]">1면부터 현장검증까지, 여섯 개의 데스크</h2>
            </div>
            <p className="max-w-md text-sm leading-relaxed text-fg-soft">
              “AI 보고 왔어요”라는 말을 듣고 Gemini에게 우리 동네 치과를 물어봤다가 1위 병원만 나와서 좌절한 날 여는 도구입니다. 이름을 넣으면 1분 안에 AI 6인의 진술을 교차취재합니다.
            </p>
          </div>
          <div className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {DESK_SECTIONS.map((feature) => (
              <article key={feature.no} className="flex flex-col border border-line bg-surface p-5">
                <div className="flex items-baseline justify-between gap-2 border-b border-line pb-2">
                  <span className="font-mono text-[22px] font-bold leading-none text-accent">{feature.no}</span>
                  <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-fg-muted">{feature.tag}</span>
                </div>
                <h3 className="mt-3 font-display text-[17px] font-bold leading-snug text-fg">{feature.title}</h3>
                <p className="mt-2 text-[13px] leading-relaxed text-fg-soft">{feature.body}</p>
              </article>
            ))}
          </div>
          <blockquote className="mt-5 border-l-2 border-accent bg-surface px-4 py-3 text-[13px] leading-relaxed text-fg-soft">
            <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-accent">지면 안내</span>
            <br />
            브랜드 노트는 <strong className="text-fg">1면 · 취재 요약</strong> · <strong className="text-fg">교차취재 · AI 6인</strong> · <strong className="text-fg">1:1 대조 · 승패</strong> ·{' '}
            <strong className="text-fg">취재원 · 인용 출처</strong> · <strong className="text-fg">교정지 · 초안·마감표</strong> · <strong className="text-fg">현장검증 · 페이지 진단</strong> 6개
            지면, 업종 취재지도는 <strong className="text-fg">순위 호외</strong> · <strong className="text-fg">AI 6인 교차표</strong> · <strong className="text-fg">취재원 지도</strong> ·{' '}
            <strong className="text-fg">질문·진술 기록</strong> 4개 지면으로 구성됩니다. 모든 지면의 브랜드·업종·질문마다 <strong className="text-fg">GenRank 원문 ↗</strong> 개별 페이지
            딥링크가 붙습니다.
          </blockquote>
        </div>
      </section>

      {/* ---------- 업종 취재지도 ---------- */}
      <section id="industries" className="scroll-mt-20 border-b border-line">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
          <div className="flex flex-wrap items-end justify-between gap-2 border-b border-line-strong pb-3">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-fg-muted">Industry desks · 업종 취재지도</p>
              <h2 className="mt-1.5 font-display text-[24px] font-black tracking-tight text-fg sm:text-[30px]">브랜드 이름이 기억나지 않아도, 업종으로 먼저 볼 수 있습니다</h2>
            </div>
            <p className="max-w-md text-sm leading-relaxed text-fg-soft">업종을 고르면 이번 주 순위 호외 Top 10, AI별 언급 교차표, 가장 많이 인용된 사이트·페이지, AI가 자주 받는 질문과 실제 답변을 한 화면에서 비교하고 필터링합니다.</p>
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {DEMO_MANIFEST.industries.map((industry, index) => (
              <Link
                key={industry.key}
                href={`/industry/${industry.key}?demo=1`}
                className="group border border-line bg-surface p-4 transition-colors hover:border-line-strong hover:bg-surface-2"
              >
                <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-fg-muted">업종 취재지도 · 0{index + 1}</p>
                <p className="mt-1.5 font-display text-[21px] font-black text-fg">{industry.name}</p>
                <p className="mt-1 text-xs text-fg-muted">{industry.blurb}</p>
                <p className="mt-3 text-sm font-semibold text-accent transition-transform group-hover:translate-x-0.5">순위 호외 열기 →</p>
              </Link>
            ))}
            <div className="border border-dashed border-line bg-canvas p-4 text-sm leading-relaxed text-fg-soft">
              <p className="font-semibold text-fg">다른 업종은?</p>
              <p className="mt-1.5 text-[13px]">검색창에 브랜드 이름을 넣으면 그 브랜드가 속한 업종의 노트가 열립니다. GenRank.com은 전국 561개 업종의 순위를 공개합니다.</p>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- 취재 원칙 + 출처 ---------- */}
      <section>
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
          <h2 className="font-display text-[24px] font-black tracking-tight text-fg sm:text-[30px]">노트를 읽는 세 가지 약속</h2>
          <div className="mt-4 grid gap-3 md:grid-cols-3">
            {READING_NOTES.map((note, index) => (
              <div key={note.title} className="border border-line bg-surface p-4">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-accent">약속 0{index + 1}</p>
                <h3 className="mt-1.5 font-display text-[15px] font-bold text-fg">{note.title}</h3>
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
