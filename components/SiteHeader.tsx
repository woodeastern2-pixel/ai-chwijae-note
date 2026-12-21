import Link from 'next/link';

export function SiteHeader() {
  return (
    <header className="no-print sticky top-0 z-40 border-b-2 border-ink bg-paper/95 backdrop-blur supports-[backdrop-filter]:bg-paper/85">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
        <Link href="/" className="group flex items-center gap-2.5">
          <span className="grid h-9 w-9 shrink-0 -rotate-2 place-items-center rounded-[4px] bg-ink font-serif text-lg font-bold text-paper transition-transform group-hover:rotate-0">
            취
          </span>
          <span className="leading-tight">
            <span className="block font-serif text-lg font-bold tracking-tight">AI 취재노트</span>
            <span className="hidden text-[11px] tracking-wide text-ink-soft sm:block">GenRank.com 데이터로 읽는 AI 추천의 근거</span>
          </span>
        </Link>
        <nav className="flex items-center gap-0.5 text-sm sm:gap-1">
          <Link href="/#industries" className="rounded px-2 py-1.5 text-ink-soft hover:bg-paper-deep hover:text-ink">
            업종별 지도
          </Link>
          <Link href="/#how" className="hidden rounded px-2 py-1.5 text-ink-soft hover:bg-paper-deep hover:text-ink md:inline">
            읽는 법
          </Link>
          <a
            href="https://www.genrank.com/ko-kr"
            target="_blank"
            rel="noopener noreferrer"
            className="rounded px-2 py-1.5 font-medium underline decoration-ink/30 underline-offset-4 hover:bg-paper-deep hover:decoration-ink"
          >
            GenRank.com ↗
          </a>
        </nav>
      </div>
    </header>
  );
}
