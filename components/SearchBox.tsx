'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { MATCH_KIND_LABEL } from '@/lib/genrank/labels';

interface SearchEntityResult {
  id: string;
  slug: string;
  name: string;
  type: string;
  categories: { key: string; name: string }[];
  inclusionRate: number | null;
  trials: number;
  mentions: number;
  questions: number;
  matchKind: string;
  matchScore: number;
  fallback?: boolean;
}

interface SearchResponse {
  q: string;
  mode: 'live' | 'seed' | 'fallback' | 'idle';
  entities: SearchEntityResult[];
  error: { code: string; message: string } | null;
}

export function SearchBox({ autoFocus = false }: { autoFocus?: boolean }) {
  const [q, setQ] = useState('');
  const [results, setResults] = useState<SearchEntityResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<{ code: string; message: string } | null>(null);
  const [mode, setMode] = useState<SearchResponse['mode']>('idle');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const router = useRouter();
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const query = q.trim();
    if (query.length < 2) {
      setResults([]);
      setError(null);
      setLoading(false);
      setOpen(false);
      setMode('idle');
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`, { signal: controller.signal });
        const data = (await res.json()) as SearchResponse;
        setResults(data.entities ?? []);
        setError(data.error ?? null);
        setMode(data.mode ?? 'live');
        setOpen(true);
        setActive(-1);
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          setResults([]);
          setError({ code: 'NETWORK', message: '검색 서버에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.' });
          setOpen(true);
        }
      } finally {
        setLoading(false);
      }
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [q]);

  function go(id: string) {
    setOpen(false);
    router.push(`/note/${encodeURIComponent(id)}`);
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setOpen(true);
      setActive((prev) => (results.length === 0 ? -1 : (prev + 1) % results.length));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActive((prev) => (results.length === 0 ? -1 : (prev - 1 + results.length) % results.length));
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const target = active >= 0 ? results[active] : results[0];
      if (target) go(target.id);
    } else if (event.key === 'Escape') {
      setOpen(false);
    }
  }

  const showPanel = open && q.trim().length >= 2;

  return (
    <div className="relative w-full">
      <form
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          const target = active >= 0 ? results[active] : results[0];
          if (target) go(target.id);
        }}
        className="flex items-stretch gap-0 overflow-hidden rounded-lg border-2 border-ink bg-white shadow-[4px_4px_0_0_var(--color-ink)]"
      >
        <span className="grid w-10 place-items-center text-lg text-ink-soft" aria-hidden="true">
          ⌕
        </span>
        <input
          ref={inputRef}
          type="text"
          value={q}
          onChange={(event) => setQ(event.target.value)}
          onKeyDown={onKeyDown}
          onFocus={() => q.trim().length >= 2 && setOpen(true)}
          autoFocus={autoFocus}
          enterKeyHint="search"
          placeholder="가게·브랜드 이름 (예: 유디치과, 준오헤어)"
          aria-label="가게·브랜드 이름 검색"
          aria-autocomplete="list"
          aria-controls={listId}
          aria-expanded={showPanel}
          role="combobox"
          maxLength={100}
          className="min-w-0 flex-1 bg-transparent px-3 py-3.5 text-base outline-none placeholder:text-stone-400 sm:text-lg"
        />
        <button
          type="submit"
          className="shrink-0 border-l-2 border-ink bg-ink px-4 text-sm font-bold text-paper hover:bg-stamp sm:px-5 sm:text-base"
        >
          노트 열기
        </button>
      </form>
      <p className="mt-1.5 px-1 text-xs text-ink-soft">
        2자 이상 입력하면 GenRank.com 지수에서 브랜드를 찾습니다. 아직 지수에 없으면 같은 업종의 1위·인용처로 안내해 드립니다.
      </p>

      {showPanel ? (
        <div
          id={listId}
          role="listbox"
          className="absolute left-0 right-0 z-30 mt-2 overflow-hidden rounded-lg border-2 border-ink bg-white shadow-[4px_4px_0_0_var(--color-ink)]"
        >
          {loading ? <p className="px-4 py-3 text-sm text-ink-soft">GenRank.com 지수에서 찾는 중…</p> : null}

          {!loading && error ? (
            <div className="border-b border-stone-200 bg-amber-50 px-4 py-2.5 text-xs leading-relaxed text-amber-900">
              {error.message}
            </div>
          ) : null}

          {!loading && results.length > 0 ? (
            <ul className="max-h-[70vh] divide-y divide-stone-200 overflow-y-auto">
              {results.map((entity, index) => (
                <li key={entity.id} role="option" aria-selected={index === active}>
                  <button
                    type="button"
                    onMouseEnter={() => setActive(index)}
                    onClick={() => go(entity.id)}
                    className={`block w-full px-4 py-3 text-left transition-colors ${index === active ? 'bg-paper-deep' : 'bg-white hover:bg-paper'}`}
                  >
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="font-semibold">{entity.name}</span>
                      <span className="shrink-0 text-[11px] text-ink-soft">
                        {MATCH_KIND_LABEL[entity.matchKind] ?? entity.matchKind}
                        {mode === 'seed' ? ' · 스냅샷' : ''}
                      </span>
                    </span>
                    <span className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-ink-soft">
                      {entity.categories.slice(0, 3).map((c) => (
                        <span key={c.key} className="rounded border border-stone-300 bg-paper px-1.5 py-0.5 text-[11px]">
                          {c.name}
                        </span>
                      ))}
                      {entity.fallback ? (
                        <span>저장된 스냅샷으로 열기</span>
                      ) : entity.mentions > 0 ? (
                        <span className="tnum">
                          최근 4주 <strong className="text-ink">{entity.mentions}</strong>/{entity.trials}회 언급 · 질문 {entity.questions}개
                        </span>
                      ) : (
                        <span>아직 AI 답변에 언급 없음</span>
                      )}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : null}

          {!loading && !error && results.length === 0 && mode !== 'idle' ? (
            <div className="px-4 py-3 text-sm leading-relaxed text-ink-soft">
              <p className="font-medium text-ink">이 이름으로는 GenRank.com 지수에서 브랜드를 찾지 못했습니다.</p>
              <p className="mt-1">
                GenRank.com은 AI 답변에 이름이 나오는 브랜드를 지수화합니다. 대신{' '}
                <Link href="/#industries" className="font-semibold text-ink underline underline-offset-4">
                  업종별 취재지도
                </Link>
                에서 같은 업종 1위와 인용처를 확인해 보세요.
              </p>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
