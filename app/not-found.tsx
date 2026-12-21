import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
      <div className="rounded-lg border-2 border-ink bg-white p-6 shadow-[5px_5px_0_0_var(--color-ink)]">
        <p className="font-serif text-5xl font-black text-stamp">404</p>
        <h1 className="mt-3 font-serif text-2xl font-bold">그 페이지는 노트에 없습니다</h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-soft">
          주소가 바뀌었거나 없는 페이지입니다. 홈에서 브랜드나 업종을 다시 찾아보세요.
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          <Link href="/" className="rounded border-2 border-ink bg-ink px-4 py-2 text-sm font-bold text-paper hover:bg-stamp">
            AI 취재노트 홈으로
          </Link>
          <Link href="/#industries" className="rounded border-2 border-ink bg-paper px-4 py-2 text-sm font-semibold hover:bg-paper-deep">
            업종별 취재지도 보기
          </Link>
        </div>
      </div>
    </div>
  );
}
