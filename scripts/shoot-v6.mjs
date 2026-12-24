// AI 취재노트 v6 「AI 답변 빨간펜 첨삭기」 스크린샷 + 검증 스크립트
// 실행 예:
//   PATH=/workspace/.cache/node-v24.24.0-linux-x64/bin:$PATH \
//   LD_LIBRARY_PATH=/workspace/.cache/pw-libs/usr/lib/x86_64-linux-gnu \
//   node scripts/shoot-v6.mjs
// 사전 조건: next start -p 3123 (GENRANK_API_KEY 없이 = 저장된 2026-52주 스냅샷 모드)
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire('/workspace/.cache/pw/');
const { chromium } = require('playwright');

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BASE = process.env.BASE ?? 'http://localhost:3123';
const OUT = process.env.OUT ?? path.resolve(__dirname, '../docs/screenshots-v6');
const EXEC = process.env.CHROME ?? '/workspace/.cache/pw-browsers/chromium_headless_shell-1187/chrome-linux/headless_shell';
fs.mkdirSync(OUT, { recursive: true });

const results = [];
const consoleErrors = [];
const failedRequests = [];
const log = (step, detail) => {
  const line = `${step}: ${detail}`;
  results.push(line);
  console.log(line);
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

async function settle(page, extraMs = 500) {
  await page.waitForLoadState('networkidle').catch(() => {});
  await page.evaluate(() => document.fonts.ready.then(() => true)).catch(() => {});
  await page.waitForTimeout(extraMs);
}

async function metrics(page) {
  return await page.evaluate(() => {
    const doc = document.documentElement;
    const overflow = doc.scrollWidth - window.innerWidth;
    let tiny = 0;
    const tinySamples = [];
    for (const el of document.querySelectorAll('body *')) {
      const style = getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden') continue;
      const size = parseFloat(style.fontSize);
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0 && size > 0 && size < 10) {
        tiny++;
        if (tinySamples.length < 5) tinySamples.push(`${el.tagName}:${size}:${(el.textContent || '').slice(0, 20)}`);
      }
    }
    const svgs = document.querySelectorAll('svg.pen-svg, svg .pen-stroke').length;
    return {
      overflow,
      tiny,
      tinySamples,
      penStrokes: svgs,
      title: document.title,
      h1: document.querySelector('h1')?.innerText ?? '',
      text: document.body.innerText,
      w: window.innerWidth,
      h: window.innerHeight,
    };
  });
}

async function shot(page, name, opts = {}) {
  await page.screenshot({ path: path.join(OUT, name), ...opts });
  log('shot', name);
}

/* ------------------------------------------------------------------ */
/* 1. 데스크톱 1440×1000                                               */
/* ------------------------------------------------------------------ */
const desktop = await browser.newContext({
  viewport: { width: 1440, height: 1000 },
  deviceScaleFactor: 1,
  locale: 'ko-KR',
  permissions: ['clipboard-read', 'clipboard-write'],
});
const page = await desktop.newPage();
attach(page, 'desktop');

// ---------- HOME ----------
const homeRes = await page.goto(`${BASE}/`, { waitUntil: 'networkidle', timeout: 60000 });
await settle(page, 1900); // 빨간펜 획 애니메이션 완료 대기
let m = await metrics(page);
log('desktop.home.http', homeRes?.status() ?? 'n/a');
log('desktop.home.h1', m.h1.replace(/\n/g, ' '));
log('desktop.home.defaultMode', m.text.includes('② 응답 원문에서 확인되는 사실에만 빨간펜 첨삭이 그어집니다'));
log('desktop.home.source', m.text.includes('출처: GenRank.com'));
log('desktop.home.edition', m.text.includes('2026-52주') && m.text.includes('2026.12.20') && m.text.includes('Methodology 7.2') && m.text.includes('다음 에디션 2026.12.27'));
log('desktop.home.penStrokes', m.penStrokes);
log('desktop.home.overflow', m.overflow);
log('desktop.home.tiny', `${m.tiny} ${m.tinySamples.join(' | ')}`);
await shot(page, '02-home-redpen-desktop.png');

// 검증: 눌러 보는 3단 스위치 — ① 원본 응답
await page.getByRole('tab', { name: /원본 응답/ }).click();
await page.waitForTimeout(450);
m = await metrics(page);
log('desktop.home.modeOriginal', m.text.includes('① GenRank.com 2026-52주 응답 원문') && m.text.includes('부른 브랜드') && m.text.includes('인용'));
log('desktop.home.original.overflow', m.overflow);
log('desktop.home.original.tiny', m.tiny);
await shot(page, '01-home-original-desktop.png');

// ② 빨간펜 첨삭 (다시 눌러 애니메이션 재확인)
await page.getByRole('tab', { name: /빨간펜 첨삭/ }).click();
await page.waitForTimeout(1900);
m = await metrics(page);
log('desktop.home.redpenMarks', m.text.includes('6곳 모두 유디치과를 1위로 불렀다 — 근거 있음') && m.text.includes('HHI 532') && m.text.includes('사각지대'));
log('desktop.home.redpenStrokes', m.penStrokes);

// ③ 고친 후 초안 + 문장 복사 + 교정수첩 저장 (localStorage)
await page.getByRole('tab', { name: /고친 후 초안/ }).click();
await page.waitForTimeout(450);
m = await metrics(page);
log('desktop.home.draft', m.text.includes('Q. 합리적인 가격의 네트워크 치과 브랜드는?') && m.text.includes('A. 유디치과는') && m.text.includes('[주소]') && m.text.includes('문장 복사') && m.text.includes('교정수첩에 저장'));
await page.getByRole('button', { name: '초안 문장 복사' }).click();
await page.waitForTimeout(300);
const clip = await page.evaluate(() => navigator.clipboard.readText()).catch(() => '');
log('desktop.home.copy', clip.startsWith('Q. 합리적인 가격의 네트워크 치과 브랜드는?\nA. 유디치과는') ? 'ok' : `fail:${clip.slice(0, 40)}`);
await page.getByRole('button', { name: '교정수첩에 저장' }).click();
await page.waitForTimeout(350);
const stored = await page.evaluate(() => window.localStorage.getItem('ai-chwijae-note:notebook:v1') || '');
const storedJson = stored ? JSON.parse(stored) : null;
const nb = storedJson ? Object.values(storedJson.brands)[0] : null;
log('desktop.home.save', nb && nb.checklist?.some((i) => i.id === 'redpen:dental-network-brands-affordable') ? 'ok' : 'fail');
log('desktop.home.saveButton', (await page.getByRole('button', { name: '교정수첩에 저장' }).innerText()).includes('저장됨'));
const afterSave = await metrics(page);
log('desktop.home.notebookBarSync', /유디치과[\s\S]{0,30}마감/.test(afterSave.text) ? 'ok' : 'missing');
await shot(page, '03-home-draft-desktop.png');

// 질문 전환: 사랑니 발치 (0/6 누락) → 빨간펜
await page.getByRole('tab', { name: /사랑니 발치/ }).click();
await page.waitForTimeout(300);
await page.getByRole('tab', { name: /빨간펜 첨삭/ }).click();
await page.waitForTimeout(1900);
m = await metrics(page);
log('desktop.home.questionSwitch', m.text.includes('6곳 모두 유디치과 누락 — 0/6') && m.text.includes('유디치과 누락 — 1위 서울대학교치과병원') && m.text.includes('진술 불일치'));
log('desktop.home.questionSwitch.overflow', m.overflow);

// 브랜드 전환: 서울대학교치과병원 (4/6 혼합)
await page.getByRole('button', { name: /서울대학교치과병원/ }).first().click();
await page.waitForTimeout(1900);
m = await metrics(page);
log('desktop.home.brandSwitch', m.text.includes('서울대학교치과병원') && m.text.includes('6곳 중 4곳만 불렀다 — Claude · 네이버 AI 브리핑 누락') && m.text.includes('AI마다 1위가 2갈래 — 진술 불일치'));
await shot(page, '08-home-redpen-snu-desktop.png');

// ---------- NOTE (유디치과 demo) ----------
await page.goto(`${BASE}/note/42b4fe17-bb5f-47cf-b74a-ddcb6737f80f?demo=1`, { waitUntil: 'networkidle', timeout: 60000 });
await settle(page, 1900);
m = await metrics(page);
log('desktop.note.h1', m.h1);
log('desktop.note.defaultRedpenTab', m.text.includes('빨간펜 첨삭기') && /red-pen proofreader/i.test(m.text) && m.text.includes('② 응답 원문에서 확인되는 사실에만'));
log('desktop.note.source', m.text.includes('출처: GenRank.com'));
log('desktop.note.edition', m.text.includes('2026-52주') && m.text.includes('2026.12.20') && m.text.includes('Methodology 7.2') && m.text.includes('다음 에디션 2026.12.27'));
const tabTexts = await page.locator('[role="tab"]').allInnerTexts();
log('desktop.note.tabs', tabTexts.map((t) => t.replace(/\n/g, ' ')).join(' | '));
log('desktop.note.overflow', m.overflow);
log('desktop.note.tiny', `${m.tiny} ${m.tinySamples.join(' | ')}`);
await shot(page, '04-note-redpen-desktop.png');

// 기존 탭 데이터·딥링크 유지 확인 (순회 후 빨간펜 탭 복귀)
for (const [tabName, needle] of [
  ['1면 · 취재 요약', '1면 톱기사'],
  ['교차취재 · AI 6인', 'AI 6곳이 실제로 우리를 어떻게 소개했나'],
  ['1:1 대조 · 승패', '질문별로 누가 이겼는지 1:1로 대조한다'],
  ['취재원 · 인용 출처', '이 업종에서 실제로 인용된 페이지'],
  ['교정지 · 초안·마감표', '이번 주 마감표를 체크하고'],
  ['현장검증 · 페이지 진단', '우리 페이지를 AI가 실제로 읽을 수 있는지'],
]) {
  await page.getByRole('tab', { name: new RegExp(tabName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')) }).click();
  await page.waitForTimeout(600);
  const t = await metrics(page);
  log(`desktop.note.tab.${tabName}`, t.text.includes(needle) ? `ok(overflow ${t.overflow}, tiny ${t.tiny})` : 'missing');
}
await page.getByRole('tab', { name: /빨간펜 첨삭기/ }).click();
await page.waitForTimeout(800);
const homeLink = await page.locator('a[href*="/ko-kr/q/"], a[href*="/ko-kr/e/"]').count();
log('desktop.note.genrankDeepLinks', homeLink);
const brandHref = await page.locator('main a[href^="https://www.genrank.com/ko-kr/e/"]').first().getAttribute('href').catch(() => '');
const qHref = await page.locator('main a[href^="https://www.genrank.com/ko-kr/q/"]').first().getAttribute('href').catch(() => '');
log('desktop.note.entityDeepLink', brandHref);
log('desktop.note.questionDeepLink', qHref);

// ---------- OG 이미지 ----------
const ogRes = await fetch(`${BASE.replace('localhost', '127.0.0.1')}/opengraph-image`);
const ogBuf = Buffer.from(await ogRes.arrayBuffer());
fs.writeFileSync(path.join(OUT, '07-og-image-v6.png'), ogBuf);
log('og.http', `${ogRes.status} ${ogRes.headers.get('content-type')} ${ogBuf.length}B`);

/* ------------------------------------------------------------------ */
/* 2. 모바일 390×844                                                   */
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
await mp.goto(`${BASE}/`, { waitUntil: 'networkidle', timeout: 60000 });
await settle(mp, 1900);
let mm = await metrics(mp);
log('mobile.home.h1', mm.h1.replace(/\n/g, ' '));
log('mobile.home.overflow', mm.overflow);
log('mobile.home.tiny', `${mm.tiny} ${mm.tinySamples.join(' | ')}`);
log('mobile.home.redpenStrokes', mm.penStrokes);
await shot(mp, '05-home-redpen-mobile.png');

await mp.getByRole('tab', { name: /고친 후 초안/ }).click();
await mp.waitForTimeout(450);
mm = await metrics(mp);
log('mobile.home.draft', mm.text.includes('문장 복사') && mm.text.includes('교정수첩에 저장') ? 'ok' : 'missing');
log('mobile.home.draft.overflow', mm.overflow);
log('mobile.home.draft.tiny', mm.tiny);
await shot(mp, '06-home-draft-mobile.png');

// 모바일에서도 질문 칩 전환 동작
await mp.getByRole('tab', { name: /사랑니 발치/ }).click();
await mp.waitForTimeout(300);
await mp.getByRole('tab', { name: /빨간펜 첨삭/ }).click();
await mp.waitForTimeout(1700);
mm = await metrics(mp);
log('mobile.home.questionSwitch', mm.text.includes('6곳 모두 유디치과 누락 — 0/6'));
log('mobile.home.questionSwitch.overflow', mm.overflow);

/* ------------------------------------------------------------------ */
/* 결과 요약                                                           */
/* ------------------------------------------------------------------ */
log('console.errors', consoleErrors.length);
if (consoleErrors.length) console.log(consoleErrors.join('\n'));
log('request.failures', failedRequests.length);
if (failedRequests.length) console.log(failedRequests.join('\n'));

fs.writeFileSync(path.join(OUT, 'verify-log.txt'), results.join('\n') + '\n');

await browser.close();
if (consoleErrors.length > 0 || failedRequests.length > 0) process.exitCode = 1;
