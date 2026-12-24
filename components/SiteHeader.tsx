import Link from 'next/link';
import { ThemeToggle } from '@/components/ThemeToggle';
import { SearchBox } from '@/components/SearchBox';

/**
 * v6.1 얇은 상단 헤더 한 줄 — 로고 · 컴팩트 검색 · 라이트/다크 스위치만.
 * 업종 취재지도 · 편집국 소개 · GenRank.com · 에디션 정보는 푸터와 홈의 접힌 지면 안내로 옮겼다.
 */
export function SiteHeader() {
  return (
    <header className="no-print sticky top-0 z-40 border-b-2 border-line-strong bg-canvas/95">
      <div className="mx-auto flex h-12 max-w-6xl items-center gap-2 px-3 sm:gap-4 sm:px-6">
        <Link
          href="/"
          className="shrink-0 whitespace-nowrap font-display text-[19px] font-black leading-none tracking-tight text-fg sm:text-[22px]"
        >
          AI 취재노트
        </Link>
        <div className="ml-auto min-w-0 flex-1 sm:max-w-[19rem]">
          <SearchBox compact />
        </div>
        <ThemeToggle />
      </div>
    </header>
  );
}
