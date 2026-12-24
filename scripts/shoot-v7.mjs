// AI 취재노트 v7.0 「70점대 돌파 전면 업그레이드」 검증 + 스크린샷 스크립트
// 실행 예:
//   PATH=/workspace/.cache/node-v24.24.0-linux-x64/bin:$PATH \
//   LD_LIBRARY_PATH=/workspace/.cache/pw-libs/usr/lib/x86_64-linux-gnu \
//   node scripts/shoot-v7.mjs
// 사전 조건: next start -p 3123 (GENRANK_API_KEY 없이 = 저장된 2026-52주 스냅샷 모드)
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const require = createRequire('/workspace/.cache/pw/');
const { chromium } = require('playwright');

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BASE = process.env.BASE ?? 'http://localhost:3123';
const OUT = process.env.OUT ?? path.resolve(__dirname, '../docs/screenshots-v7');
const EXEC = process.env.CHROME ?? '/workspace/.cache/pw-browsers/chromium_headless_shell-1187/chrome-linux/headless_shell';
fs.mkdirSync(OUT, { recursive: true });

const FORBIDDEN = ['한눈에 보기', '인사이트', 'AI 코파일럿', '대시보드', '불렀다'];
const EMOJI = /\p{Extended_Pictographic}/gu;
const stripArrows = (s) => s.replace(/[\u2190-\u21FF\u25A0-\u25FF]/g, '');

const results = [];
const consoleErrors = [];
const failedRequests = [];
const log = (step, detail) => {
  const line = `${step}: ${detail}`;
  results.push(line);
  console.log(line);
};
let hardFail = 0;
const check = (step, ok, detail) => {
  if (!ok) hardFail += 1;
  log(step, `${ok ? 'ok' : 'FAIL'}${detail !== undefined ? ` — ${detail}` : ''}`);
};

const browser = await chromium.launch({
  headless: true,
  executablePath: EXEC,
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--font-render-hinting=none'],
});

function attach(page, label) {
  page.on('console', (m) => {
    if (m.type() === 'error') consoleErrors.push(`${label} console: ${m.text()}`);
  });
  page.on('pageerror', (e) => consoleErrors.push(`${label} pageerror: ${e.message}`));
  page.on('requestfailed', (req) => {
    const url = req.url();
    const err = req.failure()?.errorText ?? '';
    if (url.includes('_rsc=') && err.includes('ERR_ABORTED')) return;
    failedRequests.push(`${label} failed: ${url} ${err}`);
  });
  page.on('response', (res) => {
    if (res.status() >= 400) failedRequests.push(`${label} http ${res.status()}: ${res.url()}`);
  });
}

async function metrics(page) {
  return await page.evaluate(() => {
    const doc = document.documentElement;
    const overflow = doc.scrollWidth - window.innerWidth;
    const text = document.body.innerText;
    return {
      overflow,
      text,
      w: window.innerWidth,
      h: window.innerHeight,
      penMarks: document.querySelectorAll('.pen-marked').length,
      penNotes: document.querySelectorAll('.pen-note').length,
      pending: document.querySelectorAll('li.pen-pending').length,
      revealed: document.querySelectorAll('li[data-pen-row]:not(.pen-pending)').length,
    };
  });
}

function forbiddenHits(text) {
  const hits = FORBIDDEN.filter((w) => text.includes(w));
  if (stripArrows(text).match(EMOJI)) hits.push('emoji');
  return hits;
}

async function waitRevealed(page, timeout = 8000) {
  await page.waitForFunction(() => document.querySelectorAll('li[data-pen-row]:not(.pen-pending)').length > 0, { timeout });
}
async function waitSettled(page, timeout = 8000) {
  await page.waitForFunction(
    () => {
      const pending = (el) => el.closest('li.pen-pending') !== null;
      const strokes = Array.from(document.querySelectorAll('.pen-marked .pen-stroke, .pen-bar .pen-stroke, .pen-note .pen-stroke')).filter((s) => !pending(s));
      const notes = Array.from(document.querySelectorAll('.pen-note')).filter((n) => !pending(n));
      const strokesOk = strokes.every((s) => {
        const cs = getComputedStyle(s);
        return cs.animationName === 'none' || parseFloat(cs.strokeDashoffset) <= 0.001;
      });
      const notesOk = notes.every((n) => parseFloat(getComputedStyle(n).opacity) >= 0.999);
      const running = document.getAnimations().filter(
        (a) => a.playState === 'running' && (a.animationName === 'pen-stroke-draw' || a.animationName === 'pen-note-in'),
      ).length;
      return strokesOk && notesOk && running === 0;
    },
    { timeout },
  );
}

async function draftState(page) {
  return await page.evaluate(() => {
    const scoreEl = document.querySelector('[data-draft-score]');
    const items = Array.from(document.querySelectorAll('[data-criterion]')).map((el) => ({
      id: el.getAttribute('data-criterion'),
      matched: el.getAttribute('data-matched') === 'true',
    }));
    const badge = document.querySelector('[data-notebook-badge]');
    const ta = document.querySelector('[data-draft-editor]');
    return {
      scoreText: scoreEl ? scoreEl.innerText.replace(/\s+/g, ' ').trim() : null,
      items,
      matched: items.filter((i) => i.matched).length,
      total: items.length,
      badgeKind: badge ? badge.getAttribute('data-notebook-badge') : null,
      badgeText: badge ? badge.innerText.replace(/\s+/g, ' ').trim() : null,
      text: ta ? ta.value : null,
    };
  });
}

/* ------------------------------------------------------------------ */
/* 1. 데스크톱 1440×1000 — 홈 빨간펜 + 파생 지표 칩 + 수첩 첫 기록      */
/* ------------------------------------------------------------------ */
const desktop = await browser.newContext({
  viewport: { width: 1440, height: 1000 },
  deviceScaleFactor: 1,
  locale: 'ko-KR',
  permissions: ['clipboard-read', 'clipboard-write'],
  acceptDownloads: true,
});
const page = await desktop.newPage();
attach(page, 'desktop');

const homeRes = await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded', timeout: 60000 });
log('desktop.home.http', homeRes?.status() ?? 'n/a');
await page.waitForSelector('.pen-marked .pen-stroke', { timeout: 30000 });
await page.evaluate(() => document.fonts.ready.then(() => true)).catch(() => {});
await waitRevealed(page);
await waitSettled(page);

let m = await metrics(page);
check('home.h1', m.text.includes('“합리적인 가격의 네트워크 치과 브랜드는?”'), '');
check('home.defaultRedpen', (await page.getByRole('tab', { name: '빨간펜', exact: true }).getAttribute('aria-selected')) === 'true');
check('home.circleMarks6', m.penMarks === 6 && m.penNotes === 6, `marks ${m.penMarks} notes ${m.penNotes}`);
check('home.overflow0', m.overflow === 0, `${m.overflow}`);
check('home.forbidden0', forbiddenHits(m.text).length === 0, forbiddenHits(m.text).join(','));

// v7 파생 지표 — 요약 줄의 1줄 핵심 지표 (접지 않아도 보인다)
const chips = await page.evaluate(() => {
  const el = document.querySelector('[data-derived-chips]');
  return el ? el.innerText.replace(/\s+/g, ' ').trim() : null;
});
log('derived.chips', chips);
check('derived.chipsVisible', Boolean(chips) && chips.includes('일관성 100') && chips.includes('출처 쟁탈 5곳') && chips.includes('주간 변동 없음(2위)'), chips);

// 수첩 첫 기록 배지
let d = await page.evaluate(() => {
  const b = document.querySelector('[data-notebook-badge]');
  return b ? { kind: b.getAttribute('data-notebook-badge'), text: b.innerText.replace(/\s+/g, ' ').trim() } : null;
});
log('notebook.firstBadge', JSON.stringify(d));
check('notebook.firstRecord', d?.kind === 'first' && d.text.includes('첫 기록 저장됨') && d.text.includes('2위') && d.text.includes('언급 32/104회') && d.text.includes('충족도 2/5'), JSON.stringify(d));

// JSON-LD 구조화 데이터
const jsonLd = await page.evaluate(() => {
  const nodes = Array.from(document.querySelectorAll('script[type="application/ld+json"]')).map((s) => {
    try {
      return JSON.parse(s.textContent);
    } catch {
      return null;
    }
  }).filter(Boolean);
  const types = nodes.flatMap((n) => (n['@graph'] ? n['@graph'].map((g) => g['@type']) : [n['@type']]));
  return { count: nodes.length, types };
});
log('seo.jsonld', JSON.stringify(jsonLd));
check('seo.jsonldTypes', jsonLd.types.includes('WebApplication') && jsonLd.types.includes('SoftwareApplication'), jsonLd.types.join(','));

await page.screenshot({ path: path.join(OUT, '01-home-redpen.png') });
log('shot', '01-home-redpen.png');

/* ------------------------------------------------------------------ */
/* 2. 고친 초안 실시간 빨간펜 재첨삭 — 2/5 → 5/5 (X → O 전환)          */
/* ------------------------------------------------------------------ */
await page.getByRole('tab', { name: '고친 초안', exact: true }).click();
await page.waitForSelector('[data-draft-editor]', { timeout: 10000 });
await page.waitForTimeout(500);

const before = await draftState(page);
log('draft.before', JSON.stringify({ score: before.scoreText, matched: before.matched, total: before.total, badge: before.badgeKind }));
check('draft.beforeScore', before.scoreText?.includes('2/5') && before.matched === 2 && before.total === 5, before.scoreText);
check('draft.beforeMatchedIds', before.items.filter((i) => i.matched).map((i) => i.id).join(',') === 'brand,keyword:0', before.items.filter((i) => i.matched).map((i) => i.id).join(','));
check('draft.beforeChecklist', before.badgeKind === 'first' || before.badgeKind === null, before.badgeKind ?? 'null');

// 기준 카드 전체가 보이도록 기사 영역 클립 좌표 (스크롤 맨 위로)
await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
await page.waitForTimeout(120);
const beforeClip = await page.locator('article').boundingBox();
await page.screenshot({ path: path.join(OUT, '02b-draft-before.png'), clip: { x: Math.max(0, beforeClip.x), y: Math.max(0, beforeClip.y), width: Math.min(1440, beforeClip.width), height: Math.min(1000, beforeClip.height + 300) } });
log('shot', '02b-draft-before.png');

// 부족한 항목(핵심 기준어 '합리적' · 경쟁사만 인용한 출처 · [대괄호] 4개)을 사용자가 직접 채운다
const editedText = before.text
  .replace('대한민국의 대형 치과 네트워크로', '합리적인 가격의 대한민국 대형 치과 네트워크로')
  .replace('[주소]', '서울시 강남구 테헤란로 1')
  .replace('[영업·진료 시간]', '평일 10시~19시')
  .replace('[대표 항목과 가격]', '스케일링 3만 원')
  .replace('[전화번호 또는 예약 링크]', '02-0000-0000')
  .replace('예약과 문의는', 'goodhosrank.com에 소개된 것처럼 예약과 문의는');
await page.locator('[data-draft-editor]').fill(editedText);
await page.waitForTimeout(650);

const after = await draftState(page);
log('draft.after', JSON.stringify({ score: after.scoreText, matched: after.matched, total: after.total, badge: after.badgeKind, badgeText: after.badgeText }));
check('draft.afterScore', after.scoreText?.includes('2/5') && after.scoreText?.includes('5/5') && after.matched === 5 && after.total === 5, after.scoreText);
check('draft.afterAllMatched', after.items.every((i) => i.matched), JSON.stringify(after.items));
check('draft.notebookFirstBadgeLive', after.badgeKind === 'first' && after.badgeText.includes('충족도 5/5'), after.badgeText);

// O 표시(손그림 동그라미 체크) SVG 가 모든 충족 항목에 그려졌는지
const checkMarks = await page.evaluate(() => ({
  circleChecks: document.querySelectorAll('[data-criterion][data-matched="true"] svg .pen-stroke').length,
  crosses: document.querySelectorAll('[data-criterion][data-matched="false"] svg .pen-stroke').length,
  placeholderNote: document.body.innerText.includes('자리표시자 0개'),
}));
log('draft.marks', JSON.stringify(checkMarks));
check('draft.circleCheckDrawing', checkMarks.circleChecks >= 5 * 2, `pen-stroke ${checkMarks.circleChecks}`);
check('draft.placeholderCleared', checkMarks.placeholderNote === true, JSON.stringify(checkMarks));

await page.waitForTimeout(150);
await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
await page.waitForTimeout(120);
const afterClip = await page.locator('article').boundingBox();
await page.screenshot({ path: path.join(OUT, '02c-draft-after.png'), clip: { x: Math.max(0, afterClip.x), y: Math.max(0, afterClip.y), width: Math.min(1440, afterClip.width), height: Math.min(1000, afterClip.height + 300) } });
log('shot', '02c-draft-after.png');

// before/after 세로 합성 → 02-draft-interactive-redpen.png
try {
  execFileSync('python3', [
    '-c',
    `from PIL import Image
a = Image.open(r"${path.join(OUT, '02b-draft-before.png')}")
b = Image.open(r"${path.join(OUT, '02c-draft-after.png')}")
w = max(a.width, b.width)
out = Image.new('RGB', (w, a.height + b.height + 10), (184, 50, 39))
out.paste(a, (0, 0))
out.paste(b, (0, a.height + 10))
out.save(r"${path.join(OUT, '02-draft-interactive-redpen.png')}")
print('composed', out.size)`,
  ]);
  log('shot', '02-draft-interactive-redpen.png (before 2/5 ↑ / after 5/5 ↓ 세로 합성)');
} catch (error) {
  log('compose.error', String(error));
}

// 새로고침해도 고친 초안·충족도가 localStorage 수첩에 남아 복원된다
await page.reload({ waitUntil: 'domcontentloaded' });
await page.waitForSelector('.pen-marked .pen-stroke', { timeout: 30000 });
await waitRevealed(page);
await waitSettled(page);
await page.getByRole('tab', { name: '고친 초안', exact: true }).click();
await page.waitForSelector('[data-draft-editor]', { timeout: 10000 });
await page.waitForTimeout(500);
const restored = await draftState(page);
log('draft.restored', JSON.stringify({ score: restored.scoreText, matched: restored.matched, badge: restored.badgeKind, sameText: restored.text === editedText }));
check('draft.persisted', restored.matched === 5 && restored.text === editedText && restored.scoreText?.includes('5/5'), restored.scoreText);
check('draft.restoredBadgeSame', restored.badgeKind === 'same' && restored.badgeText.includes('지난 열람과 같음'), restored.badgeText);

// 다음 방문(새로고침 = 다시 열기): 이전에 5/5 로 저장된 기록이 '지난 열람' 기준이 된다
await page.locator('[data-draft-editor]').fill(before.text);
await page.waitForTimeout(600);
const liveBadge = await page.evaluate(() => {
  const b = document.querySelector('[data-notebook-badge]');
  return b ? { kind: b.getAttribute('data-notebook-badge'), text: b.innerText.replace(/\s+/g, ' ').trim() } : null;
});
log('notebook.changedBadge', JSON.stringify(liveBadge));
check('notebook.changedBadgeShown', liveBadge?.kind === 'changed' && liveBadge.text.includes('수첩 지난 열람 대비') && liveBadge.text.includes('충족도 5/5→2/5'), JSON.stringify(liveBadge));

// 원래 고친 초안(5/5)으로 다시 채우면 배지는 '지난 열람과 같음'으로 돌아온다
await page.locator('[data-draft-editor]').fill(editedText);
await page.waitForTimeout(600);
const backBadge = await page.evaluate(() => {
  const b = document.querySelector('[data-notebook-badge]');
  return b ? { kind: b.getAttribute('data-notebook-badge'), text: b.innerText.replace(/\s+/g, ' ').trim() } : null;
});
log('notebook.backToSameBadge', JSON.stringify(backBadge));
check('notebook.backToSameBadge', backBadge?.kind === 'same' && backBadge.text.includes('충족도 5/5'), JSON.stringify(backBadge));
await page.getByRole('tab', { name: '빨간펜', exact: true }).click();
await waitRevealed(page);
await waitSettled(page);
await page.waitForTimeout(400);

/* ------------------------------------------------------------------ */
/* 3. 파생 지표 펼침 카드 — 시각 바·스파크라인                          */
/* ------------------------------------------------------------------ */
await page.locator('[data-sheet-summary]').click();
await page.waitForSelector('[data-derived-cards]', { timeout: 10000 });
await page.waitForTimeout(250);
const cards = await page.evaluate(() => {
  const get = (k) => {
    const el = document.querySelector(`[data-derived-card="${k}"]`);
    return el ? el.innerText.replace(/\s+/g, ' ').trim() : null;
  };
  return {
    consistency: get('consistency'),
    source: get('source'),
    weekly: get('weekly'),
    sparkSvg: document.querySelectorAll('[data-derived-card="weekly"] svg path').length,
    bars: document.querySelectorAll('[data-derived-card] span[style*="width"]').length,
  };
});
log('derived.cards', JSON.stringify({ consistency: cards.consistency?.slice(0, 90), source: cards.source?.slice(0, 110), weekly: cards.weekly?.slice(0, 120), sparkSvg: cards.sparkSvg, bars: cards.bars }));
check('derived.consistencyCard', cards.consistency?.includes('AI 일관성 지수') && cards.consistency.includes('100') && cards.consistency.includes('일관성 = 100 × (1 − H / ln 6)'), cards.consistency?.slice(0, 80));
check('derived.sourceCard', cards.source?.includes('출처 쟁탈전') && cards.source.includes('goodhosrank.com') && cards.source.includes('10회') && cards.source.includes('GenRank 원문'), cards.source?.slice(0, 80));
check('derived.weeklyCard', cards.weekly?.includes('주간 변화폭') && cards.weekly.includes('지난주와 같은 2위') && cards.weekly.includes('4주 합산'), cards.weekly?.slice(0, 90));
check('derived.visuals', cards.sparkSvg >= 2 && cards.bars >= 4, `spark paths ${cards.sparkSvg}, bars ${cards.bars}`);

await page.locator('[data-derived-cards]').scrollIntoViewIfNeeded();
await page.waitForTimeout(150);
await page.screenshot({ path: path.join(OUT, '03-derived-metrics-expanded.png') });
log('shot', '03-derived-metrics-expanded.png');

/* ------------------------------------------------------------------ */
/* 4. 교정지 안 슬림 현장검증 — /api/audit 실시간 URL 진단              */
/* ------------------------------------------------------------------ */
await page.getByRole('button', { name: /내 페이지도 빨간펜으로 진단/ }).click();
await page.waitForSelector('[data-inline-audit] input', { timeout: 10000 });
await page.locator('[data-inline-audit] input').fill('https://example.com');
await page.getByRole('button', { name: '빨간펜 진단', exact: true }).click();
await page.waitForSelector('[data-inline-audit-result]', { timeout: 30000 });
await page.waitForTimeout(300);
const audit = await page.evaluate(() => {
  const res = document.querySelector('[data-inline-audit-result]');
  return res ? res.innerText.replace(/\s+/g, ' ').trim() : null;
});
log('inlineAudit.result', audit?.slice(0, 220));
check('inlineAudit.urlMode', Boolean(audit) && audit.includes('빨간펜 진단 · 실시간 URL 진단') && audit.includes('https://example.com') && /점 · [A-D]/.test(audit) && audit.includes('보강 후'), audit?.slice(0, 140));
check('inlineAudit.fullLink', audit.includes('전체 진단 열기 — JSON-LD·FAQ 코드까지'), '');

await page.locator('[data-inline-audit]').scrollIntoViewIfNeeded();
await page.waitForTimeout(150);
await page.screenshot({ path: path.join(OUT, '04-url-audit-redpen.png') });
log('shot', '04-url-audit-redpen.png');

/* ------------------------------------------------------------------ */
/* 5. 재방문·공유 장치 — .md 내보내기 · 공유 URL 복사 · .ics 리마인더     */
/* ------------------------------------------------------------------ */
// 공유 URL 복사
await page.locator('[data-action="share"]').click();
await page.waitForTimeout(250);
const shareFeedback = await page.evaluate(() => document.querySelector('[data-sheet-actions-feedback]')?.innerText ?? '');
const clipShare = await page.evaluate(() => navigator.clipboard.readText()).catch(() => '');
log('export.share', JSON.stringify({ feedback: shareFeedback.slice(0, 120), clip: clipShare }));
check('export.shareUrlCopied', clipShare === `${BASE}/?brand=${encodeURIComponent('유디치과')}&q=dental-network-brands-affordable`, clipShare);
check('export.shareFeedback', shareFeedback.includes('공유 URL 복사됨'), shareFeedback.slice(0, 80));

// .md 리포트 내려받기
const [mdDownload] = await Promise.all([
  page.waitForEvent('download', { timeout: 15000 }),
  page.locator('[data-action="md"]').click(),
]);
const mdPath = path.join(OUT, 'demo-report.md');
await mdDownload.saveAs(mdPath);
const mdText = fs.readFileSync(mdPath, 'utf8');
log('export.md', `${mdDownload.suggestedFilename()} · ${mdText.length}자`);
check('export.mdDownloaded', mdDownload.suggestedFilename().endsWith('-report.md') && mdText.includes('# AI 취재노트 교정 리포트 — 유디치과'), mdDownload.suggestedFilename());
check('export.mdContent', mdText.includes('## 고친 초안 — 초안 충족도 5/5') && mdText.includes('goodhosrank.com에 소개된 것처럼') && mdText.includes('### AI 일관성 지수 100 / 100') && mdText.includes('https://www.genrank.com/ko-kr/q/dental-network-brands-affordable'), '');

// .ics 주간 리마인더 내려받기
const [icsDownload] = await Promise.all([
  page.waitForEvent('download', { timeout: 15000 }),
  page.locator('[data-action="ics"]').click(),
]);
const icsPath = path.join(OUT, 'demo-reminder.ics');
await icsDownload.saveAs(icsPath);
const icsText = fs.readFileSync(icsPath, 'utf8');
const icsUnfolded = icsText.replace(/\r\n /g, '');
log('export.ics', `${icsDownload.suggestedFilename()} · ${icsText.length}자`);
check('export.icsDownloaded', icsDownload.suggestedFilename().endsWith('.ics'), icsDownload.suggestedFilename());
check(
  'export.icsContent',
  icsUnfolded.includes('SUMMARY:AI 취재노트 새 발행호 확인 — 유디치과') &&
    icsUnfolded.includes('DTSTART:20261226T150000Z') &&
    icsUnfolded.includes('RRULE:FREQ=WEEKLY') &&
    icsUnfolded.includes(`URL:${BASE}/?brand=`),
  icsUnfolded.match(/DTSTART:[^\r\n]+/)?.[0] ?? '',
);

await page.waitForTimeout(250);
await page.locator('article footer').scrollIntoViewIfNeeded();
await page.waitForTimeout(120);
const footerBox2 = await page.locator('article footer').boundingBox();
await page.screenshot({
  path: path.join(OUT, '06-demo-export-ics.png'),
  clip: { x: Math.max(0, footerBox2.x - 8), y: Math.max(0, footerBox2.y - 70), width: Math.min(1440, footerBox2.width + 16), height: Math.min(1000 - Math.max(0, footerBox2.y - 70), footerBox2.height + 90) },
});
log('shot', '06-demo-export-ics.png');

/* ------------------------------------------------------------------ */
/* 6. 공유 URL 로 열기 — ?brand=유디치과&q=사랑니 질문                   */
/* ------------------------------------------------------------------ */
await page.goto(`${BASE}/?brand=${encodeURIComponent('유디치과')}&q=health-dental-best-wisdom-tooth`, { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForSelector('.pen-marked .pen-stroke', { timeout: 30000 });
await waitRevealed(page);
await waitSettled(page);
const shared = await page.evaluate(() => ({
  h1: document.querySelector('h1')?.innerText ?? '',
  select: document.querySelector('#rp-question')?.value ?? '',
  og: document.querySelector('meta[property="og:image"]')?.getAttribute('content') ?? '',
  ogTitle: document.querySelector('meta[property="og:title"]')?.getAttribute('content') ?? '',
}));
log('share.open', JSON.stringify(shared));
check('share.opensQuestion', shared.h1.includes('사랑니 발치 잘하는 치과 추천해 줘') && shared.select === 'health-dental-best-wisdom-tooth', `${shared.h1} / ${shared.select}`);
check('share.dynamicOg', shared.og.includes('/api/og?brand=42b4fe17-bb5f-47cf-b74a-ddcb6737f80f') && shared.og.includes('q=health-dental-best-wisdom-tooth'), shared.og);
m = await metrics(page);
check('share.overflow0', m.overflow === 0, `${m.overflow}`);

// 노트 상세 페이지 — 동적 og:image + 현장검증 탭 바로 열기(?tab=audit)
const noteRes = await page.goto(`${BASE}/note/42b4fe17-bb5f-47cf-b74a-ddcb6737f80f?demo=1&tab=audit`, { waitUntil: 'domcontentloaded', timeout: 60000 });
log('note.http', noteRes?.status() ?? 'n/a');
await page.waitForSelector('#panel-audit', { timeout: 20000 });
await page.waitForTimeout(800);
const noteMeta = await page.evaluate(() => ({
  og: document.querySelector('meta[property="og:image"]')?.getAttribute('content') ?? '',
  auditVisible: document.querySelector('#panel-audit')?.className ?? '',
}));
log('note.meta', JSON.stringify(noteMeta));
check('note.dynamicOg', noteMeta.og.includes('/api/og?brand=42b4fe17-bb5f-47cf-b74a-ddcb6737f80f'), noteMeta.og);
check('note.auditTabDirect', noteMeta.auditVisible === '', noteMeta.auditVisible);

// 노트 상세의 빨간펜 탭도 v7 기능(파생 지표 칩·고친 초안·수첩 배지) 그대로 동작
await page.goto(`${BASE}/note/42b4fe17-bb5f-47cf-b74a-ddcb6737f80f?demo=1`, { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForSelector('.pen-marked .pen-stroke', { timeout: 30000 });
await waitRevealed(page);
await waitSettled(page);
const noteChips = await page.evaluate(() => document.querySelector('[data-derived-chips]')?.innerText.replace(/\s+/g, ' ').trim() ?? '');
check('note.chipsVisible', noteChips.includes('일관성 100') && noteChips.includes('출처 쟁탈 5곳'), noteChips);
await page.getByRole('tab', { name: '고친 초안', exact: true }).click();
await page.waitForSelector('[data-draft-editor]', { timeout: 10000 });
await page.waitForTimeout(450);
const noteDraft = await draftState(page);
log('note.draft', JSON.stringify({ score: noteDraft.scoreText, matched: noteDraft.matched }));
check('note.draftInteractive', noteDraft.total === 5 && noteDraft.matched === 5 && noteDraft.scoreText.includes('5/5'), noteDraft.scoreText);
const noteOverflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
check('note.draftOverflow0', noteOverflow === 0, `${noteOverflow}`);
// '전체 진단 열기'를 누르면 현장검증 탭으로 전환되는지
await page.getByRole('tab', { name: /빨간펜 첨삭기/ }).click();
await page.waitForTimeout(400);
await page.getByRole('button', { name: /내 페이지도 빨간펜으로 진단/ }).click();
await page.locator('[data-inline-audit] input').fill('https://example.com');
await page.getByRole('button', { name: '빨간펜 진단', exact: true }).click();
await page.waitForSelector('[data-inline-audit-result]', { timeout: 30000 });
await page.getByRole('button', { name: /전체 진단 열기/ }).click();
await page.waitForSelector('#panel-audit', { timeout: 10000 });
const auditTabActive = await page.evaluate(() => document.querySelector('#panel-audit')?.className === '' && document.querySelector('#tab-audit')?.getAttribute('aria-selected') === 'true');
check('note.openAuditFromSheet', auditTabActive, String(auditTabActive));

log('desktop.consoleErrors', consoleErrors.length);

/* ------------------------------------------------------------------ */
/* 7. 모바일 390×844                                                    */
/* ------------------------------------------------------------------ */
const mobile = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  locale: 'ko-KR',
  isMobile: true,
  hasTouch: true,
});
const mp = await mobile.newPage();
attach(mp, 'mobile');
await mp.goto(`${BASE}/`, { waitUntil: 'domcontentloaded', timeout: 60000 });
await mp.waitForSelector('.pen-marked .pen-stroke', { timeout: 30000 });
await waitRevealed(mp);
await waitSettled(mp);
let mm = await metrics(mp);
check('mobile.marks', mm.penMarks === 6 && mm.penNotes === 6, `marks ${mm.penMarks} notes ${mm.penNotes}`);
check('mobile.overflow0', mm.overflow === 0, `${mm.overflow}`);
check('mobile.forbidden0', forbiddenHits(mm.text).length === 0, forbiddenHits(mm.text).join(','));
const mChips = await mp.evaluate(() => document.querySelector('[data-derived-chips]')?.innerText.replace(/\s+/g, ' ').trim() ?? '');
check('mobile.chipsVisible', mChips.includes('일관성 100') && mChips.includes('출처 쟁탈 5곳'), mChips);
await mp.screenshot({ path: path.join(OUT, '05-mobile.png') });
log('shot', '05-mobile.png');

await mp.getByRole('tab', { name: '고친 초안', exact: true }).click();
await mp.waitForSelector('[data-draft-editor]', { timeout: 10000 });
await mp.waitForTimeout(500);
mm = await metrics(mp);
check('mobile.draftOverflow0', mm.overflow === 0 && mm.text.includes('초안 충족도:'), `${mm.overflow}`);
const mDraft = await draftState(mp);
log('mobile.draft', JSON.stringify({ score: mDraft.scoreText, matched: mDraft.matched }));

await mp.getByRole('tab', { name: '원본', exact: true }).click();
await mp.waitForTimeout(400);
mm = await metrics(mp);
check('mobile.originalOverflow0', mm.overflow === 0, `${mm.overflow}`);

/* ------------------------------------------------------------------ */
/* 8. prefers-reduced-motion                                            */
/* ------------------------------------------------------------------ */
const reduced = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: 'ko-KR', reducedMotion: 'reduce' });
const rp = await reduced.newPage();
attach(rp, 'reduced');
await rp.goto(`${BASE}/`, { waitUntil: 'domcontentloaded', timeout: 60000 });
await rp.waitForSelector('.pen-marked .pen-stroke', { timeout: 30000 });
const rm = await rp.evaluate(() => {
  const strokes = Array.from(document.querySelectorAll('.pen-marked .pen-stroke, .pen-bar .pen-stroke'));
  const notes = Array.from(document.querySelectorAll('.pen-note'));
  return {
    strokesInstant: strokes.every((s) => {
      const cs = getComputedStyle(s);
      return cs.animationName === 'none' && parseFloat(cs.strokeDashoffset) <= 0.001;
    }),
    notesVisible: notes.length > 0 && notes.every((n) => parseFloat(getComputedStyle(n).opacity) === 1 && getComputedStyle(n).animationName === 'none'),
  };
});
log('reducedMotion', JSON.stringify(rm));
check('reduced.instant', rm.strokesInstant && rm.notesVisible, JSON.stringify(rm));

/* ------------------------------------------------------------------ */
/* 결과 요약                                                           */
/* ------------------------------------------------------------------ */
log('console.errors', consoleErrors.length);
if (consoleErrors.length) console.log(consoleErrors.join('\n'));
log('request.failures', failedRequests.length);
if (failedRequests.length) console.log(failedRequests.join('\n'));
log('hardFails', hardFail);

fs.writeFileSync(path.join(OUT, 'verify-log.txt'), results.join('\n') + '\n');

await browser.close();
if (consoleErrors.length > 0 || failedRequests.length > 0 || hardFail > 0) process.exitCode = 1;
