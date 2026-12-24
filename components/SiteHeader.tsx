import Link from 'next/link';
import { ThemeToggle } from '@/components/ThemeToggle';
import { DEMO_MANIFEST } from '@/lib/demo';
import { issueLabel } from '@/lib/report/notebook';

export function SiteHeader() {
  const issue = issueLabel(DEMO_MANIFEST.weekStart);
  return (
    <header className="no-print sticky top-0 z-40 border-b border-line-strong bg-canvas/95">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex h-14 items-center justify-between gap-2">
          <Link href="/" className="group flex min-w-0 items-baseline gap-2.5">
            <span className="whitespace-nowrap font-display text-[22px] font-black leading-none tracking-tight text-fg sm:text-[25px]">AI 취재노트</span>
            <span className="hidden truncate font-mono text-[11px] tracking-tight text-fg-muted sm:inline">
              | {issue} · AI 답변 빨간펜 첨삭기
            </span>
          </Link>
          <nav className="flex shrink-0 items-center gap-0.5 text-[13px] sm:gap-1">
            <Link href="/#industries" className="rounded-sm px-1.5 py-1.5 text-fg-soft transition-colors hover:bg-fill-2 hover:text-fg sm:px-2.5">
              <span className="hidden sm:inline">업종 취재지도</span>
              <span className="sm:hidden">업종</span>
            </Link>
            <Link href="/#how" className="hidden rounded-sm px-2.5 py-1.5 text-fg-soft transition-colors hover:bg-fill-2 hover:text-fg md:inline">
              편집국 소개
            </Link>
            <a
              href="https://www.genrank.com/ko-kr"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="GenRank.com 새 창에서 열기"
              className="rounded-sm px-2 py-1.5 font-medium text-fg-soft transition-colors hover:bg-fill-2 hover:text-fg sm:px-2.5"
            >
              <span className="hidden sm:inline">GenRank.com</span>
              <span className="sm:hidden">GenRank</span> ↗
            </a>
            <ThemeToggle />
          </nav>
        </div>
        <div className="masthead-rule" aria-hidden="true" />
      </div>
    </header>
  );
}
