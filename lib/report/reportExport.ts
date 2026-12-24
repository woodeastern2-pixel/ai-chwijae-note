import type { RedPenBrand, RedPenSheet } from './redpen';
import type { DraftEvaluation } from './draftCheck';
import { buildShareUrl } from './ics';
import { dotDate, formatNumber, formatScore, weekLabel } from './format';

/**
 * AI 취재노트 v7 — 교정 리포트 내보내기(.md) + 공유 URL.
 *
 * 리포트의 모든 숫자·문장은 현재 화면(GenRank.com 실제 데이터 + 사용자가 고친 초안)에서만 가져온다.
 * 팀원·대행사에 그대로 붙여넣거나 `?brand=…&q=…` 공유 URL 로 같은 교정지를 다시 열 수 있다.
 */

export interface ReportExportInput {
  brand: RedPenBrand;
  sheet: RedPenSheet;
  /** 사용자가 편집 중인 고친 초안 본문 */
  draftText: string;
  evaluation: DraftEvaluation;
  siteUrl?: string;
  now?: Date;
}

export interface ReportExport {
  filename: string;
  content: string;
  shareUrl: string;
}

/** 홈이 받는 공유 URL — `?brand={브랜드 slug}&q={질문 slug}` */
export function buildSheetShareUrl(brand: Pick<RedPenBrand, 'id' | 'slug'>, questionSlug: string, siteUrl?: string): string {
  const key = brand.slug && brand.slug.trim() ? brand.slug : brand.id;
  return buildShareUrl(siteUrl ?? '', key, questionSlug);
}

function kst(now: Date): string {
  const t = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  return `${t.getUTCFullYear()}.${String(t.getUTCMonth() + 1).padStart(2, '0')}.${String(t.getUTCDate()).padStart(2, '0')} ${String(t.getUTCHours()).padStart(2, '0')}:${String(t.getUTCMinutes()).padStart(2, '0')} KST`;
}

export function buildReportMarkdown(input: ReportExportInput): ReportExport {
  const { brand, sheet, draftText, evaluation } = input;
  const now = input.now ?? new Date();
  const shareUrl = buildSheetShareUrl(brand, sheet.questionSlug, input.siteUrl);
  const label = weekLabel(sheet.resultWeekStart ?? brand.weekStart);
  const d = sheet.derived;
  const lines: string[] = [];

  lines.push(`# AI 취재노트 교정 리포트 — ${brand.name}`);
  lines.push('');
  lines.push(`- 질문: “${sheet.questionText}”`);
  lines.push(`- 측정 주: ${label} (${dotDate(sheet.resultWeekStart ?? brand.weekStart)}) · Methodology ${brand.methodologyVersion}`);
  lines.push(`- 출처: GenRank.com · AI ${sheet.lines.length}곳 중 ${sheet.callerCount}곳 언급${brand.rank !== null ? ` · ${brand.categoryName} ${brand.rank}위` : ''}${brand.score !== null ? ` (${formatScore(brand.score)}점)` : ''}`);
  lines.push(`- 교정지 공유 URL: ${shareUrl}`);
  lines.push(`- 내보낸 시각: ${kst(now)}`);
  lines.push('');

  lines.push('## 한 줄 요약');
  lines.push('');
  lines.push(redpenSummaryLine(sheet));
  lines.push('');

  if (sheet.marks.length > 0) {
    lines.push('## 빨간펜 첨삭');
    lines.push('');
    for (const m of sheet.marks) {
      lines.push(`- **${m.label}** — ${m.note}`);
    }
    lines.push('');
  }

  lines.push('## AI별 응답 판정');
  lines.push('');
  lines.push('| AI | 판정 | 원문 발췌 | 인용 도메인 |');
  lines.push('|---|---|---|---|');
  for (const line of sheet.lines) {
    const verdict = line.mentionsUs
      ? line.usRank === 1
        ? '1위로 꼽음'
        : line.usRank
          ? `${line.usRank}위로 꼽음`
          : '언급'
      : line.status === 'ok' || line.status === 'stats'
        ? '누락'
        : '응답 없음';
    const excerpt = line.excerpt ? line.excerpt.replace(/\|/g, '\\|').slice(0, 90) + (line.excerpt.length > 90 || line.excerptTruncated ? '…' : '') : (line.trials4w > 0 ? `4주 ${line.mentions4w}/${line.trials4w}회` : '—');
    const cites = line.citations.length > 0 ? line.citations.slice(0, 4).map((c) => c.domain).join(', ') : '—';
    lines.push(`| ${line.aiName} | ${verdict} | ${excerpt} | ${cites} |`);
  }
  lines.push('');

  lines.push('## 파생 지표 — GenRank.com 응답 밖의 새 계산');
  lines.push('');
  lines.push(`### AI 일관성 지수 ${d.consistency.score} / 100`);
  lines.push('');
  lines.push(`- 계산식: ${d.consistency.formula}`);
  lines.push(`- 분포: ${d.consistency.categories.map((c) => `${c.label} ${c.count}곳`).join(' · ')} (${d.consistency.majority})`);
  lines.push(`- 기준: ${d.consistency.basis}`);
  lines.push('');
  lines.push(`### 출처 쟁탈전 — ${d.sourceBattle.headline}`);
  lines.push('');
  if (d.sourceBattle.top.length > 0) {
    for (const b of d.sourceBattle.top) {
      lines.push(`- ${b.domain} — ${b.answers}회 · ${b.typeLabel}`);
    }
  } else {
    lines.push('- 경쟁사만 인용받은 도메인이 없습니다.');
  }
  if (d.sourceBattle.rivalEntityUrl) lines.push(`- GenRank.com 1위 원문: ${d.sourceBattle.rivalEntityUrl}`);
  lines.push('');
  lines.push('### 주간 변화폭');
  lines.push('');
  lines.push(`- ${d.weekly.headline}`);
  if (d.weekly.inclusionRate4w !== null) {
    lines.push(`- 4주 포함률 ${(d.weekly.inclusionRate4w * 100).toFixed(1)}%${d.weekly.windowFrom && d.weekly.windowTo ? ` (${dotDate(d.weekly.windowFrom)} ~ ${dotDate(d.weekly.windowTo)})` : ''} — GenRank.com 4주 합산`);
  }
  lines.push(`- ${d.weekly.note}`);
  lines.push('');

  lines.push(`## 고친 초안 — 초안 충족도 ${evaluation.scoreText}`);
  lines.push('');
  lines.push(`Q. ${sheet.questionText}`);
  lines.push('');
  lines.push(`A. ${draftText.trim()}`);
  lines.push('');
  lines.push('### 충족도 체크 (GenRank.com 실제 데이터 기준)');
  lines.push('');
  for (const item of evaluation.items) {
    const target = item.alternatives.length > 1 ? item.alternatives.join(' · ') : item.target;
    lines.push(`- [${item.matched ? 'O' : 'X'}] ${item.label} — ${target} (${item.hint})`);
  }
  if (evaluation.placeholders.length > 0) {
    lines.push(`- 남은 자리표시자: ${evaluation.placeholders.join(' ')}`);
  }
  lines.push(`- ${evaluation.basisNote}`);
  lines.push('');

  lines.push('## GenRank.com 원문 링크');
  lines.push('');
  lines.push(`- 질문: ${sheet.links.question}`);
  lines.push(`- 브랜드: ${sheet.links.entity}`);
  if (sheet.links.category) lines.push(`- 업종: ${sheet.links.category}`);
  lines.push('');
  lines.push('---');
  lines.push('관찰(GenRank.com API 응답 사실)과 추천·초안(가설)을 나눠 읽습니다. AI 추천은 품질·판매 순위가 아닙니다.');
  lines.push('');

  const safeBrand = (brand.slug || brand.id || 'brand').replace(/[\\/:*?"<>|\s]+/g, '-');
  const filename = `ai-chwijae-note-${safeBrand}-${sheet.questionSlug}-report.md`;
  return { filename, content: lines.join('\n'), shareUrl };
}

/** 화면의 한 줄 요약과 같은 규칙 — redpen.ts 의 redpenSummary 와 같은 문구를 만든다(순환 import 없이). */
function redpenSummaryLine(sheet: RedPenSheet): string {
  const total = sheet.lines.length;
  const called = sheet.callerCount;
  const parts: string[] = [];
  if (sheet.source === 'stats') parts.push('4주 통계');
  parts.push(`AI ${total}곳 중 ${called}곳 언급`);
  if (called === 0) {
    parts.push('전부 누락');
  } else if (called === total) {
    const rank1 = sheet.lines.filter((l) => l.usRank === 1).length;
    if (rank1 === total) parts.push(`${total}곳 모두 1위`);
    else if (rank1 > 0) parts.push(`${rank1}곳 1위`);
  } else if (sheet.missedNames.length > 0) {
    parts.push(`${sheet.missedNames.join('·')} 누락`);
  }
  const split = sheet.marks.find((m) => m.id === 'split');
  if (split) {
    const m = split.label.match(/(\d+)갈래/);
    parts.push(m ? `1위 진술 ${m[1]}갈래` : '진술 불일치');
  }
  return parts.join(' · ');
}

/** 화면·리포트에 쓰는 숫자 포맷 재수출(테스트 편의). */
export { formatNumber };
