'use client';

import { useEffect, useState } from 'react';

type Theme = 'light' | 'dark';

const STORAGE_KEY = 'ai-chwijae-note-theme';
const THEME_COLOR: Record<Theme, string> = { light: '#f8fafc', dark: '#07080c' };

function readTheme(): Theme {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}

function applyTheme(next: Theme) {
  document.documentElement.dataset.theme = next;
  document.documentElement.style.colorScheme = next;
  document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => {
    meta.setAttribute('content', THEME_COLOR[next]);
  });
}

/**
 * ☀️ 라이트 / 🌙 다크 segmented toggle. The actual theme is applied before paint by the
 * inline script in app/layout.tsx; this component only reflects and updates it.
 */
export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme | null>(null);

  useEffect(() => {
    setTheme(readTheme());
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (event: MediaQueryListEvent) => {
      let stored: string | null = null;
      try {
        stored = localStorage.getItem(STORAGE_KEY);
      } catch {
        stored = null;
      }
      if (stored === 'light' || stored === 'dark') return;
      const next: Theme = event.matches ? 'dark' : 'light';
      applyTheme(next);
      setTheme(next);
    };
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);

  function choose(next: Theme) {
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // private mode / storage disabled — still switch for this page view
    }
    applyTheme(next);
    setTheme(next);
  }

  const base =
    'inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-semibold transition-colors sm:px-2.5';
  const active = 'bg-fg text-canvas elev-pill';
  const idle = 'text-fg-muted hover:text-fg';

  return (
    <div
      role="group"
      aria-label="화면 테마 선택"
      className="no-print ml-1 inline-flex shrink-0 items-center gap-0.5 rounded-full border border-line bg-fill-1 p-0.5"
    >
      <button
        type="button"
        onClick={() => choose('light')}
        aria-pressed={theme === 'light'}
        aria-label="라이트 모드"
        title="라이트 모드"
        className={`${base} ${theme === 'light' ? active : idle}`}
      >
        <span aria-hidden="true">☀️</span>
        <span className="hidden sm:inline">라이트</span>
      </button>
      <button
        type="button"
        onClick={() => choose('dark')}
        aria-pressed={theme === 'dark'}
        aria-label="다크 모드"
        title="다크 모드"
        className={`${base} ${theme === 'dark' ? active : idle}`}
      >
        <span aria-hidden="true">🌙</span>
        <span className="hidden sm:inline">다크</span>
      </button>
    </div>
  );
}
