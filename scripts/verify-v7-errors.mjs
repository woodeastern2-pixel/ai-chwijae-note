// AI 취재노트 v7 — 오류·한계 상태 실제 검증 (타임아웃 / 429 / 키 없음 / 검색 결과 없음)
// 실행 예:
//   PATH=/workspace/.cache/node-v24.24.0-linux-x64/bin:$PATH \
//   LD_LIBRARY_PATH=/workspace/.cache/pw-libs/usr/lib/x86_64-linux-gnu \
//   node scripts/verify-v7-errors.mjs
//
// 구성: 로컬 mock GenRank 업서버(4010)의 응답 모드를 rate → empty → hang 으로 바꿔 가며
//       next start(3124, GENRANK_API_BASE=mock) · next start(3126, 키 없음)을 상대로 API·화면을 검증한다.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire('/workspace/.cache/pw/');
const { chromium } = require('playwright');

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT = path.resolve(ROOT, 'docs/screenshots-v7');
const EXEC = process.env.CHROME ?? '/workspace/.cache/pw-browsers/chromium_headless_shell-1187/chrome-linux/headless_shell';
const NODE = process.execPath;

const results = [];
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
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------- mock GenRank 업서버 ---------- */
let mockMode = 'rate';
const mockServer = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://127.0.0.1:4010');
  if (mockMode === 'hang') {
    // 응답하지 않고 9초 클라이언트 타임아웃까지 매단다
    return;
  }
  if (mockMode === 'rate') {
    res.writeHead(429, { 'content-type': 'application/json', 'retry-after': '12' });
    res.end(JSON.stringify({ code: 'RATE_LIMITED', error: 'Rate limit exceeded (30/min)' }));
    return;
  }
  if (mockMode === 'empty') {
    res.writeHead(200, { 'content-type': 'application/json' });
    if (url.pathname.endsWith('/entities/search')) {
      res.end(JSON.stringify({ meta: { api_version: 'v2', language: 'ko', methodology_version: '7.2', week_start: '2026-12-20', generated_at: new Date().toISOString() }, total: 0, entities: [] }));
      return;
    }
    res.end(JSON.stringify({ meta: { api_version: 'v2', language: 'ko', methodology_version: '7.2', week_start: '2026-12-20', generated_at: new Date().toISOString() } }));
    return;
  }
  res.writeHead(500, { 'content-type': 'application/json' });
  res.end(JSON.stringify({ code: 'UNAVAILABLE', error: 'mock' }));
});
await new Promise((resolve) => mockServer.listen(4010, '127.0.0.1', resolve));
log('mock.listen', '127.0.0.1:4010');

/* ---------- next 서버 2대 ---------- */
const envBase = { ...process.env };
delete envBase.GENRANK_API_KEY;
delete envBase.GENRANK_API_BASE;

// mock의 200 응답({meta}만 있는 본문)이 실제 디스크 캐시(.cache/genrank)를 오렴하지 않도록 이 검증 전용 캐시 폴더를 섬다.
const MOCK_CACHE = path.join(ROOT, '.cache/genrank-v7-errors-mock');
const NOKEY_CACHE = path.join(ROOT, '.cache/genrank-v7-errors-nokey');
for (const dir of [MOCK_CACHE, NOKEY_CACHE]) fs.rmSync(dir, { recursive: true, force: true });

const serverMock = spawn(NODE, ['node_modules/next/dist/bin/next', 'start', '-p', '3124'], {
  cwd: ROOT,
  // mock 업서버나 상대하므로 키가 있는지만 보장하는 더미 값 — 실제 GenRank.com 으로는 나가지 않는다.
  env: { ...envBase, GENRANK_API_KEY: 'mock-key-for-local-test', GENRANK_API_BASE: 'http://127.0.0.1:4010', GENRANK_CACHE_DIR: MOCK_CACHE },
  stdio: 'ignore',
});
const serverNoKey = spawn(NODE, ['node_modules/next/dist/bin/next', 'start', '-p', '3126'], {
  cwd: ROOT,
  env: { ...envBase, GENRANK_CACHE_DIR: NOKEY_CACHE },
  stdio: 'ignore',
});

async function waitUp(url) {
  for (let i = 0; i < 60; i += 1) {
    try {
      const res = await fetch(url);
      if (res.status === 200) return true;
    } catch {
      // not up yet
    }
    await sleep(500);
  }
  return false;
}
const MOCK = 'http://127.0.0.1:3124';
const NOKEY = 'http://127.0.0.1:3126';
check('servers.up', (await waitUp(`${MOCK}/`)) && (await waitUp(`${NOKEY}/`)), `${MOCK}, ${NOKEY}`);

const browser = await chromium.launch({ headless: true, executablePath: EXEC, args: ['--no-sandbox', '--disable-dev-shm-usage', '--font-render-hinting=none'] });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: 'ko-KR' });
const page = await ctx.newPage();
const consoleErrors = [];
page.on('console', (m) => {
  if (m.type() === 'error') consoleErrors.push(m.text());
});

/* ---------- 1. 키 없음 (MISSING_KEY) ---------- */
{
  const res = await fetch(`${NOKEY}/api/search?q=${encodeURIComponent('없는가게이름')}`);
  const json = await res.json();
  log('missingKey.search', JSON.stringify({ mode: json.mode, code: json.error?.code, message: json.error?.message?.slice(0, 70) }));
  check('missingKey.searchApi', json.mode === 'error' && json.error?.code === 'MISSING_KEY' && json.error.message.includes('API 키') && json.error.message.includes('저장된 스냅샷'), json.error?.code);

  const res2 = await fetch(`${NOKEY}/api/search?q=${encodeURIComponent('유디치과')}`);
  const json2 = await res2.json();
  log('missingKey.searchFallback', JSON.stringify({ mode: json2.mode, entities: json2.entities.map((e) => `${e.name}${e.fallback ? '(fallback)' : ''}`) }));
  check('missingKey.searchDemoFallback', json2.mode === 'fallback' && json2.entities.length === 1 && json2.entities[0].fallback === true && json2.entities[0].name === '유디치과', json2.mode);

  const noteHtml = await (await fetch(`${NOKEY}/note/00000000-0000-4000-8000-000000000000`)).text();
  check('missingKey.noteScreen', noteHtml.includes('서버에 GenRank.com API 키가 설정되지 않았습니다') && noteHtml.includes('다시 시도') && noteHtml.includes('AI 취재노트 홈으로') && noteHtml.includes('GENRANK_API_KEY'), '오류 화면 + 재시도 버튼 + 홈 링크');
  check('missingKey.homeStillWorksFromSnapshot', (await (await fetch(`${NOKEY}/`)).text()).includes('“합리적인 가격의 네트워크 치과 브랜드는?”'), '스냅샷 폴백으로 홈 정상');

  await page.goto(`${NOKEY}/note/00000000-0000-4000-8000-000000000000`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(OUT, '08-error-missing-key.png') });
  log('shot', '08-error-missing-key.png');
}

/* ---------- 2. 429 분당 한도 ---------- */
{
  mockMode = 'rate';
  const res = await fetch(`${MOCK}/api/search?q=${encodeURIComponent('유디치과')}`);
  const json = await res.json();
  log('rate429.search', JSON.stringify({ mode: json.mode, code: json.error?.code, message: json.error?.message?.slice(0, 60), fallback: json.entities.map((e) => e.name) }));
  check('rate429.searchApi', json.error?.code === 'RATE_LIMITED' && json.error.message.includes('분당 한도') && json.mode === 'fallback' && json.entities[0].fallback === true, json.error?.message);

  const resCompare = await fetch(`${MOCK}/api/compare?rivalId=11111111-1111-4111-8111-111111111111`);
  const jsonCompare = await resCompare.json();
  log('rate429.compare', JSON.stringify({ ok: jsonCompare.ok, code: jsonCompare.error?.code, message: jsonCompare.error?.message?.slice(0, 50) }));
  check('rate429.compareApi', jsonCompare.ok === false && jsonCompare.error?.code === 'RATE_LIMITED' && jsonCompare.error.message.includes('분당 한도'), jsonCompare.error?.message);

  // 저장된 스냅샷으로 여는 비교(demo=1)는 업서버가 429여도 그대로 동작한다
  const resCompareDemo = await fetch(`${MOCK}/api/compare?rivalId=985a9c57-39ac-4444-9259-99c371000639&demo=1`);
  const jsonCompareDemo = await resCompareDemo.json();
  check('rate429.compareDemoSnapshot', jsonCompareDemo.ok === true && jsonCompareDemo.cache === 'seed', JSON.stringify({ ok: jsonCompareDemo.ok, cache: jsonCompareDemo.cache }));

  const noteHtml = await (await fetch(`${MOCK}/note/00000000-0000-4000-8000-000000000000`)).text();
  check('rate429.noteScreen', noteHtml.includes('잠시 요청이 몰렸습니다 (분당 호출 한도)') && noteHtml.includes('약 12초 뒤에 다시 열어 주세요') && noteHtml.includes('다시 시도'), '429 오류 화면 + Retry-After 안내 + 재시도 버튼');

  await page.goto(`${MOCK}/note/00000000-0000-4000-8000-000000000000`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(300);
  const errText = await page.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 400));
  log('rate429.noteUi', errText.slice(0, 220));
  const retryHref = await page.evaluate(() => document.querySelector('a[href*="/note/00000000"]')?.getAttribute('href') ?? '');
  check('rate429.noteUi', errText.includes('RATE_LIMITED') && errText.includes('약 12초 뒤에') && errText.includes('다시 시도') && retryHref.includes('/note/00000000-0000-4000-8000-000000000000'), retryHref);
  await page.screenshot({ path: path.join(OUT, '09-error-429.png') });
  log('shot', '09-error-429.png');

  // 검색창: 429 안내 배너 + 저장된 스냅샷 폴백 항목
  await page.goto(`${MOCK}/`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.pen-marked .pen-stroke', { timeout: 30000 });
  await page.locator('input[role="combobox"]').fill('유디치과');
  await page.waitForSelector('[role="listbox"]', { timeout: 15000 });
  await page.waitForTimeout(600);
  const searchPanel = await page.evaluate(() => document.querySelector('[role="listbox"]')?.innerText.replace(/\s+/g, ' ').trim() ?? '');
  log('rate429.searchUi', searchPanel.slice(0, 220));
  check('rate429.searchUi', searchPanel.includes('GenRank.com API 분당 한도에 걸렸습니다') && searchPanel.includes('유디치과') && searchPanel.includes('저장된 스냅샷으로 열기'), searchPanel.slice(0, 120));
  await page.screenshot({ path: path.join(OUT, '10-search-fallback-429.png') });
  log('shot', '10-search-fallback-429.png');
}

/* ---------- 3. 검색 결과 없음 (empty) ---------- */
{
  mockMode = 'empty';
  const res = await fetch(`${MOCK}/api/search?q=${encodeURIComponent('존재하지않는가게')}`);
  const json = await res.json();
  log('empty.search', JSON.stringify({ mode: json.mode, entities: json.entities.length, error: json.error }));
  check('empty.searchApi', json.mode === 'live' && json.entities.length === 0 && json.error === null, JSON.stringify(json));

  await page.goto(`${MOCK}/`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.pen-marked .pen-stroke', { timeout: 30000 });
  await page.locator('input[role="combobox"]').fill('존재하지않는가게');
  await page.waitForSelector('[role="listbox"]', { timeout: 15000 });
  await page.waitForTimeout(600);
  const searchPanel = await page.evaluate(() => document.querySelector('[role="listbox"]')?.innerText.replace(/\s+/g, ' ').trim() ?? '');
  log('empty.searchUi', searchPanel.slice(0, 180));
  check('empty.searchUi', searchPanel.includes('이 이름으로는 GenRank.com 지수에서 브랜드를 찾지 못했습니다') && searchPanel.includes('업종별 취재지도'), searchPanel.slice(0, 100));
  await page.screenshot({ path: path.join(OUT, '11-search-empty.png') });
  log('shot', '11-search-empty.png');
}

/* ---------- 4. 타임아웃 ---------- */
{
  mockMode = 'hang';
  const t0 = Date.now();
  const res = await fetch(`${MOCK}/api/search?q=${encodeURIComponent('없는가게이름')}`);
  const json = await res.json();
  log('timeout.search', `(${((Date.now() - t0) / 1000).toFixed(1)}s) ${JSON.stringify({ mode: json.mode, code: json.error?.code, message: json.error?.message?.slice(0, 60) })}`);
  check('timeout.searchApi', json.error?.code === 'TIMEOUT' && json.error.message.includes('제한 시간 안에 오지 않았습니다'), json.error?.code);

  const t1 = Date.now();
  const noteHtml = await (await fetch(`${MOCK}/note/00000000-0000-4000-8000-000000000000`)).text();
  log('timeout.note', `(${((Date.now() - t1) / 1000).toFixed(1)}s)`);
  check('timeout.noteScreen', noteHtml.includes('GenRank.com 응답이 제한 시간 안에 오지 않았습니다') && noteHtml.includes('다시 시도') && noteHtml.includes('몇 분 뒤 다시 시도해 주세요'), 'TIMEOUT 오류 화면 + 재시도');

  // 홈은 키 없음·업서버 장애와 무관하게 스냅샷으로 열린다
  const homeRes = await fetch(`${MOCK}/`);
  const homeHtml = await homeRes.text();
  check('timeout.homeSnapshot', homeRes.status === 200 && homeHtml.includes('“합리적인 가격의 네트워크 치과 브랜드는?”'), '스냅샷 폴백');
}

log('consoleErrors', consoleErrors.length);
if (consoleErrors.length) console.log(consoleErrors.join('\n'));
log('hardFails', hardFail);
fs.writeFileSync(path.join(OUT, 'verify-errors-log.txt'), results.join('\n') + '\n');

await browser.close();
serverMock.kill();
serverNoKey.kill();
mockServer.close();
if (hardFail > 0) process.exitCode = 1;
process.exit(process.exitCode ?? 0);
