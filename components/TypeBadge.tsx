import { SOURCE_TYPE_BADGE, typeLabel } from '@/lib/genrank/labels';

export function TypeBadge({ type, className = '' }: { type: string; className?: string }) {
  const cls = SOURCE_TYPE_BADGE[type] ?? 'bg-type-other-soft text-type-other border-type-other-line';
  return (
    <span className={`inline-flex shrink-0 items-center rounded-md border px-1.5 py-0.5 text-[11px] font-medium leading-none ${cls} ${className}`}>
      {typeLabel(type)}
    </span>
  );
}
