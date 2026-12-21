interface SectionHeadingProps {
  index: string;
  eyebrow?: string;
  title: string;
  lead?: string;
  id?: string;
}

export function SectionHeading({ index, eyebrow, title, lead, id }: SectionHeadingProps) {
  return (
    <div id={id} className="scroll-mt-20 border-b-2 border-ink pb-3">
      <div className="flex items-center gap-2 text-xs font-semibold tracking-widest text-ink-soft">
        <span className="grid h-6 w-6 place-items-center rounded-full bg-ink font-serif text-[13px] font-bold text-paper">{index}</span>
        {eyebrow ? <span>{eyebrow}</span> : null}
      </div>
      <h2 className="mt-2 font-serif text-2xl font-bold leading-snug tracking-tight sm:text-[28px]">{title}</h2>
      {lead ? <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-ink-soft sm:text-[15px]">{lead}</p> : null}
    </div>
  );
}
