'use client';

export function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="no-print inline-flex items-center gap-1.5 rounded border-2 border-ink bg-paper px-3 py-1.5 text-sm font-semibold hover:bg-paper-deep"
    >
      <span aria-hidden="true">🖨</span> 인쇄·PDF 저장
    </button>
  );
}
