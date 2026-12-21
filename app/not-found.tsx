import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
      <div className="rounded-2xl border border-line bg-surface/80 p-6 card-glow sm:p-8">
        <p className="bg-gradient-to-r from-cyan-300 to-accent bg-clip-text font-display text-5xl font-extrabold text-transparent">404</p>
        <h1 className="mt-3 font-display text-2xl font-bold text-fg">그 페이지는 노트에 없습니다</h1>
        <p className="mt-2 text-sm leading-relaxed text-fg-soft">주소가 바뀌었거나 없는 페이지입니다. 홈에서 브랜드나 업종을 다시 찾아보세요.</p>
        <div className="mt-5 flex flex-wrap gap-2">
          <Link href="/" className="rounded-xl bg-gradient-to-r from-accent-strong to-accent px-4 py-2 text-sm font-semibold text-white hover:brightness-110">
            AI 취재노트 홈으로
          </Link>
          <Link href="/#industries" className="rounded-xl border border-line bg-white/[0.04] px-4 py-2 text-sm font-medium text-fg-soft hover:border-line-strong hover:text-fg">
            업종별 취재지도 보기
          </Link>
        </div>
      </div>
    </div>
  );
}
