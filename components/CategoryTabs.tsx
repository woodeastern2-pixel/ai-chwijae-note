import Link from 'next/link';
import type { NoteCategory } from '@/lib/report/buildNote';

interface CategoryTabsProps {
  entityId: string;
  categories: NoteCategory[];
  currentKey: string | null;
  demo?: boolean;
}

export function CategoryTabs({ entityId, categories, currentKey, demo = false }: CategoryTabsProps) {
  if (categories.length <= 1) return null;
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="mr-1 font-mono text-[11px] uppercase tracking-widest text-fg-muted">업종</span>
      {categories.map((category) => {
        const active = category.key === currentKey;
        const href = `/note/${encodeURIComponent(entityId)}?category=${encodeURIComponent(category.key)}${demo ? '&demo=1' : ''}`;
        return (
          <Link
            key={category.key}
            href={href}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[13px] transition-colors ${
              active
                ? 'border-transparent bg-fg font-semibold text-canvas'
                : 'border-line bg-white/[0.04] text-fg-soft hover:border-line-strong hover:text-fg'
            }`}
          >
            <span>{category.name}</span>
            <span className={`tnum text-[11px] ${active ? 'text-canvas/70' : 'text-fg-muted'}`}>{category.rank}위</span>
          </Link>
        );
      })}
    </div>
  );
}
