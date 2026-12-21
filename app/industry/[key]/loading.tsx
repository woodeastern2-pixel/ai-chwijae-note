export default function IndustryLoading() {
  return (
    <div className="mx-auto max-w-4xl animate-pulse px-4 py-8 sm:px-6" aria-busy="true" aria-live="polite">
      <div className="h-4 w-48 rounded bg-paper-deep" />
      <div className="mt-4 h-12 w-1/2 rounded bg-paper-deep" />
      <div className="mt-3 h-4 w-2/3 rounded bg-paper-deep" />
      <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-20 rounded-lg border-2 border-ink/15 bg-white/70" />
        ))}
      </div>
      <div className="mt-4 h-9 rounded bg-ink/15" />
      <div className="mt-8 space-y-2">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="h-10 rounded border border-ink/15 bg-white/70" />
        ))}
      </div>
      <p className="mt-6 text-center text-sm text-ink-soft">업종 취재지도를 펼치는 중…</p>
    </div>
  );
}
