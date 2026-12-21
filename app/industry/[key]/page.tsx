import { ErrorPanel, type ErrorPanelInfo } from '@/components/ErrorPanel';
import { IndustryDashboard } from '@/components/IndustryDashboard';
import { isGenRankError } from '@/lib/genrank/client';
import { buildIndustry, type IndustryReport } from '@/lib/report/buildIndustry';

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

  return <IndustryDashboard report={report} demo={demo} />;
}
