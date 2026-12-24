'use client';

import { useState } from 'react';
import type { RedPenBrand, RedPenSheet } from '@/lib/report/redpen';
import type { DraftEvaluation } from '@/lib/report/draftCheck';
import { buildReportMarkdown } from '@/lib/report/reportExport';
import { buildWeeklyReminderIcs } from '@/lib/report/ics';

/**
 * v7 재방문·공유 장치 3종 — 교정지 아래 한 줄에 모은다.
 *   1. 교정 리포트 .md 내려받기 (팀원·대행사에 그대로 전달)
 *   2. 공유 URL 복사 — `?brand=…&q=…` 로 같은 질문의 교정지 화면을 그대로 연다
 *   3. 주간 리마인더 .ics — 다음 발행일(일요일 00:00 KST)에 "AI 취재노트 새 발행호 확인 — {브랜드}" 일정 저장
 */

function downloadFile(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fall through to legacy copy
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}

export function SheetActions({
  brand,
  sheet,
  draftText,
  evaluation,
}: {
  brand: RedPenBrand;
  sheet: RedPenSheet;
  draftText: string;
  evaluation: DraftEvaluation;
}) {
  const [feedback, setFeedback] = useState<string | null>(null);

  function flash(message: string) {
    setFeedback(message);
    window.setTimeout(() => setFeedback((cur) => (cur === message ? null : cur)), 2600);
  }

  function handleMarkdown() {
    try {
      const siteUrl = window.location.origin;
      const report = buildReportMarkdown({ brand, sheet, draftText, evaluation, siteUrl });
      downloadFile(report.filename, report.content, 'text/markdown;charset=utf-8');
      flash(`리포트 내려받기 시작 — ${report.filename}`);
    } catch {
      flash('리포트를 만들지 못했습니다');
    }
  }

  async function handleShare() {
    const siteUrl = window.location.origin;
    const url = `${siteUrl}/?brand=${encodeURIComponent(brand.slug || brand.id)}&q=${encodeURIComponent(sheet.questionSlug)}`;
    const ok = await copyText(url);
    flash(ok ? `공유 URL 복사됨 — ${url}` : '복사에 실패했습니다 — 주소를 직접 선택해 복사해 주세요');
  }

  function handleIcs() {
    try {
      const siteUrl = window.location.origin;
      const reminder = buildWeeklyReminderIcs({
        brandId: brand.id,
        brandSlug: brand.slug,
        brandName: brand.name,
        questionSlug: sheet.questionSlug,
        questionText: sheet.questionText,
        weekStart: sheet.resultWeekStart ?? brand.weekStart,
        siteUrl,
        genrankQuestionUrl: sheet.links.question,
      });
      downloadFile(reminder.filename, reminder.content, 'text/calendar;charset=utf-8');
      flash(`주간 리마인더 내려받기 시작 — ${reminder.filename} (다음 발행일 ${reminder.nextDate})`);
    } catch {
      flash('리마인더 파일을 만들지 못했습니다');
    }
  }

  const linkClass =
    'font-semibold text-fg-soft underline decoration-line underline-offset-4 transition-colors hover:text-accent hover:decoration-accent';

  return (
    <span data-sheet-actions className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <button type="button" data-action="md" onClick={handleMarkdown} className={linkClass}>
        리포트 .md
      </button>
      <button type="button" data-action="share" onClick={handleShare} className={linkClass}>
        공유 URL 복사
      </button>
      <button type="button" data-action="ics" onClick={handleIcs} className={linkClass}>
        주간 리마인더 .ics
      </button>
      {feedback ? (
        <span role="status" data-sheet-actions-feedback className="break-all font-mono text-[10.5px] font-normal text-accent">
          {feedback}
        </span>
      ) : null}
    </span>
  );
}
