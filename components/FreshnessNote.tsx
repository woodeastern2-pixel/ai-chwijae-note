import type { Freshness } from '@/lib/genrank/client';
import { formatKst } from '@/lib/report/format';

export function freshnessText(freshness: Freshness): string {
  switch (freshness.kind) {
    case 'snapshot':
      return '저장된 주간 스냅샷으로 열었습니다 · GenRank.com API 호출 없음';
    case 'live':
      return `GenRank.com API에서 방금 받았습니다 (${formatKst(freshness.fetchedAt)} KST)`;
    case 'cache':
      return `서버 캐시에서 읽었습니다 · ${formatKst(freshness.oldestFetchedAt)} KST 저장본`;
    case 'stale':
      return `GenRank.com 응답이 지연되어 ${formatKst(freshness.oldestFetchedAt)} KST 저장본을 표시합니다`;
    case 'mixed':
    default:
      return `일부는 저장된 스냅샷, 일부는 실시간 응답입니다 · ${formatKst(freshness.fetchedAt)} KST`;
  }
}

export function FreshnessNote({ freshness }: { freshness: Freshness }) {
  const kind = freshness.kind;
  const tone =
    kind === 'stale'
      ? 'border-amber-400/30 bg-amber-400/10 text-amber-200'
      : kind === 'snapshot'
        ? 'border-cyan-400/25 bg-cyan-400/[0.08] text-cyan-200'
        : 'border-line bg-white/[0.04] text-fg-soft';
  return (
    <p className={`inline-flex items-start gap-1.5 rounded-lg border px-2.5 py-1 text-xs leading-snug ${tone}`}>
      <span aria-hidden="true">{kind === 'stale' ? '⏳' : kind === 'snapshot' ? '🗂' : '✓'}</span>
      <span>{freshnessText(freshness)}</span>
    </p>
  );
}
