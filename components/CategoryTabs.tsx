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
      <span className="mr-1 text-[11px] font-bold tracking-widest text-ink-soft">업종</span>
      {categories.map((category) => {
        const active = category.key === currentKey;
        const href = `/note/${encodeURIComponent(entityId)}?category=${encodeURIComponent(category.key)}${demo ? '&demo=1' : ''}`;
        return (
          <Link
            key={category.key}
            href={href}
            className={`inline-flex items-center gap-1.5 rounded-full border-2 px-3 py-1 text-sm ${
              active ? 'border-ink bg-ink font-semibold text-paper' : 'border-ink/30 bg-white hover:border-ink'
            }`}
          >
            <span>{category.name}</span>
            <span className={`tnum text-[11px] ${active ? 'text-paper/80' : 'text-ink-soft'}`}>{category.rank}위</span>
          </Link>
        );
      })}
    </div>
  );
}
