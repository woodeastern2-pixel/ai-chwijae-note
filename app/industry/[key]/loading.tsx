export default function IndustryLoading() {
  return (
    <div className="mx-auto max-w-6xl animate-pulse px-4 py-8 sm:px-6" aria-busy="true" aria-live="polite">
      <div className="h-4 w-48 rounded bg-white/[0.06]" />
      <div className="mt-5 h-12 w-1/2 rounded-xl bg-white/[0.06]" />
      <div className="mt-3 h-4 w-2/3 rounded bg-white/[0.05]" />
      <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-20 rounded-xl border border-line bg-surface/70" />
        ))}
      </div>
      <div className="mt-6 h-10 rounded-xl border border-line bg-surface/70" />
      <div className="mt-6 space-y-2">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="h-12 rounded-xl border border-line bg-surface/70" />
        ))}
      </div>
      <p className="mt-6 text-center text-sm text-fg-muted">업종 취재지도를 펼치는 중…</p>
    </div>
  );
}
