import type { Metadata } from 'next';
import { ErrorPanel, type ErrorPanelInfo } from '@/components/ErrorPanel';
import { IndustryDashboard } from '@/components/IndustryDashboard';
import { isGenRankError } from '@/lib/genrank/client';
import { buildIndustry, type IndustryReport } from '@/lib/report/buildIndustry';
import { formatScore, weekLabel } from '@/lib/report/format';

export const dynamic = 'force-dynamic';

interface IndustryPageProps {
  params: Promise<{ key: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export async function generateMetadata({ params, searchParams }: IndustryPageProps): Promise<Metadata> {
  const { key } = await params;
  const sp = await searchParams;
  const demo = firstValue(sp.demo) === '1';
  const canonical = `/industry/${encodeURIComponent(key)}`;

  try {
    const report = await buildIndustry(key, { preferSeed: demo });
    const label = weekLabel(report.weekStart);
    const top = report.rankings[0];
    const title = `${report.name} 순위 호외 (${label}) — AI 6인 교차취재`;
    const description = top
      ? `${label} ${report.name} AI 순위 ${report.totalBrands}곳 중 1위 ${top.name}(${formatScore(top.score)}점). AI 6인 언급 교차표·인용 출처 지도·질문별 실제 답변과 GenRank.com 원문 링크. 출처: GenRank.com`
      : `${label} ${report.name} 업종의 AI 6인 순위·인용 출처·질문 기록. 출처: GenRank.com`;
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
        images: [{ url: '/opengraph-image', width: 1200, height: 630, alt: 'AI 취재노트 — AI 6인의 교차취재 편집국' }],
      },
      twitter: {
        card: 'summary_large_image',
        title: `${title} · AI 취재노트`,
        description,
        images: ['/opengraph-image'],
      },
    };
  } catch {
    return {
      title: `업종 취재지도 ${key} — 데이터를 불러오지 못했습니다`,
      alternates: { canonical },
    };
  }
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
      <div className="px-4 py-10 sm:px-6 sm:py-14">
        <div className="mx-auto mb-5 max-w-2xl border-b border-line-strong pb-2 font-mono text-[11px] uppercase tracking-[0.16em] text-accent">
          업종 취재지도 · 호외를 펼치지 못했습니다
        </div>
        <ErrorPanel info={errorInfo ?? { code: 'UNKNOWN' }} retryHref={`/industry/${encodeURIComponent(key)}${demo ? '?demo=1' : ''}`} />
      </div>
    );
  }

  return <IndustryDashboard report={report} demo={demo} />;
}
