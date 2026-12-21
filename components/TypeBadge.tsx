import { SOURCE_TYPE_BADGE, typeLabel } from '@/lib/genrank/labels';

export function TypeBadge({ type, className = '' }: { type: string; className?: string }) {
  const cls = SOURCE_TYPE_BADGE[type] ?? 'bg-stone-200 text-stone-800 border-stone-300';
  return (
    <span className={`inline-flex shrink-0 items-center rounded border px-1.5 py-0.5 text-[11px] font-medium leading-none ${cls} ${className}`}>
      {typeLabel(type)}
    </span>
  );
}
