'use client';

import { useEffect, useState, type CSSProperties } from 'react';
import Link from 'next/link';
import { SearchBox } from '@/components/SearchBox';
import { DraftText, PenCircleOverlay, PenIcon } from '@/components/redpen/PenMarks';
import {
  NOTEBOOK_KEY,
  NOTEBOOK_SYNC_EVENT,
  parseNotebook,
  saveChecklistItem,
  serializeNotebook,
} from '@/lib/report/notebook';
import {
  redpenChecklistItem,
  redpenItemId,
  splitExcerpt,
  type PenTone,
  type RedPenBrand,
  type RedPenSheet,
  type RedPenSurfaceLine,
} from '@/lib/report/redpen';
import { dotDate, formatNumber, formatScore, josa, weekLabel } from '@/lib/report/format';

type Mode = 'original' | 'redpen' | 'draft';

const MODES: { id: Mode; no: string; label: string; sub: string }[] = [
  { id: 'original', no: '①', label: '원본 응답', sub: 'AI가 실제로 쓴 글' },
  { id: 'redpen', no: '②', label: '빨간펜 첨삭', sub: '틀린 곳·빠진 곳' },
  { id: 'draft', no: '③', label: '고친 후 초안', sub: '홈페이지에 붙여넣기' },
];

const MEMO_BORDER: Record<PenTone, string> = {
  pos: 'border-pos-line',
  neg: 'border-accent',
  warn: 'border-warn-line',
  data: 'border-data-line',
};

interface RedPenDeskProps {
  brands: RedPenBrand[];
  weekStart: string;
  methodologyVersion: string;
  nextEdition?: { version: string; effective_from: string } | null;
  /** home = 브랜드 퀵 탭 + 검색 마스트헤드 포함 · note = 브랜드 상세 페이지 안에 삽입 */
  variant?: 'home' | 'note';
  initialBrandId?: string;
  initialQuestionSlug?: string;
  initialMode?: Mode;
}

function LineRow({ line, redpen, index }: { line: RedPenSurfaceLine; redpen: boolean; index: number }) {
  const delay = 160 + index * 110;
  const hit = redpen && line.excerpt && line.targetName ? splitExcerpt(line.excerpt, [line.targetName]) : null;
  const statsOnly = line.status === 'stats' || line.status === 'none';
  const rate = line.trials4w > 0 ? Math.round((line.mentions4w / line.trials4w) * 100) : 0;

  return (
    <li className="grid gap-x-4 px-4 py-3 sm:grid-cols-[minmax(0,1fr)_12.5rem] sm:px-6">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="grid h-5 min-w-5 place-items-center border border-line-strong px-1 font-mono text-[10.5px] font-bold leading-none text-fg">
            {line.glyph}
          </span>
          <span className="font-display text-[15px] font-bold leading-none text-fg">{line.aiName}</span>
          <span className="tnum font-mono text-[11px] text-fg-muted">
            4주 {line.mentions4w}/{line.trials4w}회
          </span>
          {!redpen ? (
            <span className="ml-auto font-mono text-[11px] font-semibold text-fg-soft">
              {line.mentionsUs
                ? `불렀다${line.usRank ? ` · ${line.usRank}위` : ''}`
                : line.status === 'ok'
                  ? '빼먹음'
                  : line.status === 'stats'
                    ? `4주 ${line.mentions4w}회`
                    : '응답 없음'}
            </span>
          ) : null}
        </div>

        {!statsOnly ? (
          line.excerpt ? (
            <p className="mt-1.5 break-keep text-[14px] leading-[1.75] text-fg-soft">
              {hit ? (
                <>
                  {hit.before}
                  <span className="pen-circled">
                    {hit.hit}
                    <PenCircleOverlay delay={delay} />
                  </span>
                  {hit.after}
                </>
              ) : (
                line.excerpt
              )}
              {line.excerptTruncated ? ' …' : ''}
            </p>
          ) : (
            <p className="mt-1.5 text-[13px] text-fg-muted">응답 원문이 기록되지 않았습니다.</p>
          )
        ) : (
          <div className="mt-2 flex items-center gap-2.5">
            <div className="h-2 w-[11.5rem] overflow-hidden bg-fill-2">
              <div className="h-full bg-data" style={{ width: `${rate}%` }} />
            </div>
            <span className="tnum text-[12px] text-fg-soft">
              {line.mentions4w}/{line.trials4w}회 ({rate}%)
            </span>
          </div>
        )}

        {!statsOnly ? (
          <>
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <span className="mr-0.5 font-mono text-[10.5px] uppercase tracking-wider text-fg-muted">부른 브랜드</span>
              {line.entities.slice(0, 4).map((e) => (
                <span
                  key={`${e.name}-${e.rank}`}
                  className={`inline-flex items-center gap-1 border px-1.5 py-0.5 text-[11.5px] leading-tight ${
                    e.isUs ? 'border-line-strong bg-fg font-semibold text-canvas' : 'border-line bg-canvas text-fg-soft'
                  }`}
                >
                  {e.name}
                  {e.rank > 0 ? <span className="tnum font-mono text-[10.5px] opacity-80">{e.rank}위</span> : null}
                </span>
              ))}
              {line.entities.length > 4 ? <span className="text-[11px] text-fg-muted">+{line.entities.length - 4}곳</span> : null}
              {line.entities.length === 0 ? <span className="text-[11.5px] text-fg-muted">없음 — 브랜드 이름 없는 답변</span> : null}
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              <span className="mr-0.5 font-mono text-[10.5px] uppercase tracking-wider text-fg-muted">인용</span>
              {line.citations.slice(0, 5).map((c) => (
                <span key={c.domain} className="border border-line bg-canvas px-1.5 py-0.5 text-[11px] leading-tight text-fg-soft">
                  {c.domain}
                  {c.count > 1 ? <span className="tnum ml-1 text-fg-muted">×{c.count}</span> : null}
                </span>
              ))}
              {line.citations.length === 0 ? <span className="text-[11.5px] text-fg-muted">인용 없음</span> : null}
              {line.citations.length > 5 ? <span className="text-[11px] text-fg-muted">+{line.citations.length - 5}곳</span> : null}
            </div>
          </>
        ) : null}
      </div>

      {/* 여백 주석 칼럼 — 빨간펜 모드에서만 */}
      {redpen && line.mark ? (
        <aside
          className={`pen-note mt-2 border-l-2 pl-3 sm:mt-0 sm:pl-4 ${MEMO_BORDER[line.mark.tone]}`}
          style={{ '--pen-delay': `${delay}ms` } as CSSProperties}
        >
          <div className="flex items-start gap-2">
            <PenIcon kind={line.mark.kind} delay={delay} size={18} />
            <div className="min-w-0">
              <p className="font-display text-[13.5px] font-bold leading-snug text-fg">{line.mark.label}</p>
              <p className="mt-1 text-[11.5px] leading-relaxed text-fg-soft">{line.mark.note}</p>
            </div>
          </div>
        </aside>
      ) : (
        <div className="hidden sm:block" />
      )}
    </li>
  );
}

function SheetBody({ sheet, mode, onCopy, onSave, copied, saved, brandId, showDeskLink }: {
  sheet: RedPenSheet;
  mode: Mode;
  onCopy: () => void;
  onSave: () => void;
  copied: boolean;
  saved: boolean;
  brandId: string;
  showDeskLink: boolean;
}) {
  if (mode === 'draft') {
    return (
      <div className="border-t border-line bg-surface px-4 py-5 sm:px-6">
        <div className="grid gap-5 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="min-w-0">
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-accent">{sheet.draft.heading}</p>
            <div className="mt-2 border border-line-strong bg-canvas p-4">
              <p className="break-keep font-display text-[16px] font-bold leading-snug text-fg">Q. {sheet.draft.q}</p>
              <p className="mt-2 break-keep text-[14px] leading-[1.85] text-fg-soft">
                A. <DraftText text={sheet.draft.a} />
              </p>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onCopy}
                aria-label="초안 문장 복사"
                className="rounded-sm bg-fg px-3.5 py-2 text-[13px] font-semibold text-canvas transition-colors hover:bg-accent-strong"
              >
                {copied ? '복사됨 — 붙여넣으세요' : '문장 복사'}
              </button>
              <button
                type="button"
                onClick={onSave}
                aria-label="교정수첩에 저장"
                aria-pressed={saved}
                className={`rounded-sm border px-3.5 py-2 text-[13px] font-semibold transition-colors ${
                  saved ? 'border-accent bg-accent-soft text-accent' : 'border-accent text-accent hover:bg-accent-soft'
                }`}
              >
                {saved ? '교정수첩에 저장됨' : '교정수첩에 저장'}
              </button>
              {saved ? (
                <span className="text-[11.5px] text-fg-muted">
                  {showDeskLink ? (
                    <Link href={`/note/${encodeURIComponent(brandId)}?demo=1`} className="font-semibold text-accent underline decoration-accent/40 underline-offset-4">
                      교정지 탭 마감표에서 보기 →
                    </Link>
                  ) : (
                    '교정지 탭 마감표에 추가되었습니다'
                  )}
                </span>
              ) : (
                <span className="text-[11.5px] text-fg-muted">브라우저 localStorage에만 저장됩니다</span>
              )}
            </div>
            <p className="mt-2 text-[11.5px] leading-relaxed text-fg-muted">{sheet.draft.caution}</p>
          </div>
          <div className="min-w-0 border-t border-line pt-4 lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0">
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-fg-muted">왜 이 문장인가 · 근거</p>
            <ul className="mt-2 space-y-1.5">
              {sheet.draft.basis.map((b) => (
                <li key={b} className="flex gap-2 text-[12.5px] leading-relaxed text-fg-soft">
                  <span className="mt-[0.48rem] h-1 w-1 shrink-0 bg-accent" aria-hidden="true" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-[11.5px] leading-relaxed text-fg-muted">
              초안은 관찰(GenRank.com 응답 사실)에서 출발한 가설입니다. 확인되지 않은 수치·후기는 넣지 않습니다.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const redpen = mode === 'redpen';
  return (
    <div className="border-t border-line">
      {sheet.source === 'stats' ? (
        <p className="border-b border-line bg-surface-2/60 px-4 py-2 text-[12px] leading-relaxed text-fg-soft sm:px-6">
          이 질문은 이번 주 응답 원문이 노트에 실려 있지 않아 <strong className="text-fg">최근 4주 언급 통계</strong>로 첨삭합니다.
        </p>
      ) : null}

      {redpen ? (
        <div className="grid gap-2.5 border-b border-line bg-surface-2/50 px-4 py-3 sm:grid-cols-2 sm:px-6">
          {sheet.marks.map((m, i) => (
            <div
              key={m.id}
              className="pen-note flex items-start gap-2.5"
              style={{ '--pen-delay': `${i * 90}ms` } as CSSProperties}
            >
              <PenIcon kind={m.kind} delay={i * 90} size={20} />
              <div className="min-w-0">
                <p className="break-keep font-display text-[14px] font-bold leading-snug text-fg">{m.label}</p>
                <p className="mt-0.5 break-keep text-[12px] leading-relaxed text-fg-soft">{m.note}</p>
              </div>
            </div>
          ))}
        </div>
      ) : null}

      <ol className="manuscript-paper divide-y divide-line/70">
        {sheet.lines.map((line, i) => (
          <LineRow key={line.modelId} line={line} redpen={redpen} index={i} />
        ))}
      </ol>
    </div>
  );
}

export function RedPenDesk({
  brands,
  weekStart,
  methodologyVersion,
  nextEdition = null,
  variant = 'home',
  initialBrandId,
  initialQuestionSlug,
  initialMode,
}: RedPenDeskProps) {
  const [brandId, setBrandId] = useState<string>(() => {
    if (initialBrandId && brands.some((b) => b.id === initialBrandId)) return initialBrandId;
    return brands[0]?.id ?? '';
  });
  const brand = brands.find((b) => b.id === brandId) ?? brands[0];

  const [questionByBrand, setQuestionByBrand] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      brands.map((b) => [
        b.id,
        b.id === initialBrandId && initialQuestionSlug && b.sheets.some((s) => s.questionSlug === initialQuestionSlug)
          ? initialQuestionSlug
          : b.defaultQuestionSlug,
      ]),
    ),
  );
  const [mode, setMode] = useState<Mode>(initialMode ?? 'redpen');
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState(false);

  const sheet =
    brand.sheets.find((s) => s.questionSlug === questionByBrand[brand.id]) ?? brand.sheets[0] ?? null;

  // 질문·브랜드가 바뀌면 복사/저장 표시를 초기화하고, 이미 저장된 초안인지 localStorage 에서 확인한다.
  const itemKey = sheet ? `${brand.id}|${sheet.questionSlug}` : '';
  useEffect(() => {
    setCopied(false);
    if (!sheet) {
      setSaved(false);
      return;
    }
    try {
      const state = parseNotebook(window.localStorage.getItem(NOTEBOOK_KEY));
      const has = Boolean(state.brands[brand.id]?.checklist.some((i) => i.id === redpenItemId(sheet.questionSlug)));
      setSaved(has);
    } catch {
      setSaved(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [itemKey]);

  if (!brand || !sheet) {
    return (
      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <p className="text-sm text-fg-soft">빨간펜 첨삭할 응답 데이터가 아직 없습니다. 다른 브랜드를 검색해 보세요.</p>
      </section>
    );
  }

  const issue = weekLabel(weekStart);
  const gap = brand.rivalScore !== null && brand.score !== null ? Number((brand.rivalScore - brand.score).toFixed(1)) : null;
  const Heading = variant === 'home' ? 'h1' : 'h2';

  async function handleCopy() {
    if (!sheet) return;
    const text = sheet.draft.copyText;
    let ok = false;
    try {
      await navigator.clipboard.writeText(text);
      ok = true;
    } catch {
      ok = false;
    }
    if (!ok) {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        ok = document.execCommand('copy');
        ta.remove();
      } catch {
        ok = false;
      }
    }
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    }
  }

  function handleSave() {
    if (!sheet) return;
    try {
      const state = parseNotebook(window.localStorage.getItem(NOTEBOOK_KEY));
      const next = saveChecklistItem(state, {
        brandId: brand.id,
        brandSlug: brand.slug,
        brandName: brand.name,
        snapshot: brand.snapshot,
        item: redpenChecklistItem(sheet),
      });
      window.localStorage.setItem(NOTEBOOK_KEY, serializeNotebook(next));
      window.dispatchEvent(new Event(NOTEBOOK_SYNC_EVENT));
      setSaved(true);
    } catch {
      setSaved(false);
    }
  }

  function chooseQuestion(slug: string) {
    setQuestionByBrand((prev) => ({ ...prev, [brand.id]: slug }));
  }

  return (
    <section aria-label="AI 답변 빨간펜 첨삭기" className={variant === 'home' ? 'border-b border-line-strong' : ''}>
      {variant === 'home' ? (
        <div className="no-print border-b border-line bg-surface">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2 sm:px-6 lg:flex-nowrap">
            <span className="hidden shrink-0 font-mono text-[11px] uppercase tracking-[0.14em] text-fg-muted md:inline">
              교정지 인쇄대
            </span>
            <nav aria-label="브랜드 퀵 탭" className="flex min-w-0 items-center gap-0.5 overflow-x-auto no-scrollbar">
              {brands.map((b) => {
                const active = b.id === brand.id;
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setBrandId(b.id)}
                    aria-pressed={active}
                    className={`inline-flex shrink-0 items-baseline gap-1.5 border-b-2 px-2.5 py-1.5 text-[13px] font-semibold transition-colors ${
                      active ? 'border-accent text-fg' : 'border-transparent text-fg-soft hover:text-fg'
                    }`}
                  >
                    {b.name}
                    <span className="tnum font-mono text-[10.5px] font-normal text-fg-muted">{b.rank ? `${b.rank}위` : '—'}</span>
                  </button>
                );
              })}
            </nav>
            <div className="ml-auto w-full min-w-0 sm:w-auto sm:max-w-[21rem] sm:flex-1 lg:flex-none">
              <SearchBox compact />
            </div>
          </div>
        </div>
      ) : null}

      <div className={variant === 'home' ? 'mx-auto max-w-6xl px-4 pb-8 pt-4 sm:px-6 sm:pb-10 sm:pt-5' : 'w-full pb-1'}>
        {/* 책상 머리 — 한 줄 제목 + 브랜드 요약 (home) · 상세 페이지에서는 얇은 머리말만 (note) */}
        {variant === 'home' ? (
          <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
            <div className="min-w-0">
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-accent">빨간펜 첨삭기 · Red-Pen Proofreader</p>
              <Heading className="mt-1 break-keep font-display text-[26px] font-black leading-[1.12] tracking-tight text-fg sm:text-[36px]">
                AI 답변에 <span className="redpen">빨간펜</span>을 대다
              </Heading>
              <p className="mt-2 text-[13px] leading-relaxed text-fg-soft sm:text-[14px]">
                AI {brand.sheets[0]?.lines.length ?? 6}곳의 실제 답변 원고를 펼쳐 <strong className="text-fg">원본 응답 → 빨간펜 첨삭 → 고친 후 초안</strong>까지 한 장에서.
              </p>
            </div>
            <div className="min-w-0 text-left sm:text-right">
              <p className="break-keep font-display text-[16px] font-bold text-fg">
                {brand.name}
                <span className="ml-2 font-sans text-[12px] font-normal text-fg-soft">
                  {brand.categoryName} {brand.rank !== null ? `${brand.rank}위` : '순위 밖'}
                  {brand.totalBrands ? ` / ${formatNumber(brand.totalBrands)}곳` : ''}
                  {brand.score !== null ? ` · ${formatScore(brand.score)}점` : ''}
                </span>
              </p>
              {brand.rivalName && gap !== null ? (
                <p className="tnum mt-0.5 font-mono text-[11px] text-fg-muted">
                  {brand.rivalRank === 1 ? '1위' : `${brand.rivalRank}위`} {brand.rivalName}와 {formatScore(Math.abs(gap))}점 차
                </p>
              ) : null}
              <p className="tnum mt-0.5 font-mono text-[11px] text-fg-muted">
                {issue} ({dotDate(weekStart)}) · Methodology {methodologyVersion}
                {nextEdition ? ` · 다음 에디션 ${dotDate(nextEdition.effective_from)} · v${nextEdition.version}` : ''}
              </p>
            </div>
          </div>
        ) : (
          <p className="text-[13px] leading-relaxed text-fg-soft">
            <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-accent">빨간펜 첨삭기 · Red-Pen Proofreader</span>{' '}
            — AI {sheet.lines.length}곳의 실제 답변을 원고지에 펼쳐 <strong className="text-fg">원본 응답 → 빨간펜 첨삭 → 고친 후 초안</strong>까지.
          </p>
        )}

        {/* 질문 칩 */}
        <div className={`flex items-center gap-2 ${variant === 'home' ? 'mt-4' : 'mt-2.5'}`}>
          <span className="shrink-0 font-mono text-[11px] uppercase tracking-[0.14em] text-fg-muted">질문</span>
          <div role="tablist" aria-label="질문 선택" className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 sm:flex-wrap sm:overflow-visible">
            {brand.sheets.map((s) => {
              const active = s.questionSlug === sheet.questionSlug;
              return (
                <button
                  key={s.questionSlug}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  title={s.questionText}
                  onClick={() => chooseQuestion(s.questionSlug)}
                  className={`inline-flex shrink-0 items-center gap-1.5 border px-2.5 py-1.5 text-[12px] leading-none transition-colors ${
                    active ? 'border-fg bg-fg text-canvas' : 'border-line bg-canvas text-fg-soft hover:border-line-strong hover:text-fg'
                  }`}
                >
                  <span className="max-w-[14rem] truncate font-medium">{s.questionText}</span>
                  <span className={`tnum font-mono text-[10.5px] ${active ? 'text-canvas/80' : s.callerCount > 0 ? 'text-pos' : 'text-neg'}`}>
                    {s.chipLabel}
                  </span>
                </button>
              );
            })}
            {brand.questionTotal > brand.sheets.length ? (
              <span className="shrink-0 px-1 font-mono text-[10.5px] text-fg-muted">+{brand.questionTotal - brand.sheets.length}개 질문은 리포트에서</span>
            ) : null}
          </div>
        </div>

        {/* 교정지 1장 */}
        <article className="mt-3 border border-line-strong bg-surface">
          <header className="px-4 pt-4 sm:px-6">
            <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
              <div className="min-w-0">
                <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-accent">
                  교정지 · Manuscript · {sheet.source === 'result' ? `${weekLabel(sheet.resultWeekStart ?? weekStart)} 응답 원문` : '최근 4주 언급 통계'}
                </p>
                <h3 className="mt-1.5 break-keep font-display text-[22px] font-black leading-snug tracking-tight text-fg sm:text-[27px]">
                  “{sheet.questionText}”
                </h3>
              </div>
              <div className="flex shrink-0 flex-col items-start gap-1 sm:items-end">
                <span className="border border-line bg-canvas px-2 py-1 font-mono text-[11px] text-fg-soft">
                  AI {sheet.lines.length}곳 중 <strong className="tnum text-fg">{sheet.callerCount}곳</strong>이 {josa(brand.name, '을/를')} 불렀다
                </span>
                <span className="tnum font-mono text-[10.5px] text-fg-muted">4주 언급률 {(sheet.inclusionRate * 100).toFixed(1)}%</span>
              </div>
            </div>

            {/* 킬러 3단 스위치 */}
            <div role="tablist" aria-label="첨삭 단계" className="mt-3 grid grid-cols-3 gap-1 border border-line-strong bg-surface-2 p-1">
              {MODES.map((m) => {
                const active = mode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setMode(m.id)}
                    className={`flex items-center justify-center gap-1.5 px-2 py-2 text-[13px] font-bold transition-colors sm:text-[14px] ${
                      active
                        ? m.id === 'redpen'
                          ? 'bg-accent text-canvas'
                          : 'bg-fg text-canvas'
                        : 'text-fg-soft hover:bg-canvas hover:text-fg'
                    }`}
                  >
                    <span className="font-mono text-[11px] font-semibold">{m.no}</span>
                    <span>{m.label}</span>
                    <span className={`hidden text-[11px] font-normal lg:inline ${active ? 'text-canvas/80' : 'text-fg-muted'}`}>{m.sub}</span>
                  </button>
                );
              })}
            </div>
            <p className="mt-1.5 pb-3 text-[11.5px] leading-relaxed text-fg-muted">
              {mode === 'original'
                ? '① GenRank.com 2026-52주 응답 원문을 마크다운만 정리한 발췌와, AI가 부른 브랜드·인용 출처입니다.'
                : mode === 'redpen'
                  ? '② 응답 원문에서 확인되는 사실에만 빨간펜 첨삭이 그어집니다. AI마다 1위가 엇갈린 곳·빠진 곳·쏠린 출처를 표시합니다.'
                  : '③ 복사해서 홈페이지 FAQ·블로그에 붙여넣고 [대괄호]만 실제 정보로 바꾸세요. 확인되지 않은 수치는 넣지 않습니다.'}
            </p>
          </header>

          <div key={`${brand.id}|${sheet.questionSlug}|${mode}`}>
            <SheetBody
              sheet={sheet}
              mode={mode}
              onCopy={handleCopy}
              onSave={handleSave}
              copied={copied}
              saved={saved}
              brandId={brand.id}
              showDeskLink={variant === 'home'}
            />
          </div>

          <footer className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-line bg-surface-2/50 px-4 py-2 font-mono text-[11px] text-fg-muted sm:px-6">
            <span>
              출처: GenRank.com · {weekLabel(sheet.resultWeekStart ?? weekStart)} ({dotDate(sheet.resultWeekStart ?? weekStart)}) · Methodology {methodologyVersion} · 관찰=API 응답 사실, 초안=가설
            </span>
            <span className="flex items-center gap-3">
              <a
                href={sheet.links.question}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-accent underline decoration-accent/50 underline-offset-4 hover:decoration-accent"
              >
                GenRank 원문 ↗
              </a>
              <a
                href={brand.entityUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="underline decoration-line underline-offset-4 hover:text-fg"
              >
                브랜드 페이지 ↗
              </a>
              {brand.categoryUrl ? (
                <a
                  href={brand.categoryUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hidden underline decoration-line underline-offset-4 hover:text-fg sm:inline"
                >
                  업종 원문 ↗
                </a>
              ) : null}
            </span>
          </footer>
        </article>
      </div>
    </section>
  );
}
