import type { Metadata } from 'next';
import Link from 'next/link';
import { NotebookBar } from '@/components/notebook/NotebookBar';
import { RedPenDesk } from '@/components/redpen/RedPenDesk';
import { getEditionInfo, type EditionInfo } from '@/lib/report/edition';
import { DEMO_MANIFEST } from '@/lib/demo';
import { buildNote, type NoteReport } from '@/lib/report/buildNote';
import { buildRedPenBrand, type RedPenBrand } from '@/lib/report/redpen';
import { issueLabel } from '@/lib/report/notebook';
import { dotDate, formatNumber, weekLabel } from '@/lib/report/format';

export const dynamic = 'force-dynamic';

interface HomePageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/** 공유 URL(?brand=…&q=…)? 해당 브랜드·질문의 동적 og:image 와 제목을 붙인다. */
export async function generateMetadata({ searchParams }: HomePageProps): Promise<Metadata> {
  const sp = await searchParams;
  const brandParam = firstValue(sp.brand)?.trim();
  const qParam = firstValue(sp.q)?.trim();
  if (!brandParam) return {};
  const matched = DEMO_MANIFEST.brands.find((b) => b.id === brandParam || b.slug === brandParam || b.name === brandParam) ?? null;
  const label = weekLabel(DEMO_MANIFEST.weekStart);
  const title = matched ? `${matched.name} — ${matched.categoryName} AI 답변 빨간펜 첨삭 (${label})` : 'AI 답변 빨간펜 첨삭기';
  const description = matched
    ? `${label} GenRank.com 실제 응답 원문에 빨간펜 첨삭 · ${matched.name}(${matched.categoryName} ${matched.rank ?? '—'}위)의 AI 6곳 응답·인용 출처와 홈페이지에 붙여넣을 고친 초안. 출처: GenRank.com`
    : 'AI 6곳의 실제 응답 원고에 빨간펜을 대는 교정지 — 원본 응답·빨간펜 첨삭·고친 초안. 출처: GenRank.com';
  const ogUrl = `/api/og?brand=${encodeURIComponent(matched?.id ?? brandParam)}${qParam ? `&q=${encodeURIComponent(qParam)}` : ''}`;
  const canonical = `/?brand=${encodeURIComponent(brandParam)}${qParam ? `&q=${encodeURIComponent(qParam)}` : ''}`;
  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      title: `${title} · AI 취재노트`,
      description,
      type: 'website',
      locale: 'ko_KR',
      siteName: 'AI 취재노트',
      url: canonical,
      images: [{ url: ogUrl, width: 1200, height: 630, alt: `${matched?.name ?? 'AI 취재노트'} — AI 답변 빨간펜 첨삭기` }],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${title} · AI 취재노트`,
      description,
      images: [ogUrl],
    },
  };
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const sp = await searchParams;
  const brandParam = firstValue(sp.brand)?.trim() ?? null;
  const qParam = firstValue(sp.q)?.trim() ?? null;
  let edition: EditionInfo | null = null;
  try {
    edition = await getEditionInfo();
  } catch {
    edition = null;
  }
  const weekStart = edition?.weekStart ?? DEMO_MANIFEST.weekStart;
  const methodologyVersion = edition?.methodologyVersion ?? DEMO_MANIFEST.methodologyVersion;
  const latestRun = edition?.latestRun ?? null;

  // 4개 데모 브랜드의 저장된 2026-52주 스냅샷에서 빨간펜 시트를 만든다 (API 호출 없음).
  const settled = await Promise.allSettled(DEMO_MANIFEST.brands.map((b) => buildNote(b.id, { preferSeed: true })));
  const reports = settled.map((r) => (r.status === 'fulfilled' ? r.value : null)).filter((r): r is NoteReport => r !== null);
  const brands: RedPenBrand[] = reports.map((r) => buildRedPenBrand(r));
  // 공유 URL — ?brand=브랜드 id 또는 slug, ?q=질문 slug 로 그 교정지를 바로 연다.
  const sharedBrand = brandParam
    ? brands.find((b) => b.id === brandParam || b.slug === brandParam || b.name === brandParam) ?? null
    : null;
  const sharedQuestion = sharedBrand && qParam && sharedBrand.sheets.some((s) => s.questionSlug === qParam) ? qParam : undefined;

  return (
    <>
      {/* ---------- 첫 화면: 교정지 한 장 (브랜드·질문 한 줄 바 · 3단 스위치 · 빨간펜 원문) ---------- */}
      {brands.length > 0 ? (
        <RedPenDesk
          brands={brands}
          weekStart={weekStart}
          methodologyVersion={methodologyVersion}
          nextEdition={edition?.next ?? null}
          variant="home"
          demo
          initialBrandId={sharedBrand?.id}
          initialQuestionSlug={sharedQuestion}
        />
      ) : (
        <section className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
          <h1 className="font-display text-[26px] font-black text-fg">AI 답변 빨간펜 첨삭기</h1>
          <p className="mt-2 text-sm text-fg-soft">저장된 스냅샷을 불러오지 못했습니다. 잠시 뒤 다시 열어 주세요.</p>
        </section>
      )}

      {/* ---------- 내 교정수첩 (localStorage) + 다음 에디션 D-N ---------- */}
      <NotebookBar weekStart={weekStart} />

      {/* ---------- 접힌 책상 서랍: 업종 취재지도 · 브랜드 리포트 · 읽는 약속 ---------- */}
      <section id="how" className="scroll-mt-20">
        <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-8">
          <details id="industries" className="group scroll-mt-24 border-y border-line bg-surface/60">
            <summary className="flex items-center justify-between gap-3 px-1 py-4">
              <span className="min-w-0">
                <span className="block font-mono text-[11px] uppercase tracking-[0.16em] text-fg-muted">
                  책상 서랍 · 이번 주 지면
                </span>
                <span className="mt-1 block font-display text-[17px] font-bold leading-snug text-fg sm:text-[19px]">
                  업종 취재지도 · 브랜드 리포트 4곳 · 읽는 약속 펼쳐 보기
                </span>
              </span>
              <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[11px] uppercase tracking-[0.1em] text-fg-muted transition-colors group-hover:text-fg">
                펼치기
                <svg aria-hidden="true" viewBox="0 0 12 12" className="h-3 w-3 transition-transform duration-200 group-open:rotate-180">
                  <path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
            </summary>

            <div className="grid gap-3 pb-4 sm:grid-cols-2">
              <div className="border border-line bg-surface p-4">
                <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-fg-muted">브랜드 리포트 · 01</p>
                <h3 className="mt-1 font-display text-[16px] font-bold text-fg">1면·교차취재·1:1 대조·현장검증</h3>
                <ul className="mt-2.5 space-y-1.5">
                  {DEMO_MANIFEST.brands.map((b) => (
                    <li key={b.id}>
                      <Link
                        href={`/note/${b.id}?demo=1`}
                        className="flex items-center justify-between gap-2 text-[13px] text-fg-soft transition-colors hover:text-fg"
                      >
                        <span className="font-medium">{b.name}</span>
                        <span className="font-mono text-[10.5px] text-fg-muted">{b.blurb}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="border border-line bg-surface p-4">
                <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-fg-muted">업종 취재지도 · 02</p>
                <h3 className="mt-1 font-display text-[16px] font-bold text-fg">순위 호외 · AI 6인 교차표</h3>
                <ul className="mt-2.5 space-y-1.5">
                  {DEMO_MANIFEST.industries.map((industry) => (
                    <li key={industry.key}>
                      <Link
                        href={`/industry/${industry.key}?demo=1`}
                        className="flex items-center justify-between gap-2 text-[13px] text-fg-soft transition-colors hover:text-fg"
                      >
                        <span className="font-medium">{industry.name}</span>
                        <span className="font-mono text-[10.5px] text-fg-muted">{industry.blurb}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
                <p className="mt-2 text-[11.5px] leading-relaxed text-fg-muted">
                  이름이 기억나지 않으면 검색창에 브랜드명을 넣어 그 업종의 노트를 여세요. GenRank.com은 전국 업종 순위를 공개합니다.
                </p>
              </div>

              <div className="border border-line bg-surface p-4">
                <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-fg-muted">원문 · 03</p>
                <h3 className="mt-1 font-display text-[16px] font-bold text-fg">GenRank.com 지수와 API</h3>
                <ul className="mt-2.5 space-y-1.5 text-[13px] text-fg-soft">
                  <li>
                    <a href="https://www.genrank.com/ko-kr" target="_blank" rel="noopener noreferrer" className="font-medium transition-colors hover:text-fg">
                      출처: GenRank.com ↗
                    </a>
                  </li>
                  <li>
                    <a href="https://www.genrank.com/ko-kr/contest" target="_blank" rel="noopener noreferrer" className="transition-colors hover:text-fg">
                      GenRank.com 공모전 2027 ↗
                    </a>
                  </li>
                  <li>
                    <a href="https://www.genrank.com/api/v2/docs.md" target="_blank" rel="noopener noreferrer" className="transition-colors hover:text-fg">
                      API v2 문서 ↗
                    </a>
                  </li>
                </ul>
                <p className="mt-2 text-[11.5px] leading-relaxed text-fg-muted">
                  모든 숫자·순위·인용은 GenRank.com API v2 응답에서 나오며 원본과 다른 값으로 바꾸지 않습니다.
                </p>
              </div>

              <div className="border border-line bg-surface p-4">
                <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-fg-muted">읽는 약속 · 04</p>
                <h3 className="mt-1 font-display text-[16px] font-bold text-fg">관찰과 추천을 나눠 읽습니다</h3>
                <ul className="mt-2.5 space-y-1.5 text-[12.5px] leading-relaxed text-fg-soft">
                  <li>원본 응답·언급·인용은 관찰(API 응답 사실)이고, 첨삭과 초안은 그 사실에서 출발한 가설입니다.</li>
                  <li>AI 추천은 품질·판매 순위가 아닙니다.</li>
                  <li>한국어 지수는 매주 일요일 00:00 KST에 새 에디션으로 갱신됩니다.</li>
                </ul>
              </div>
            </div>

            <p className="border-t border-line px-1 py-3 font-mono text-[11px] leading-relaxed text-fg-muted">
              측정 주 {weekLabel(weekStart)} ({dotDate(weekStart)}) · Methodology {methodologyVersion}
              {edition?.next ? ` · 다음 에디션 ${dotDate(edition.next.effective_from)} · v${edition.next.version}` : ''} · {issueLabel(weekStart)} 에디션 · 출처:{' '}
              <a href="https://www.genrank.com" target="_blank" rel="noopener noreferrer" className="font-semibold text-fg-soft underline underline-offset-2 hover:text-fg">
                GenRank.com
              </a>
              {latestRun
                ? ` · 이번 주 전국 에디션 ${latestRun.status === 'completed' ? '측정 완료' : latestRun.status === 'running' ? '측정 중' : '측정 실패'} · 질문 ${formatNumber(latestRun.questions_total)}개 × 6개 AI`
                : ''}
            </p>
          </details>
        </div>
      </section>
    </>
  );
}
