'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  NOTEBOOK_KEY,
  NOTEBOOK_SYNC_EVENT,
  daysToNextEdition,
  issueLabel,
  nextEditionDate,
  parseNotebook,
  progressOf,
  recentBrands,
  type NotebookState,
} from '@/lib/report/notebook';
import { dotDate } from '@/lib/report/format';

/**
 * 홈 상단 「내 취재수첩」 바 — 최근 열람 브랜드 · 주간 마감 체크 진행률 · 다음 에디션 발행 D-N.
 * 브랜드 데이터는 브라우저 localStorage(키: ai-chwijae-note:notebook:v1)에만 저장된다(서버 전송 없음).
 */
export function NotebookBar({ weekStart }: { weekStart: string }) {
  const [state, setState] = useState<NotebookState | null>(null);

  useEffect(() => {
    const load = () => {
      try {
        setState(parseNotebook(window.localStorage.getItem(NOTEBOOK_KEY)));
      } catch {
        setState(parseNotebook(null));
      }
    };
    load();
    window.addEventListener('storage', load);
    window.addEventListener(NOTEBOOK_SYNC_EVENT, load);
    window.addEventListener('focus', load);
    return () => {
      window.removeEventListener('storage', load);
      window.removeEventListener(NOTEBOOK_SYNC_EVENT, load);
      window.removeEventListener('focus', load);
    };
  }, []);

  const days = daysToNextEdition(weekStart);
  const nextDate = nextEditionDate(weekStart);
  const recent = state ? recentBrands(state, 3) : [];

  return (
    <section aria-label="내 취재수첩" className="border-b border-line bg-surface">
      <div className="mx-auto flex max-w-3xl flex-wrap items-center gap-x-4 gap-y-1.5 px-4 py-2.5 text-[12px] sm:px-6">
        <span className="font-display text-[15px] font-black tracking-tight text-fg">내 취재수첩</span>

        {state === null ? (
          <span className="text-fg-muted">수첩을 펼치는 중…</span>
        ) : recent.length === 0 ? (
          <span className="text-fg-soft">
            아직 기록이 없다 —{' '}
            <Link href="/note/42b4fe17-bb5f-47cf-b74a-ddcb6737f80f?demo=1" className="font-semibold text-accent underline decoration-accent/50 underline-offset-4 hover:decoration-accent">
              유디치과 1면 기사로 바로 시작 →
            </Link>
          </span>
        ) : (
          <ul className="flex min-w-0 flex-wrap items-center gap-1.5">
            {recent.map((b) => {
              const p = progressOf(b.checklist);
              return (
                <li key={b.id}>
                  <Link
                    href={`/note/${encodeURIComponent(b.id)}`}
                    className="inline-flex items-center gap-1.5 rounded-sm border border-line bg-canvas px-2 py-1 text-fg transition-colors hover:border-line-strong"
                  >
                    <span className="font-semibold">{b.name}</span>
                    <span className="tnum font-mono text-[10.5px] text-fg-muted">
                      {issueLabel(b.snapshot.weekStart)} · {b.snapshot.rank !== null ? `${b.snapshot.rank}위` : '순위 밖'}
                      {p.total > 0 ? ` · 마감 ${p.done}/${p.total}` : p.percent === 0 ? ` · 언급 ${b.snapshot.mentions4w}/${b.snapshot.trials4w}회` : ''}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}

        <span className="ml-auto shrink-0 font-mono text-[11px] text-fg-muted">
          다음 에디션 <span className="tnum text-fg-soft">{dotDate(nextDate)}</span> 발행 ·{' '}
          <strong className="tnum bg-accent px-1 py-0.5 font-bold text-canvas">D-{days}</strong>
        </span>
      </div>
    </section>
  );
}
