import Link from 'next/link';
import { DEMO_MANIFEST } from '@/lib/demo';

/** One-click demo buttons: open the bundled weekly snapshot without needing a search or an API key. */
export function DemoChips() {
  return (
    <div className="space-y-4">
      <div>
        <p className="mb-2 text-xs font-semibold tracking-widest text-ink-soft">한 번 눌러 바로 열어 보기 — 브랜드별 노트</p>
        <div className="flex flex-wrap gap-2">
          {DEMO_MANIFEST.brands.map((brand) => (
            <Link
              key={brand.id}
              href={`/note/${brand.id}?demo=1`}
              className="group inline-flex items-center gap-2 rounded-full border-2 border-ink bg-white px-3.5 py-2 text-sm font-semibold shadow-[2px_2px_0_0_var(--color-ink)] transition-all hover:-translate-y-0.5 hover:bg-highlight"
            >
              <span>{brand.name}</span>
              <span className="rounded-full bg-ink px-2 py-0.5 text-[11px] font-medium text-paper">{brand.blurb}</span>
            </Link>
          ))}
        </div>
      </div>
      <div>
        <p className="mb-2 text-xs font-semibold tracking-widest text-ink-soft">업종 전체를 먼저 보기 — 업종별 취재지도</p>
        <div className="flex flex-wrap gap-2">
          {DEMO_MANIFEST.industries.map((industry) => (
            <Link
              key={industry.key}
              href={`/industry/${industry.key}?demo=1`}
              className="inline-flex items-center gap-2 rounded-md border border-ink/60 bg-paper px-3 py-1.5 text-sm hover:border-ink hover:bg-paper-deep"
            >
              <span className="font-medium">{industry.name}</span>
              <span className="text-[11px] text-ink-soft">{industry.blurb}</span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
