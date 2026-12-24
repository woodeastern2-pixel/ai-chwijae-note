// AI 취재노트 v6.2 빨간펜 드로잉 데모 GIF용 화면 녹화 (Playwright recordVideo)
// 실행 예:
//   PATH=/workspace/.cache/node-v24.24.0-linux-x64/bin:$PATH \
//   LD_LIBRARY_PATH=/workspace/.cache/pw-libs/usr/lib/x86_64-linux-gnu \
//   node scripts/record-v6-2-gif.mjs
// 사전 조건: next start -p 3123
// 결과: RAW_OUT(.cache/v62-gif-raw/redpen-motion-raw.webm) + marks.json (녹화 시각 기록)
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';

const require = createRequire('/workspace/.cache/pw/');
const { chromium } = require('playwright');

const BASE = process.env.BASE ?? 'http://localhost:3123';
const RAW_OUT = process.env.RAW_OUT ?? '/workspace/.cache/v62-gif-raw';
const EXEC = process.env.CHROME ?? '/workspace/.cache/pw-browsers/chromium_headless_shell-1187/chrome-linux/headless_shell';
fs.mkdirSync(RAW_OUT, { recursive: true });

const browser = await chromium.launch({
  headless: true,
  executablePath: EXEC,
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--font-render-hinting=none'],
});

const ctx = await browser.newContext({
  viewport: { width: 1440, height: 1000 },
  deviceScaleFactor: 1,
  locale: 'ko-KR',
  permissions: ['clipboard-read', 'clipboard-write'],
  recordVideo: { dir: RAW_OUT, size: { width: 1024, height: 712 } },
});
const page = await ctx.newPage();
const video = page.video();
const errors = [];
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text());
});
page.on('pageerror', (e) => errors.push(e.message));

const marks = [];
const tCreated = Date.now();
const mark = (label) => {
  marks.push({ label, t: Date.now() - tCreated });
  console.log('MARK', label, ((Date.now() - tCreated) / 1000).toFixed(2));
};
const waitSettled = async (timeout = 6000) => {
  await page.waitForFunction(
    () => {
      const notes = Array.from(document.querySelectorAll('.pen-note'));
      const strokes = Array.from(document.querySelectorAll('.pen-marked .pen-stroke, .pen-bar .pen-stroke, .pen-note .pen-stroke'));
      if (notes.length === 0) return true;
      return (
        notes.every((n) => parseFloat(getComputedStyle(n).opacity) >= 0.999) &&
        strokes.every((s) => {
          const cs = getComputedStyle(s);
          return cs.animationName === 'none' || parseFloat(cs.strokeDashoffset) <= 0.001;
        })
      );
    },
    { timeout },
  );
};

// 1) 첫 화면 — 유디치과 빨간펜 드로잉
await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded', timeout: 60000 });
const tLoaded = Date.now() - tCreated;
mark('loaded');
await page.waitForSelector('.pen-marked .pen-stroke', { timeout: 30000 });
await waitSettled();
await page.waitForTimeout(500);
mark('brand_click');

// 2) 서울대학교치과병원 — 드로잉 재실행 (취소선·누락 바·동그라미)
await page.getByRole('button', { name: '서울대학교치과병원', exact: true }).click();
await waitSettled();
await page.waitForTimeout(550);
mark('original_click');

// 3) 원본 — 인디케이터 왼쪽으로 슬라이드 + 패널 전환
await page.getByRole('tab', { name: '원본', exact: true }).click();
await page.waitForTimeout(850);
mark('draft_click');

// 4) 고친 초안 — 인디케이터 오른쪽으로 슬라이드 + 패널 전환 + 문장 복사 피드백
await page.getByRole('tab', { name: '고친 초안', exact: true }).click();
await page.waitForTimeout(750);
mark('copy_click');
await page.getByRole('button', { name: '초안 문장 복사' }).click();
await page.waitForTimeout(1000);
mark('end');
const tEnd = Date.now() - tCreated;

await ctx.close();
const videoPath = await video.path();
const dest = path.join(RAW_OUT, 'redpen-motion-raw.webm');
fs.copyFileSync(videoPath, dest);
const meta = { tCreated, tLoaded, tEnd, marks, errors, raw: dest };
fs.writeFileSync(path.join(RAW_OUT, 'marks.json'), JSON.stringify(meta, null, 2));
console.log('DONE', dest, JSON.stringify({ tLoaded, tEnd, errors: errors.length }));
await browser.close();
