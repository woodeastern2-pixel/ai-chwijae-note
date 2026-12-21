import Link from 'next/link';

export function SiteHeader() {
  return (
    <header className="no-print sticky top-0 z-40 border-b border-line bg-canvas/75 backdrop-blur-xl">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link href="/" className="group flex items-center gap-2.5">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-[10px] bg-gradient-to-br from-accent-strong via-accent to-data shadow-[0_0_22px_rgba(99,102,241,0.45)] transition-transform group-hover:scale-105">
            <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
              <path d="M4 16 L9 10.5 L13 13 L18 6.5 L21 9" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="18" cy="6.5" r="2" fill="#22d3ee" />
            </svg>
          </span>
          <span className="leading-tight">
            <span className="block font-display text-[16px] font-bold tracking-tight text-fg">AI 취재노트</span>
            <span className="hidden text-[11px] tracking-wide text-fg-muted sm:block">AI 검색 가시성 대시보드 · 출처: GenRank.com</span>
          </span>
        </Link>
        <nav className="flex items-center gap-0.5 text-[13px] sm:gap-1">
          <Link href="/#industries" className="rounded-lg px-2.5 py-1.5 text-fg-soft transition-colors hover:bg-white/[0.06] hover:text-fg">
            업종별 지도
          </Link>
          <Link href="/#how" className="hidden rounded-lg px-2.5 py-1.5 text-fg-soft transition-colors hover:bg-white/[0.06] hover:text-fg md:inline">
            읽는 법
          </Link>
          <a
            href="https://www.genrank.com/ko-kr"
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-lg px-2.5 py-1.5 font-medium text-fg-soft transition-colors hover:bg-white/[0.06] hover:text-fg"
          >
            GenRank.com ↗
          </a>
        </nav>
      </div>
    </header>
  );
}
