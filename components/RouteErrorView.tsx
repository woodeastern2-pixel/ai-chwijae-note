'use client';

import Link from 'next/link';

export function RouteErrorView({ title, detail, digest, reset }: { title: string; detail: string; digest?: string; reset: () => void }) {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
      <div className="rounded-lg border-2 border-ink bg-white p-6 shadow-[5px_5px_0_0_var(--color-ink)]">
        <p className="text-xs font-bold tracking-widest text-stamp">UNEXPECTED ERROR</p>
        <h1 className="mt-2 font-serif text-2xl font-bold leading-snug">{title}</h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-soft">{detail}</p>
        {digest ? <p className="mt-2 text-xs text-ink-soft">오류 코드: {digest}</p> : null}
        <div className="mt-5 flex flex-wrap gap-2">
          <button type="button" onClick={reset} className="rounded border-2 border-ink bg-ink px-4 py-2 text-sm font-bold text-paper hover:bg-stamp">
            다시 시도
          </button>
          <Link href="/" className="rounded border-2 border-ink bg-paper px-4 py-2 text-sm font-semibold hover:bg-paper-deep">
            AI 취재노트 홈으로
          </Link>
        </div>
      </div>
    </div>
  );
}
