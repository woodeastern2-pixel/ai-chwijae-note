import Link from 'next/link';
import { DEMO_MANIFEST } from '@/lib/demo';
import { dotDate, weekLabel } from '@/lib/report/format';
import { getEditionInfo } from '@/lib/report/edition';

/**
 * v6.1 푸터 — 출처·에디션·다음 에디션·바로가기를 한 줄에 정갈하게 모은다.
 * 상단 헤더에서 덜어낸 업종 취재지도 · 편집국 소개 · GenRank.com · 에디션 표기가 여기로 왔다.
 */
export async function SiteFooter() {
  let edition = null;
  try {
    edition = await getEditionInfo({ preferSeed: true });
  } catch {
    edition = null;
  }
  const weekStart = edition?.weekStart ?? DEMO_MANIFEST.weekStart;
  const methodologyVersion = edition?.methodologyVersion ?? DEMO_MANIFEST.methodologyVersion;
  const next = edition?.next ?? null;

  return (
    <footer className="no-print mt-16 border-t border-line-strong">
      <div className="mx-auto max-w-6xl px-4 py-5 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2 font-mono text-[11.5px] text-fg-muted">
          <p>
            출처:{' '}
            <a
              href="https://www.genrank.com/ko-kr"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-fg-soft underline underline-offset-2 hover:text-fg"
            >
              GenRank.com
            </a>{' '}
            · {weekLabel(weekStart)} ({dotDate(weekStart)}) · Methodology {methodologyVersion}
            {next ? ` · 다음 에디션 ${dotDate(next.effective_from)}` : ''}
          </p>
          <nav aria-label="바로가기" className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            <Link href="/#industries" className="transition-colors hover:text-fg">
              업종 취재지도
            </Link>
            <Link href="/#how" className="transition-colors hover:text-fg">
              편집국 소개
            </Link>
            <a href="https://www.genrank.com/ko-kr/contest" target="_blank" rel="noopener noreferrer" className="transition-colors hover:text-fg">
              공모전 2027 ↗
            </a>
            <a href="https://www.genrank.com/api/v2/docs.md" target="_blank" rel="noopener noreferrer" className="transition-colors hover:text-fg">
              API v2 문서 ↗
            </a>
          </nav>
        </div>
        <p className="mt-2 text-[11.5px] leading-relaxed text-fg-muted">
          관찰(GenRank.com API 응답 사실)과 추천·초안(가설)을 나눠 씁니다. AI 추천은 품질·판매 순위가 아니며, AI 취재노트는 GenRank.com 공모전 2027 개발 트랙 출품작으로 GenRank.com 공식 서비스가 아닙니다. 발행 매주 일요일 00:00 KST.
        </p>
      </div>
    </footer>
  );
}
