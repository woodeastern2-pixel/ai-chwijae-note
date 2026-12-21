'use client';

import Link from 'next/link';

export function RouteErrorView({ title, detail, digest, reset }: { title: string; detail: string; digest?: string; reset: () => void }) {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
      <div className="rounded-2xl border border-line bg-surface/80 p-6 card-glow sm:p-8">
        <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-neg">UNEXPECTED ERROR</p>
        <h1 className="mt-2 font-display text-2xl font-bold leading-snug text-fg">{title}</h1>
        <p className="mt-2 text-sm leading-relaxed text-fg-soft">{detail}</p>
        {digest ? <p className="mt-2 font-mono text-xs text-fg-muted">오류 코드: {digest}</p> : null}
        <div className="mt-5 flex flex-wrap gap-2">
          <button type="button" onClick={reset} className="rounded-xl bg-gradient-to-r from-accent-strong to-accent px-4 py-2 text-sm font-semibold text-white hover:brightness-110">
            다시 시도
          </button>
          <Link href="/" className="rounded-xl border border-line bg-white/[0.04] px-4 py-2 text-sm font-medium text-fg-soft hover:border-line-strong hover:text-fg">
            AI 취재노트 홈으로
          </Link>
        </div>
      </div>
    </div>
  );
}
