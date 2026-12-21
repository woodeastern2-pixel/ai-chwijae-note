export default function NoteLoading() {
  return (
    <div className="mx-auto max-w-6xl animate-pulse px-4 py-8 sm:px-6" aria-busy="true" aria-live="polite">
      <div className="h-4 w-40 rounded bg-white/[0.06]" />
      <div className="mt-5 h-12 w-2/3 rounded-xl bg-white/[0.06]" />
      <div className="mt-3 h-4 w-1/2 rounded bg-white/[0.05]" />
      <div className="mt-6 flex gap-2 overflow-hidden">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-12 w-40 shrink-0 rounded-xl border border-line bg-surface/70" />
        ))}
      </div>
      <div className="mt-4 h-10 rounded-xl border border-line bg-surface/70" />
      <div className="mt-6 grid gap-4 lg:grid-cols-12">
        <div className="h-64 rounded-2xl border border-line bg-surface/70 lg:col-span-4" />
        <div className="h-64 rounded-2xl border border-line bg-surface/70 lg:col-span-4" />
        <div className="h-64 rounded-2xl border border-line bg-surface/70 lg:col-span-4" />
        <div className="h-72 rounded-2xl border border-line bg-surface/70 lg:col-span-5" />
        <div className="h-72 rounded-2xl border border-line bg-surface/70 lg:col-span-7" />
      </div>
      <p className="mt-6 text-center text-sm text-fg-muted">이번 주 취재노트와 차트를 만드는 중… (처음 여는 브랜드는 GenRank.com API에서 데이터를 가져옵니다)</p>
    </div>
  );
}
