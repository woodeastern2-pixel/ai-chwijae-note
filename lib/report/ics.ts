import { nextEditionMs } from './notebook';

/**
 * AI 취재노트 v7 — 주간 캘린더 리마인더(.ics) 생성.
 *
 * 클릭 1번으로 Google/Apple/Outlook 캘린더에 다음 발행일(일요일 00:00 KST) 일정을 저장한다.
 *   - 제목: "AI 취재노트 새 발행호 확인 — {브랜드}"
 *   - 매주 반복(RRULE:FREQ=WEEKLY) · 30분 전 알림(VALARM)
 *   - 설명에 그 질문의 교정지 딥링크(?brand=…&q=…)와 GenRank.com 질문 원문 링크
 *
 * GenRank.com의 한국어 지수는 매주 일요일 00:00 KST에 새 에디션으로 갱신된다(README·방법론).
 * 시간은 UTC(Z)로 적어 어떤 캘린더 앱에서도 같은 시각(일요일 00:00 KST)으로 열린다.
 */

export const DEFAULT_SITE_URL = 'https://ai-chwijae-note.amplify.app';

export interface WeeklyReminderInput {
  brandId: string;
  brandSlug: string;
  brandName: string;
  questionSlug: string;
  questionText: string;
  /** 이번 주 측정 주(일요일 날짜, 예: 2026-12-20) — 다음 발행일은 7일 뒤 일요일 00:00 KST */
  weekStart: string;
  siteUrl?: string;
  genrankQuestionUrl?: string | null;
  now?: Date;
}

export interface WeeklyReminder {
  filename: string;
  content: string;
  /** 다음 발행 시각 (UTC "YYYYMMDDTHHMMSSZ") */
  dtstartUtc: string;
  /** 다음 발행일 KST "YYYY-MM-DD" */
  nextDate: string;
  shareUrl: string;
  summary: string;
}

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

/** ms → UTC iCalendar 시각 "YYYYMMDDTHHMMSSZ" */
export function formatIcsUtc(ms: number): string {
  const d = new Date(ms);
  return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`;
}

/** KST 기준 날짜 "YYYY-MM-DD" */
function kstDate(ms: number): string {
  return new Date(ms + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

/** RFC 5545 — 한 줄 75옥타브(UTF-8 바이트)를 넘으면 공백으로 이어 붙인다. 글자 중간은 자르지 않는다. */
function foldIcsLine(line: string): string {
  const enc = new TextEncoder();
  if (enc.encode(line).length <= 75) return line;
  const out: string[] = [];
  let cur = '';
  let curBytes = 0;
  const limit = 74; // 첫 줄은 75 이하, 이어지는 줄은 앞 공백 1바이트 포함
  for (const ch of line) {
    const b = enc.encode(ch).length;
    if (curBytes + b > limit) {
      out.push(cur);
      cur = ch;
      curBytes = b;
      // 이어지는 줄은 공백으로 시작하므로 한도에서 1바이트를 뺀다
      if (curBytes > 73) {
        out.push(cur);
        cur = '';
        curBytes = 0;
      }
    } else {
      cur += ch;
      curBytes += b;
    }
  }
  if (cur) out.push(cur);
  return out.join('\r\n ');
}

export function buildShareUrl(base: string, brandSlugOrId: string, questionSlug: string): string {
  const root = (base || DEFAULT_SITE_URL).replace(/\/+$/, '');
  return `${root}/?brand=${encodeURIComponent(brandSlugOrId)}&q=${encodeURIComponent(questionSlug)}`;
}

export function buildWeeklyReminderIcs(input: WeeklyReminderInput): WeeklyReminder {
  const startMs = nextEditionMs(input.weekStart);
  const safeStart = Number.isNaN(startMs) ? Date.now() : startMs;
  const endMs = safeStart + 30 * 60 * 1000;
  const dtstartUtc = formatIcsUtc(safeStart);
  const dtendUtc = formatIcsUtc(endMs);
  const dtstampUtc = formatIcsUtc((input.now ?? new Date()).getTime());
  const nextDate = kstDate(safeStart);
  const base = input.siteUrl ?? DEFAULT_SITE_URL;
  // 공유 URL 은 브랜드 식별자를 slug(한글 이름) 대신 id 가 있으면 id 로 둔다 — 홈의 ?brand= 해석은 둘 다 받는다.
  const brandKey = input.brandId || input.brandSlug;
  const shareUrl = buildShareUrl(base, brandKey, input.questionSlug);
  const summary = `AI 취재노트 새 발행호 확인 — ${input.brandName}`;

  const descriptionLines = [
    `측정 질문: ${input.questionText}`,
    `교정지 바로 열기: ${shareUrl}`,
    input.genrankQuestionUrl ? `GenRank.com 질문 원문: ${input.genrankQuestionUrl}` : null,
    'GenRank.com 한국어 지수는 매주 일요일 00:00 KST에 새 에디션으로 갱신됩니다.',
  ].filter((x): x is string => Boolean(x));

  const uidBase = `${input.brandId || input.brandSlug}-${input.questionSlug}`.replace(/[^A-Za-z0-9._-]/g, '-');
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//AI Chwijae Note//Weekly Reminder v7//KO',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:ai-chwijae-note-${uidBase}-weekly@ai-chwijae-note.amplify.app`,
    `DTSTAMP:${dtstampUtc}`,
    `DTSTART:${dtstartUtc}`,
    `DTEND:${dtendUtc}`,
    'RRULE:FREQ=WEEKLY',
    `SUMMARY:${escapeIcsText(summary)}`,
    `DESCRIPTION:${escapeIcsText(descriptionLines.join('\n'))}`,
    `URL:${shareUrl}`,
    'STATUS:CONFIRMED',
    'TRANSP:TRANSPARENT',
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    'TRIGGER:-PT30M',
    `DESCRIPTION:${escapeIcsText(`${input.brandName} 새 발행호 확인 30분 전`)}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  const content = `${lines.map(foldIcsLine).join('\r\n')}\r\n`;
  const filename = `ai-chwijae-note-${(input.brandSlug || input.brandId || 'brand').replace(/[\\/:*?"<>|\s]+/g, '-')}-${nextDate}.ics`;
  return { filename, content, dtstartUtc, nextDate, shareUrl, summary };
}
