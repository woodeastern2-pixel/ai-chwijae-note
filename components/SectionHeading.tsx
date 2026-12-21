interface SectionHeadingProps {
  index: string;
  eyebrow?: string;
  title: string;
  lead?: string;
  id?: string;
}

export function SectionHeading({ index, eyebrow, title, lead, id }: SectionHeadingProps) {
  return (
    <div id={id} className="scroll-mt-24">
      <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em] text-fg-muted">
        <span className="grid h-6 min-w-6 place-items-center rounded-md bg-gradient-to-br from-accent-strong to-accent px-1.5 text-[11px] font-semibold text-white">{index}</span>
        {eyebrow ? <span>{eyebrow}</span> : null}
      </div>
      <h2 className="mt-2 font-display text-xl font-bold leading-snug tracking-tight text-fg sm:text-2xl">{title}</h2>
      {lead ? <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-fg-soft">{lead}</p> : null}
    </div>
  );
}
