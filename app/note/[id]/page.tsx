import type { Metadata } from 'next';
import Link from 'next/link';
import { Disclaimer } from '@/components/Disclaimer';
import { ErrorPanel, type ErrorPanelInfo } from '@/components/ErrorPanel';
import { NoteDashboard } from '@/components/note/NoteDashboard';
import { DEMO_MANIFEST } from '@/lib/demo';
import { isGenRankError } from '@/lib/genrank/client';
import { buildNote, type NoteReport } from '@/lib/report/buildNote';
import { josa, pct, weekLabel } from '@/lib/report/format';

export const dynamic = 'force-dynamic';

interface NotePageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export async function generateMetadata({ params, searchParams }: NotePageProps): Promise<Metadata> {
  const { id } = await params;
  const sp = await searchParams;
  const categoryParam = firstValue(sp.category);
  const demo = firstValue(sp.demo) === '1';
  const canonical = `/note/${encodeURIComponent(id)}${categoryParam ? `?category=${encodeURIComponent(categoryParam)}` : ''}`;

  try {
    const report = await buildNote(id, { category: categoryParam, preferSeed: demo });
    const label = weekLabel(report.weekStart);
    const name = report.entity.name;
    const cat = report.category?.name ?? '업종 미분류';
    const called = report.ourCells.filter((c) => c.mentions > 0).length;
    const surfaces = report.surfaces.length || 6;
    const rate = pct(report.scoreSummary.mentions_4w, report.scoreSummary.trials_4w);
    const title = `${name} — ${cat} AI 답변 빨간펜 첨삭 (${label})`;
    const ogImage = `/api/og?brand=${encodeURIComponent(id)}`;
    const description = report.hasCategoryMentions
      ? `${label} GenRank.com 실제 응답 원문에 빨간펜 첨삭 · AI ${surfaces}곳 중 ${called}곳이 ${josa(name, '을/를')} 언급했고 4주 언급률 ${rate}%${report.ourRank ? ` · ${cat} ${report.ourRank}위` : ''}. 빠진 곳·엇갈린 1위·인용 집중(HHI), 그리고 홈페이지에 붙여넣을 고친 후 초안. 출처: GenRank.com`
      : `${label} ${cat} AI 답변에서 ${name}${josa(name, '은/는')} 아직 언급되지 않았습니다. 같은 업종 1위가 꼽힌 응답 원문과 인용 출처를 빨간펜으로 첨삭하고, 이번 주에 붙여넣을 고친 후 초안을 만듭니다. 출처: GenRank.com`;
    return {
      title,
      description,
      alternates: { canonical },
      openGraph: {
        title: `${title} · AI 취재노트`,
        description,
        type: 'article',
        locale: 'ko_KR',
        siteName: 'AI 취재노트',
        url: canonical,
        images: [{ url: ogImage, width: 1200, height: 630, alt: `${name} — AI 답변 빨간펜 첨삭기` }],
      },
      twitter: {
        card: 'summary_large_image',
        title: `${title} · AI 취재노트`,
        description,
        images: [ogImage],
      },
    };
  } catch {
    return {
      title: `취재노트 ${id.slice(0, 8)} — 데이터를 불러오지 못했습니다`,
      alternates: { canonical },
    };
  }
}

export default async function NotePage({ params, searchParams }: NotePageProps) {
  const { id } = await params;
  const sp = await searchParams;
  const categoryParam = firstValue(sp.category);
  const demo = firstValue(sp.demo) === '1';
  const tabParam = firstValue(sp.tab);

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
    const retry = categoryParam
      ? `/note/${encodeURIComponent(id)}?category=${encodeURIComponent(categoryParam)}${demo ? '&demo=1' : ''}`
      : `/note/${encodeURIComponent(id)}${demo ? '?demo=1' : ''}`;
    return (
      <div className="px-4 py-10 sm:px-6 sm:py-14">
        <div className="mx-auto mb-5 max-w-2xl border-b border-line-strong pb-2 font-mono text-[11px] uppercase tracking-[0.16em] text-accent">
          AI 취재노트 · 사건 파일을 열지 못했습니다
        </div>
        <ErrorPanel info={errorInfo ?? { code: 'UNKNOWN' }} retryHref={retry} />
      </div>
    );
  }

  const { entity, category, weekStart, methodologyVersion } = report;

  if (!category) {
    const label = weekLabel(weekStart);
    return (
      <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-10">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-sm border border-line bg-surface px-2.5 py-1.5 text-xs font-medium text-fg-soft transition-colors hover:border-line-strong hover:text-fg"
          >
            ← 다른 브랜드 찾기
          </Link>
          <span className="font-mono text-[11px] text-fg-muted">
            {label} · Methodology {methodologyVersion}
          </span>
        </div>

        <p className="mt-6 font-mono text-[11px] uppercase tracking-[0.18em] text-accent">AI 취재노트 · 업종 미분류</p>
        <h1 className="mt-1.5 font-display text-[32px] font-black leading-[1.1] tracking-tight text-fg sm:text-5xl">{entity.name}</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-fg-soft">{entity.description ?? ''}</p>

        <section className="mt-8 border border-line-strong bg-surface p-5 sm:p-6">
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-warn-text">0 · 업종 미분류</p>
          <h2 className="mt-2 font-display text-xl font-bold leading-snug text-fg sm:text-2xl">아직 {entity.name}에 순위가 매겨진 업종이 없습니다</h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-fg-soft">
            GenRank.com은 최근 4주 동안 AI 답변에 이름이 나온 브랜드를 업종별로 순위에 올립니다. 이 이름은 지수에 있지만 아직 업종 순위에는 오르지 않았습니다.
          </p>
          <p className="mt-3 text-sm leading-relaxed text-fg-soft">
            대신 업종별 취재지도에서 같은 업종 1위와 AI가 실제로 인용한 출처·페이지·질문을 먼저 확인해 보세요. 이번 주에 무엇을 준비해야 하는지 감을 잡을 수 있습니다.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {DEMO_MANIFEST.industries.map((industry) => (
              <Link
                key={industry.key}
                href={`/industry/${industry.key}${demo ? '?demo=1' : ''}`}
                className="inline-flex items-center gap-2 rounded-sm border border-line bg-canvas px-3 py-2 text-sm font-medium text-fg transition-colors hover:border-line-strong"
              >
                {industry.name} <span className="text-[11px] font-normal text-fg-muted">{industry.blurb}</span>
              </Link>
            ))}
          </div>
        </section>
        <Disclaimer className="mt-6" />
      </div>
    );
  }

  return <NoteDashboard report={report} demo={demo} initialTab={tabParam} />;
}
