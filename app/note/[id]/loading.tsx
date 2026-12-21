export default function NoteLoading() {
  return (
    <div className="mx-auto max-w-4xl animate-pulse px-4 py-8 sm:px-6" aria-busy="true" aria-live="polite">
      <div className="h-4 w-40 rounded bg-paper-deep" />
      <div className="mt-4 h-12 w-2/3 rounded bg-paper-deep" />
      <div className="mt-3 h-4 w-1/2 rounded bg-paper-deep" />
      <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-20 rounded-lg border-2 border-ink/15 bg-white/70" />
        ))}
      </div>
      <div className="mt-4 h-9 rounded bg-ink/15" />
      <div className="mt-8 space-y-3">
        <div className="h-6 w-1/2 rounded bg-paper-deep" />
        <div className="grid gap-3 sm:grid-cols-2">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-24 rounded-lg border border-ink/15 bg-white/70" />
          ))}
        </div>
      </div>
      <p className="mt-6 text-center text-sm text-ink-soft">이번 주 취재노트를 엮는 중… (처음 여는 브랜드는 GenRank.com API에서 데이터를 가져옵니다)</p>
    </div>
  );
}
