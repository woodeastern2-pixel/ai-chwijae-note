import type { ActionCard } from '@/lib/report/rules';

interface ActionCardsProps {
  actions: ActionCard[];
}

/** "이번 주 고칠 페이지 3장" — observed fact and recommended action are visually separated. */
export function ActionCards({ actions }: ActionCardsProps) {
  if (actions.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-ink/40 bg-white/70 px-4 py-5 text-sm text-ink-soft">
        이 업종의 이번 주 데이터가 부족해 행동 카드를 만들지 못했습니다. 잠시 후 다시 열어 보세요.
      </p>
    );
  }
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      {actions.map((card, index) => (
        <article
          key={card.id}
          className="print-break-avoid flex flex-col rounded-lg border-2 border-ink bg-white p-4 shadow-[5px_5px_0_0_var(--color-ink)]"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-serif text-4xl font-black leading-none text-stamp">0{index + 1}</span>
            <span className="rounded-full border border-ink bg-paper px-2.5 py-1 text-[11px] font-bold tracking-wide">{card.badge}</span>
          </div>
          <h3 className="mt-3 font-serif text-xl font-bold leading-snug">{card.title}</h3>

          <div className="mt-3 rounded border-l-4 border-ink bg-paper px-3 py-2.5">
            <p className="text-[10px] font-bold tracking-[0.16em] text-ink-soft">관찰 · OBSERVED</p>
            <ul className="mt-1 space-y-1">
              {card.observation.map((line, i) => (
                <li key={i} className="text-[13px] leading-relaxed">
                  {line}
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-2.5 flex-1 rounded border-l-4 border-accent bg-accent/[0.06] px-3 py-2.5">
            <p className="text-[10px] font-bold tracking-[0.16em] text-accent">추천 행동 · THIS WEEK</p>
            <p className="mt-1 text-sm font-semibold leading-relaxed">{card.action}</p>
            {card.actionDetail && card.actionDetail.length > 0 ? (
              <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs leading-relaxed text-ink-soft">
                {card.actionDetail.map((detail, i) => (
                  <li key={i}>{detail}</li>
                ))}
              </ul>
            ) : null}
          </div>

          <div className="mt-3 space-y-1.5 border-t border-dashed border-stone-300 pt-2 text-[11px] leading-relaxed text-ink-soft">
            <p className="break-words">{card.evidence}</p>
            {card.links && card.links.length > 0 ? (
              <p className="flex flex-wrap gap-x-3 gap-y-1">
                {card.links.map((link) => {
                  let href: string | null = null;
                  try {
                    const parsed = new URL(link.url);
                    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') href = parsed.toString();
                  } catch {
                    href = null;
                  }
                  return href ? (
                    <a key={link.url} href={href} target="_blank" rel="noopener noreferrer nofollow" className="font-semibold text-ink underline underline-offset-2">
                      {link.label} ↗
                    </a>
                  ) : null;
                })}
              </p>
            ) : null}
          </div>
        </article>
      ))}
    </div>
  );
}
