import Link from 'next/link';
import { ThemeToggle } from '@/components/ThemeToggle';

export function SiteHeader() {
  return (
    <header className="no-print sticky top-0 z-40 border-b border-line bg-canvas/80 backdrop-blur-xl">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-4 sm:gap-3 sm:px-6">
        <Link href="/" className="group flex min-w-0 items-center gap-2.5">
          <span className="elev-logo grid h-8 w-8 shrink-0 place-items-center rounded-[10px] bg-gradient-to-br from-accent-strong via-accent to-data transition-transform group-hover:scale-105">
            <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
              <path d="M4 16 L9 10.5 L13 13 L18 6.5 L21 9" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="18" cy="6.5" r="2" style={{ fill: 'var(--data)' }} />
            </svg>
          </span>
          <span className="leading-tight">
            <span className="block font-display text-[16px] font-bold tracking-tight text-fg">AI 취재노트</span>
            <span className="hidden text-[11px] tracking-wide text-fg-muted sm:block">AI 검색 가시성 대시보드 · 출처: GenRank.com</span>
          </span>
        </Link>
        <nav className="flex shrink-0 items-center gap-0.5 text-[13px] sm:gap-1">
          <Link href="/#industries" className="rounded-lg px-2 py-1.5 text-fg-soft transition-colors hover:bg-fill-2 hover:text-fg sm:px-2.5">
            업종별 지도
          </Link>
          <Link href="/#how" className="hidden rounded-lg px-2.5 py-1.5 text-fg-soft transition-colors hover:bg-fill-2 hover:text-fg md:inline">
            읽는 법
          </Link>
          <a
            href="https://www.genrank.com/ko-kr"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="GenRank.com 새 창에서 열기"
            className="rounded-lg px-2 py-1.5 font-medium text-fg-soft transition-colors hover:bg-fill-2 hover:text-fg sm:px-2.5"
          >
            <span className="hidden sm:inline">GenRank.com</span>
            <span className="sm:hidden">GenRank</span> ↗
          </a>
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}
