import { SOURCE_TYPE_BADGE, typeLabel } from '@/lib/genrank/labels';

export function TypeBadge({ type, className = '' }: { type: string; className?: string }) {
  const cls = SOURCE_TYPE_BADGE[type] ?? 'bg-slate-400/10 text-slate-300 border-slate-400/30';
  return (
    <span className={`inline-flex shrink-0 items-center rounded-md border px-1.5 py-0.5 text-[11px] font-medium leading-none ${cls} ${className}`}>
      {typeLabel(type)}
    </span>
  );
}
