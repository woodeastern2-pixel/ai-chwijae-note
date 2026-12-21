import Link from 'next/link';
import { DEMO_MANIFEST } from '@/lib/demo';
import { surfaceHex } from '@/lib/genrank/labels';

const BRAND_DOTS = ['var(--chart-cyan)', 'var(--chart-indigo)', 'var(--pos)', 'var(--type-social)'];

/** One-click demo buttons: open the bundled weekly snapshot without needing a search or an API key. */
export function DemoChips() {
  return (
    <div className="space-y-3">
      <div>
        <p className="mb-2 font-mono text-[11px] uppercase tracking-[0.16em] text-fg-muted">한 번 눌러 바로 열어 보기 — 브랜드별 노트</p>
        <div className="flex flex-wrap gap-2">
          {DEMO_MANIFEST.brands.map((brand, index) => (
            <Link
              key={brand.id}
              href={`/note/${brand.id}?demo=1`}
              className="group inline-flex items-center gap-2 rounded-full border border-line bg-fill-2 py-1.5 pl-3 pr-1.5 text-[13px] font-semibold text-fg transition-all hover:-translate-y-0.5 hover:border-accent/50 hover:bg-accent/10"
            >
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: BRAND_DOTS[index % BRAND_DOTS.length] }} />
              <span>{brand.name}</span>
              <span className="rounded-full bg-fill-3 px-2 py-0.5 text-[11px] font-medium text-fg-soft group-hover:bg-accent/25 group-hover:text-fg">
                {brand.blurb}
              </span>
            </Link>
          ))}
        </div>
      </div>
      <div>
        <p className="mb-2 font-mono text-[11px] uppercase tracking-[0.16em] text-fg-muted">업종 전체를 먼저 보기 — 업종별 취재지도</p>
        <div className="flex flex-wrap gap-2">
          {DEMO_MANIFEST.industries.map((industry) => (
            <Link
              key={industry.key}
              href={`/industry/${industry.key}?demo=1`}
              className="inline-flex items-center gap-2 rounded-lg border border-line bg-transparent px-3 py-1.5 text-[13px] text-fg-soft transition-colors hover:border-line-strong hover:bg-fill-2 hover:text-fg"
            >
              <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: surfaceHex('serpapi/naver-ai-overview') }} />
              <span className="font-medium">{industry.name}</span>
              <span className="text-[11px] text-fg-muted">{industry.blurb}</span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
