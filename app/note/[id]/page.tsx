import Link from 'next/link';
import { Disclaimer } from '@/components/Disclaimer';
import { ErrorPanel, type ErrorPanelInfo } from '@/components/ErrorPanel';
import { NoteDashboard } from '@/components/note/NoteDashboard';
import { DEMO_MANIFEST } from '@/lib/demo';
import { isGenRankError } from '@/lib/genrank/client';
import { buildNote, type NoteReport } from '@/lib/report/buildNote';
import { weekLabel } from '@/lib/report/format';

export const dynamic = 'force-dynamic';

interface NotePageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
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

  const { entity, category, weekStart, methodologyVersion } = report;

  if (!category) {
    const label = weekLabel(weekStart);
    return (
      <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-10">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-white/[0.03] px-2.5 py-1.5 text-xs font-medium text-fg-soft transition-colors hover:border-line-strong hover:text-fg"
          >
            ← 다른 브랜드 찾기
          </Link>
          <span className="font-mono text-[11px] text-fg-muted">
            {label} · Methodology {methodologyVersion}
          </span>
        </div>

        <p className="mt-6 font-mono text-[11px] uppercase tracking-[0.18em] text-accent">AI 취재노트 · 업종 미분류</p>
        <h1 className="mt-1.5 font-display text-[32px] font-extrabold leading-[1.1] tracking-tight text-fg sm:text-5xl">{entity.name}</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-fg-soft">{entity.description ?? ''}</p>

        <section className="mt-8 rounded-2xl border border-line bg-surface/70 p-5 card-glow sm:p-6">
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-amber-300">0 · 업종 미분류</p>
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
                className="inline-flex items-center gap-2 rounded-xl border border-line bg-white/[0.04] px-3 py-2 text-sm font-medium text-fg transition-colors hover:border-accent/50 hover:bg-accent/10"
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

  return <NoteDashboard report={report} demo={demo} />;
}
