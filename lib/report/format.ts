/** Formatting helpers shared by the report builders and the UI. */

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * GenRank's Korean editions are labelled by the ISO week that contains the Monday
 * inside the Sunday-start week: week_start 2026-12-20 → "2026-52주".
 */
export function weekLabel(weekStart: string): string {
  const sunday = new Date(`${weekStart}T00:00:00Z`);
  if (Number.isNaN(sunday.getTime())) return weekStart;
  const monday = new Date(sunday.getTime() + DAY_MS);
  const d = new Date(Date.UTC(monday.getUTCFullYear(), monday.getUTCMonth(), monday.getUTCDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / DAY_MS + 1) / 7);
  return `${d.getUTCFullYear()}-${String(weekNo).padStart(2, '0')}주`;
}

/** "2026-12-20" → "2026.12.20" */
export function dotDate(date: string | null | undefined): string {
  if (!date) return '—';
  return date.slice(0, 10).replaceAll('-', '.');
}

export function shortDate(weekStart: string): string {
  // "2026-12-20" → "12.20"
  const [, m, d] = weekStart.slice(0, 10).split('-');
  return m && d ? `${m}.${d}` : weekStart;
}

export function formatKst(ts: number): string {
  try {
    return new Intl.DateTimeFormat('ko-KR', {
      timeZone: 'Asia/Seoul',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(new Date(ts));
  } catch {
    return '';
  }
}

export function formatNumber(n: number | null | undefined): string {
  if (n === null || n === undefined || Number.isNaN(n)) return '—';
  return n.toLocaleString('ko-KR');
}

export function formatScore(n: number | null | undefined): string {
  if (n === null || n === undefined || Number.isNaN(n)) return '—';
  return n.toFixed(1);
}

/** 0.3077 → 31 */
export function pct(part: number, whole: number): number {
  if (!whole) return 0;
  return Math.round((part / whole) * 100);
}

export function clamp01(n: number): number {
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(1, n));
}

export function truncate(text: string, max: number): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max - 1).trimEnd()}…`;
}

/** Escape for safe regex built from a brand name. */
export function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}


/**
 * Korean particle helper: josa('유디치과', '을/를') → '유디치과를', josa('서울대학교치과병원', '을/를') → '서울대학교치과병원을'.
 * Hangul uses the final-consonant (받침) rule; Latin letters/digits use a light pronunciation heuristic.
 */
export function josa(word: string, pair: '을/를' | '이/가' | '은/는' | '와/과' | '으로/로'): string {
  // [after a final consonant (받침), after a vowel]
  const forms: Record<string, [string, string]> = {
    '을/를': ['을', '를'],
    '이/가': ['이', '가'],
    '은/는': ['은', '는'],
    '와/과': ['과', '와'],
    '으로/로': ['으로', '로'],
  };
  const [withBatchim, withoutBatchim] = forms[pair];
  let core = word.trimEnd();
  let suffix = '';
  while (core.length > 0 && /[)\"”’\]]$/.test(core.slice(-1))) {
    suffix = core.slice(-1) + suffix;
    core = core.slice(0, -1);
  }
  if (!core) return `${word}${withoutBatchim}`;
  const last = core.slice(-1);
  const code = last.charCodeAt(0);
  let hasBatchim: boolean;
  if (code >= 0xac00 && code <= 0xd7a3) {
    hasBatchim = (code - 0xac00) % 28 !== 0;
  } else if (/[A-Z]/.test(last)) {
    // Acronyms read in Korean end in a vowel sound: ChatGPT가, GPT는.
    hasBatchim = false;
  } else if (/[a-z]/.test(last)) {
    hasBatchim = !/[aeiouyhw]/.test(last);
  } else if (/[0-9]/.test(last)) {
    // Digits read in Korean: 0 영 · 1 일 · 2 이 · 3 삼 · 4 사 · 5 오 · 6 육 · 7 칠 · 8 팔 · 9 구.
    // 0·1·3·6·7·8 end in a final consonant; 2·4·5·9 end in a vowel.
    hasBatchim = [0, 1, 3, 6, 7, 8].includes(Number(last));
  } else {
    hasBatchim = true;
  }
  if (pair === '으로/로') {
    const isRieul = code >= 0xac00 && code <= 0xd7a3 && (code - 0xac00) % 28 === 8;
    return `${word}${hasBatchim && !isRieul ? '으로' : '로'}${suffix}`;
  }
  return `${word}${hasBatchim ? withBatchim : withoutBatchim}${suffix}`;
}

/**
 * Just the particle for a word whose name is rendered separately (inside <strong>, quotes, etc.).
 * e.g. josaSuffix('네이버 AI 브리핑', '은/는') → '은'. Pass the bare word (no trailing punctuation).
 */
export function josaSuffix(word: string, pair: '을/를' | '이/가' | '은/는' | '와/과' | '으로/로'): string {
  const full = josa(word, pair);
  return full.startsWith(word) ? full.slice(word.length) : full;
}
