// AI 취재노트 v6.3 빨간펜 드로잉 데모 GIF용 화면 녹화 + 20fps GIF 인코딩
// 실행 예:
//   PATH=/workspace/.cache/node-v24.24.0-linux-x64/bin:$PATH \
//   LD_LIBRARY_PATH=/workspace/.cache/pw-libs/usr/lib/x86_64-linux-gnu \
//   node scripts/record-v6-3-gif.mjs
// 사전 조건: next start -p 3123
// 결과: .cache/v63-gif-raw/redpen-motion-raw.webm + marks.json → docs/screenshots-v6-3/redpen-motion-demo.gif (720×500 · 20fps · ≤3MB)
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const require = createRequire('/workspace/.cache/pw/');
const { chromium } = require('playwright');

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BASE = process.env.BASE ?? 'http://localhost:3123';
const RAW_OUT = process.env.RAW_OUT ?? '/workspace/.cache/v63-gif-raw';
const GIF_OUT = process.env.GIF_OUT ?? path.resolve(__dirname, '../docs/screenshots-v6-3/redpen-motion-demo.gif');
const EXEC = process.env.CHROME ?? '/workspace/.cache/pw-browsers/chromium_headless_shell-1187/chrome-linux/headless_shell';
fs.mkdirSync(RAW_OUT, { recursive: true });
fs.mkdirSync(path.dirname(GIF_OUT), { recursive: true });

const browser = await chromium.launch({
  headless: true,
  executablePath: EXEC,
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--font-render-hinting=none'],
});

// 뷰포트 = 녹화 크기(1024×712)라 화면이 축소되지 않고 그대로 찍힌다 → 720×500 GIF에서도 글자가 읽힌다.
const ctx = await browser.newContext({
  viewport: { width: 1024, height: 712 },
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
const waitRevealed = async () => {
  await page.waitForFunction(() => document.querySelectorAll('li[data-pen-row]:not(.pen-pending)').length > 0, { timeout: 10000 });
};
const waitSettled = async (timeout = 8000) => {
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
};

// 1) 첫 화면 — 유디치과 빨간펜 드로잉 (화면 안 상위 카드부터)
await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.evaluate(() => document.fonts.ready.then(() => true)).catch(() => {});
await page.waitForSelector('.pen-marked .pen-stroke', { timeout: 30000 });
await waitRevealed();
mark('draw_start');
await waitSettled();
await page.waitForTimeout(650);
mark('brand_click');

// 2) 서울대학교치과병원 — 드로잉 재실행 (취소선·누락 바·동그라미)
await page.getByRole('button', { name: '서울대학교치과병원', exact: true }).click();
await waitRevealed();
await waitSettled();
await page.waitForTimeout(620);
mark('original_click');

// 4) 원본 — 인디케이터 왼쪽으로 슬라이드 + 패널 전환
await page.getByRole('tab', { name: '원본', exact: true }).click();
await page.waitForTimeout(720);
mark('draft_click');

// 5) 고친 초안 — 인디케이터 오른쪽으로 슬라이드 + 패널 전환(높이 부드럽게)
await page.getByRole('tab', { name: '고친 초안', exact: true }).click();
await page.waitForTimeout(760);
mark('copy_click');

// 6) 문장 복사 피드백
await page.getByRole('button', { name: '초안 문장 복사' }).click();
await page.waitForTimeout(950);
mark('end');
const tEnd = Date.now() - tCreated;

await ctx.close();
const videoPath = await video.path();
const dest = path.join(RAW_OUT, 'redpen-motion-raw.webm');
fs.copyFileSync(videoPath, dest);
const meta = { tCreated, tEnd, marks, errors, raw: dest };
fs.writeFileSync(path.join(RAW_OUT, 'marks.json'), JSON.stringify(meta, null, 2));
console.log('DONE', dest, JSON.stringify({ tEnd, errors: errors.length }));
await browser.close();

if (process.env.SKIP_ENCODE === '1') process.exit(0);

/* ---- 20fps GIF 인코딩 (ffmpeg palettegen/paletteuse) ---- */
const drawStart = marks.find((m) => m.label === 'draw_start').t;
const endT = marks.find((m) => m.label === 'end').t;
const startSec = Math.max(0, (drawStart - 260) / 1000);
const durationSec = (endT - drawStart + 260) / 1000;
const vf = [
  'fps=20',
  'scale=720:-2:flags=lanczos',
  'split[s0][s1]',
  '[s0]palettegen=max_colors=128:stats_mode=diff[p]',
  '[s1][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle',
].join(',');

execFileSync(
  'ffmpeg',
  ['-y', '-v', 'error', '-ss', startSec.toFixed(3), '-t', durationSec.toFixed(3), '-i', dest, '-vf', vf, '-loop', '0', GIF_OUT],
  { stdio: 'inherit' },
);
const size = fs.statSync(GIF_OUT).size;
console.log('GIF', GIF_OUT, `${size}B`, `${(size / 1024 / 1024).toFixed(2)}MB`, `trim ${startSec.toFixed(2)}s + ${durationSec.toFixed(2)}s`);
