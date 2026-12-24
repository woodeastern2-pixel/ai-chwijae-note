// AI 취재노트 v6.2 「빨간펜 드로잉 모션」 스크린샷 + 검증 스크립트
// 실행 예:
//   PATH=/workspace/.cache/node-v24.24.0-linux-x64/bin:$PATH \
//   LD_LIBRARY_PATH=/workspace/.cache/pw-libs/usr/lib/x86_64-linux-gnu \
//   node scripts/shoot-v6-2.mjs
// 사전 조건: next start -p 3123 (GENRANK_API_KEY 없이 = 저장된 2026-52주 스냅샷 모드)
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire('/workspace/.cache/pw/');
const { chromium } = require('playwright');

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BASE = process.env.BASE ?? 'http://localhost:3123';
const OUT = process.env.OUT ?? path.resolve(__dirname, '../docs/screenshots-v6-2');
const EXEC = process.env.CHROME ?? '/workspace/.cache/pw-browsers/chromium_headless_shell-1187/chrome-linux/headless_shell';
fs.mkdirSync(OUT, { recursive: true });

const FORBIDDEN = ['한눈에 보기', '인사이트', 'AI 코파일럿', '대시보드'];
// 이모지(그림 문자) — 화살표 기호(↗ → 등 신문 지면 표기)는 제외한다.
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
    const marks = Array.from(document.querySelectorAll('.pen-marked')).map((el) => el.getAttribute('data-mark'));
    const countBy = (list) => list.reduce((m, k) => ({ ...m, [k]: (m[k] ?? 0) + 1 }), {});
    return {
      overflow,
      text,
      w: window.innerWidth,
      h: window.innerHeight,
      penMarks: marks.length,
      penMarkKinds: countBy(marks.filter(Boolean)),
      penBars: document.querySelectorAll('.pen-bar').length,
      penNotes: document.querySelectorAll('.pen-note').length,
    };
  });
}

function forbiddenHits(text) {
  const hits = FORBIDDEN.filter((w) => text.includes(w));
  if (stripArrows(text).match(EMOJI)) hits.push('emoji');
  return hits;
}

async function waitSettled(page, timeout = 6000) {
  await page.waitForFunction(
    () => {
      const notes = Array.from(document.querySelectorAll('.pen-note'));
      const strokes = Array.from(document.querySelectorAll('.pen-marked .pen-stroke, .pen-bar .pen-stroke, .pen-note .pen-stroke'));
      if (notes.length === 0) return true;
      const notesOk = notes.every((n) => parseFloat(getComputedStyle(n).opacity) >= 0.999);
      const strokesOk = strokes.every((s) => {
        const cs = getComputedStyle(s);
        return cs.animationName === 'none' || parseFloat(cs.strokeDashoffset) <= 0.001;
      });
      return notesOk && strokesOk;
    },
    { timeout },
  );
}

/* ------------------------------------------------------------------ */
/* 1. 데스크톱 1440×1000 — 로드 직후 빨간펜 실시간 드로잉 측정         */
/* ------------------------------------------------------------------ */
const desktop = await browser.newContext({
  viewport: { width: 1440, height: 1000 },
  deviceScaleFactor: 1,
  locale: 'ko-KR',
  permissions: ['clipboard-read', 'clipboard-write'],
});

// rAF 로 실제 획 진행을 샘플링한다 (CSS 가 실제로 움직이는지 증빙)
await desktop.addInitScript(() => {
  window.__penSamples = [];
  const t0 = performance.now();
  const tick = () => {
    const strokes = Array.from(document.querySelectorAll('.pen-marked .pen-stroke, .pen-bar .pen-stroke'));
    if (strokes.length > 0) {
      const offs = strokes.map((el) => parseFloat(getComputedStyle(el).strokeDashoffset));
      window.__penSamples.push({ t: Math.round(performance.now()), o: offs.map((v) => Math.round(v * 100) / 100) });
    }
    if (performance.now() - t0 < 6000) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
});

const page = await desktop.newPage();
attach(page, 'desktop');

const homeRes = await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded', timeout: 60000 });
log('desktop.home.http', homeRes?.status() ?? 'n/a');
await page.waitForSelector('.pen-marked .pen-stroke', { timeout: 30000 });
await page.evaluate(() => document.fonts.ready.then(() => true)).catch(() => {});

// 애니메이션 타임라인(딜레이·길이·이징)을 읽는다
const timeline = await page.evaluate(() => {
  const read = (el) => {
    const cs = getComputedStyle(el);
    return {
      delay: parseFloat(cs.animationDelay) * 1000,
      dur: parseFloat(cs.animationDuration) * 1000,
      ease: cs.animationTimingFunction,
      name: cs.animationName,
    };
  };
  const marks = Array.from(document.querySelectorAll('.pen-marked')).map((el) => {
    const svg = el.querySelector('svg');
    const pathEl = el.querySelector('.pen-stroke');
    return { kind: el.getAttribute('data-mark'), ...read(pathEl), hasSvg: Boolean(svg) };
  });
  const bars = Array.from(document.querySelectorAll('.pen-bar .pen-stroke')).map(read);
  const notes = Array.from(document.querySelectorAll('.pen-note')).map(read);
  return { marks, bars, notes };
});
log('motion.marks', JSON.stringify(timeline.marks.slice(0, 6)));
log('motion.bars', JSON.stringify(timeline.bars));
log('motion.notes', JSON.stringify(timeline.notes.slice(0, 6)));
const markDelays = timeline.marks.map((m) => m.delay);
const staggerOk = markDelays.slice(1).every((d, i) => Math.abs(d - markDelays[i] - 95) <= 1);
check('motion.stagger95ms', staggerOk, markDelays.join(','));
const markDurs = [...new Set(timeline.marks.map((m) => m.dur))];
check('motion.durationRange', markDurs.every((d) => d >= 380 && d <= 550), `${markDurs.join(',')}ms`);
const maxEnd = Math.max(...timeline.marks.map((m) => m.delay + m.dur), ...timeline.bars.map((m) => m.delay + m.dur));
check('motion.allDrawUnder1100ms', maxEnd <= 1100, `${Math.round(maxEnd)}ms`);
const easeOk = [...timeline.marks, ...timeline.bars, ...timeline.notes].every((a) => a.ease.includes('cubic-bezier(0.22, 1, 0.36, 1)'));
check('motion.easing', easeOk, timeline.marks[0]?.ease);
const noteGapOk = timeline.notes.every((n, i) => {
  const m = timeline.marks[i];
  return !m || Math.abs(n.delay - (m.delay + m.dur + 180)) <= 2;
});
check('motion.noteAfterDraw180ms', noteGapOk, timeline.notes.map((n) => n.delay).join(','));

// --- 드로잉 도중 프레임: 모든 애니메이션을 320ms 시점에 멈춰 정확히 포착 ---
const mid = await page.evaluate(() => {
  document.getAnimations().forEach((a) => {
    a.pause();
    a.currentTime = 320;
  });
  const notes = Array.from(document.querySelectorAll('.pen-note')).map((el) => parseFloat(getComputedStyle(el).opacity));
  const markedOffs = Array.from(document.querySelectorAll('.pen-marked')).map((el) => {
    const p = el.querySelector('.pen-stroke');
    return { kind: el.getAttribute('data-mark'), off: Math.round(parseFloat(getComputedStyle(p).strokeDashoffset) * 100) / 100 };
  });
  return { markedOffs, notes };
});
log('motion.mid320', JSON.stringify(mid.markedOffs));
check(
  'motion.midFramePartial',
  mid.markedOffs.some((m) => m.off > 0.05 && m.off < 0.95) && mid.markedOffs.some((m) => m.off > 0.98),
  'some strokes mid-draw, later ones pending',
);
check('motion.midFrameNotesHidden', mid.notes.every((o) => o === 0), mid.notes.join(','));
await page.screenshot({ path: path.join(OUT, '01-home-redpen-mid-draw.png') });
log('shot', '01-home-redpen-mid-draw.png');

// 메모 등장 순간(+0.18s): 첫 메모가 translateX(6px→0) 중간 상태인지 확인
const noteMidAnim = await page.evaluate(() => {
  document.getAnimations().forEach((a) => {
    a.pause();
    a.currentTime = 790 + 120; // 첫 카드 noteDelay(790ms) + 120ms
  });
  const n = document.querySelector('.pen-note');
  const cs = getComputedStyle(n);
  return { opacity: parseFloat(cs.opacity), transform: cs.transform };
});
log('motion.noteMid', JSON.stringify(noteMidAnim));
const noteMidTx = /matrix\(([^)]+)\)/.exec(noteMidAnim.transform)?.[1]?.split(',').map(Number);
check(
  'motion.noteSlideFromRight',
  noteMidAnim.opacity > 0 && noteMidAnim.opacity < 1 && noteMidTx && noteMidTx[4] > 0.5 && noteMidTx[4] <= 6.1,
  `opacity ${noteMidAnim.opacity}, tx ${noteMidTx?.[4]}`,
);

// 재개하고 완료까지 대기
await page.evaluate(() => document.getAnimations().forEach((a) => a.play()));
await waitSettled(page);

// --- 깨끗한 새 로드에서 실제 시간 진행을 일시정지 없이 샘플링 ---
await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForSelector('.pen-marked .pen-stroke', { timeout: 30000 });
await waitSettled(page);
const samples = await page.evaluate(() => window.__penSamples ?? []);
const firstSeenAt = samples[0]?.t ?? null;
let finishedAt = null;
for (let i = 0; i < samples.length; i += 1) {
  if (samples[i].o.every((v) => v <= 0.01)) {
    finishedAt = samples[i].t;
    break;
  }
}
const startVals = samples[0]?.o ?? [];
const midSamples = samples.filter((s) => s.o.some((v) => v > 0.05 && v < 0.95)).length;
const liveDuration = firstSeenAt !== null && finishedAt !== null ? finishedAt - firstSeenAt : null;
log('motion.liveSamples', `${samples.length} samples, midStates ${midSamples}, first ${JSON.stringify(startVals)}, firstSeen ${firstSeenAt}ms, finished ${finishedAt}ms, liveDuration ${liveDuration}ms`);
check('motion.liveProgressed', midSamples >= 5 && finishedAt !== null, `midStates ${midSamples}`);
check('motion.liveFinishedUnder1100ms', liveDuration !== null && liveDuration <= 1150, `${liveDuration}ms from first painted stroke`);

let m = await metrics(page);
check('desktop.home.h1', m.text.includes('“합리적인 가격의 네트워크 치과 브랜드는?”'), m.text.split('\n').find((l) => l.includes('합리적인')) ?? '');
check('desktop.home.defaultRedpen', (await page.getByRole('tab', { name: '빨간펜', exact: true }).getAttribute('aria-selected')) === 'true');
check('desktop.home.modes', (await page.getByRole('tablist', { name: '첨삭 단계' }).getByRole('tab').allInnerTexts()).map((t) => t.trim()).join(' | ') === '원본 | 빨간펜 | 고친 초안');
check('desktop.home.circleMarks', m.penMarkKinds.circle === 6 && m.penMarkKinds.underline === undefined && m.penMarkKinds.strike === undefined, JSON.stringify(m.penMarkKinds));
check('desktop.home.barsNoneWhenAllMentioned', m.penBars === 0, `bars ${m.penBars}`);
check('desktop.home.noteText', m.text.includes('1위로 꼽았다 — 근거 있음'), '');
check('desktop.home.overflow', m.overflow === 0, `${m.overflow}`);
check('desktop.home.forbidden', forbiddenHits(m.text).length === 0, forbiddenHits(m.text).join(','));
await page.screenshot({ path: path.join(OUT, '02-home-redpen-settled.png') });
log('shot', '02-home-redpen-settled.png');

/* ------------------------------------------------------------------ */
/* 2. 브랜드 전환 — 서울대학교치과병원: 재실행 + 취소선·누락 바 확인   */
/* ------------------------------------------------------------------ */
await page.evaluate(() => document.querySelectorAll('.pen-panel .pen-stroke').forEach((el) => el.setAttribute('data-probe', 'old')));
await page.getByRole('button', { name: '서울대학교치과병원', exact: true }).click();
await page.waitForTimeout(90);
const afterBrand = await page.evaluate(() => {
  const running = document.getAnimations().filter((a) => a.playState === 'running' && a.animationName === 'pen-stroke-draw').length;
  const oldLeft = document.querySelectorAll('[data-probe="old"]').length;
  const marks = Array.from(document.querySelectorAll('.pen-marked')).map((el) => el.getAttribute('data-mark'));
  const counts = marks.reduce((acc, k) => ({ ...acc, [k]: (acc[k] ?? 0) + 1 }), {});
  const bars = document.querySelectorAll('.pen-bar').length;
  const notes = Array.from(document.querySelectorAll('.pen-note')).map((n) => parseFloat(getComputedStyle(n).opacity));
  const panel = getComputedStyle(document.querySelector('.pen-panel'));
  return { running, oldLeft, marks, counts, bars, notesHidden: notes.every((o) => o === 0), panelAnim: panel.animationName, panelDur: panel.animationDuration };
});
log('brand.switch.immediate', JSON.stringify(afterBrand));
check('brand.switch.remountRerun', afterBrand.oldLeft === 0 && afterBrand.running > 0, `old ${afterBrand.oldLeft}, running ${afterBrand.running}`);
check('brand.switch.marksKinds', afterBrand.counts.strike === 1 && afterBrand.counts.circle === 1, JSON.stringify(afterBrand.counts));
check('brand.switch.missingBars', afterBrand.bars === 2, `bars ${afterBrand.bars} (Claude strike + 네이버 AI 브리핑 caret)`);
check('brand.switch.notesResetHidden', afterBrand.notesHidden, 'notes opacity 0 at start of rerun');
await waitSettled(page);
await page.screenshot({ path: path.join(OUT, '03-home-snu-redpen-settled.png') });
log('shot', '03-home-snu-redpen-settled.png');
m = await metrics(page);
check('brand.switch.content', m.text.includes('서울대학교치과병원 누락 — 1위 연세대학교 치과대학병원') && m.text.includes('AI 6곳 중 4곳 언급'), '');
check('brand.switch.overflow', m.overflow === 0, `${m.overflow}`);

/* ------------------------------------------------------------------ */
/* 3. 질문 드롭다운 전환 — 서울대병원 사랑니(4주 통계 1/6): 재실행 확인 */
/* ------------------------------------------------------------------ */
await page.evaluate(() => document.querySelectorAll('.pen-panel .pen-stroke').forEach((el) => el.setAttribute('data-probe', 'old')));
await page.locator('#rp-question').selectOption('health-dental-best-wisdom-tooth');
await page.waitForTimeout(90);
const afterQ = await page.evaluate(() => ({
  oldLeft: document.querySelectorAll('[data-probe="old"]').length,
  running: document.getAnimations().filter((a) => a.playState === 'running' && a.animationName === 'pen-stroke-draw').length,
  bars: document.querySelectorAll('.pen-bar').length,
  marks: document.querySelectorAll('.pen-marked').length,
  notes: Array.from(document.querySelectorAll('.pen-note')).map((n) => parseFloat(getComputedStyle(n).opacity)),
}));
log('question.switch.snuStats.immediate', JSON.stringify(afterQ));
check('question.switch.remountRerun', afterQ.oldLeft === 0 && afterQ.running > 0, `old ${afterQ.oldLeft}, running ${afterQ.running}`);
check('question.switch.statsMissingBars', afterQ.bars === 5 && afterQ.marks === 0, `bars ${afterQ.bars}, marks ${afterQ.marks}`);
check('question.switch.notesResetHidden', afterQ.notes.every((o) => o === 0), 'notes opacity 0 at start of rerun');
await waitSettled(page);
m = await metrics(page);
check('question.switch.statsContent', m.text.includes('4주 통계 · AI 6곳 중 1곳 언급') && m.text.includes('4주 0/'), '');
check('question.switch.overflow', m.overflow === 0, `${m.overflow}`);
await page.screenshot({ path: path.join(OUT, '03b-home-snu-stats-bars-settled.png') });
log('shot', '03b-home-snu-stats-bars-settled.png');

/* --- 유디치과로 복귀 → 사랑니 발치(응답 원문 0/6 전부 누락: 취소선+누락 바) --- */
await page.getByRole('button', { name: '유디치과', exact: true }).click();
await page.waitForTimeout(90);
await waitSettled(page);
await page.locator('#rp-question').selectOption('health-dental-best-wisdom-tooth');
await page.waitForTimeout(90);
await waitSettled(page);
m = await metrics(page);
log('wisdom.udd.marks', `${JSON.stringify(m.penMarkKinds)} bars ${m.penBars}`);
check('wisdom.udd.strikeAndBars', m.penMarkKinds.strike === 3 && m.penBars === 6, `${JSON.stringify(m.penMarkKinds)} bars ${m.penBars}`);
check('wisdom.udd.content', m.text.includes('AI 6곳 중 0곳 언급 · 전부 누락') && m.text.includes('유디치과 누락 — 1위 '), '');
check('wisdom.udd.overflow', m.overflow === 0, `${m.overflow}`);
await page.screenshot({ path: path.join(OUT, '04-home-wisdom-allmissing-settled.png') });
log('shot', '04-home-wisdom-allmissing-settled.png');

/* ------------------------------------------------------------------ */
/* 4. 준오헤어 — 이름은 나왔지만 순위가 낮은 밑줄 마크 확인            */
/* ------------------------------------------------------------------ */
await page.getByRole('button', { name: '준오헤어', exact: true }).click();
await page.waitForTimeout(90);
await waitSettled(page);
m = await metrics(page);
log('underline.brand', JSON.stringify(m.penMarkKinds));
check('underline.marks', m.penMarkKinds.underline === 2 && m.penMarkKinds.circle === 2 && m.penBars === 0, JSON.stringify(m.penMarkKinds));
await page.screenshot({ path: path.join(OUT, '05-home-juno-underline-settled.png') });
log('shot', '05-home-juno-underline-settled.png');

// 유디치과로 복귀 + 기본 질문(6/6 1위)으로 되돌림
await page.getByRole('button', { name: '유디치과', exact: true }).click();
await page.waitForTimeout(90);
await waitSettled(page);
await page.locator('#rp-question').selectOption('dental-network-brands-affordable');
await page.waitForTimeout(90);
await waitSettled(page);

/* ------------------------------------------------------------------ */
/* 5. 3단 스위치 — 슬라이딩 인디케이터 + 패널 전환 + 복사 피드백       */
/* ------------------------------------------------------------------ */
const indicatorInfo = await page.evaluate(() => {
  const ind = document.querySelector('.mode-indicator');
  const cs = getComputedStyle(ind);
  const rect = ind.getBoundingClientRect();
  const list = document.querySelector('[role="tablist"]').getBoundingClientRect();
  return {
    transitionProperty: cs.transitionProperty,
    transitionDuration: cs.transitionDuration,
    transitionEase: cs.transitionTimingFunction,
    bg: cs.backgroundColor,
    transform: cs.transform,
    width: Math.round(rect.width),
    listInner: Math.round(list.width),
  };
});
log('mode.indicator', JSON.stringify(indicatorInfo));
check(
  'mode.indicatorCss',
  indicatorInfo.transitionProperty.includes('transform') &&
    indicatorInfo.transitionDuration.startsWith('0.26s') &&
    indicatorInfo.transitionEase.includes('cubic-bezier(0.22, 1, 0.36, 1)'),
  `${indicatorInfo.transitionProperty} ${indicatorInfo.transitionDuration} ${indicatorInfo.transitionEase}`,
);
check('mode.indicatorRed', indicatorInfo.bg !== 'rgba(0, 0, 0, 0)', indicatorInfo.bg);

// 빨간펜(1) → 원본(0)
await page.getByRole('tab', { name: '원본', exact: true }).click();
const indEarly = await page.evaluate(() => {
  const ind = document.querySelector('.mode-indicator');
  const anims = ind.getAnimations().map((a) => `${a.constructor.name}:${a.transitionProperty ?? a.animationName}`);
  const panel = getComputedStyle(document.querySelector('.pen-panel'));
  return {
    anims,
    transform: getComputedStyle(ind).transform,
    panelAnim: panel.animationName,
    panelDur: panel.animationDuration,
    panelOpacity: parseFloat(panel.opacity),
    panelTransform: panel.transform,
  };
});
log('mode.switch.original.early', JSON.stringify(indEarly));
check('mode.indicatorTransitions', indEarly.anims.some((a) => a.includes('CSSTransition') && a.includes('transform')), indEarly.anims.join(','));
check('mode.panelAnim', indEarly.panelAnim === 'pen-panel-in' && indEarly.panelDur === '0.24s', `${indEarly.panelAnim} ${indEarly.panelDur}`);
check('mode.panelFadeFromBelow', indEarly.panelOpacity < 1, `opacity ${indEarly.panelOpacity}`);
await page.waitForTimeout(420);
const indOrig = await page.evaluate(() => getComputedStyle(document.querySelector('.mode-indicator')).transform);
check('mode.indicatorAtOriginal', indOrig === 'none' || indOrig === 'matrix(1, 0, 0, 1, 0, 0)', indOrig);
m = await metrics(page);
check('mode.originalContent', m.text.includes('꼽았다 · 1위') && m.penMarks === 0, `marks ${m.penMarks}`);
check('mode.original.overflow', m.overflow === 0, `${m.overflow}`);
await page.screenshot({ path: path.join(OUT, '06-home-original.png') });
log('shot', '06-home-original.png');

// 원본(0) → 고친 초안(2): 인디케이터가 두 칸 미끄러진다
await page.getByRole('tab', { name: '고친 초안', exact: true }).click();
await page.waitForTimeout(70);
const indMid = await page.evaluate(() => {
  const ind = document.querySelector('.mode-indicator');
  const cs = getComputedStyle(ind);
  const m = /matrix\(([^)]+)\)/.exec(cs.transform);
  const tx = m ? Number(m[1].split(',')[4]) : 0;
  const rect = ind.getBoundingClientRect();
  const list = document.querySelector('[role="tablist"]').getBoundingClientRect();
  const panel = getComputedStyle(document.querySelector('.pen-panel'));
  return { tx, width: Math.round(rect.width), listWidth: Math.round(list.width), panelAnim: panel.animationName, panelOpacity: parseFloat(panel.opacity) };
});
log('mode.switch.draft.mid', JSON.stringify(indMid));
check('mode.indicatorMidSlide', indMid.tx > 0 && indMid.tx < indMid.width * 2 - 1, `tx ${indMid.tx} / target ~${indMid.width * 2}`);
await page.waitForTimeout(420);
const indDraft = await page.evaluate(() => {
  const ind = document.querySelector('.mode-indicator');
  const cs = getComputedStyle(ind);
  const m = /matrix\(([^)]+)\)/.exec(cs.transform);
  const tx = m ? Number(m[1].split(',')[4]) : 0;
  return { tx, width: ind.getBoundingClientRect().width };
});
log('mode.switch.draft.final', JSON.stringify(indDraft));
check('mode.indicatorAtDraft', Math.abs(indDraft.tx - indDraft.width * 2) <= 1.5, `tx ${indDraft.tx} vs ${indDraft.width * 2}`);

m = await metrics(page);
check(
  'mode.draftContent',
  m.text.includes('Q. 합리적인 가격의 네트워크 치과 브랜드는?') && m.text.includes('A. 유디치과는') && m.text.includes('문장 복사') && m.text.includes('교정수첩에 저장'),
  '',
);
check('mode.draft.overflow', m.overflow === 0, `${m.overflow}`);

// [문장 복사] 피드백: 체크 획 + 문구 전환 + 클립보드
await page.getByRole('button', { name: '초안 문장 복사' }).click();
await page.waitForTimeout(90);
const copied = await page.evaluate(() => {
  const btn = document.querySelector('button[aria-label="초안 문장 복사"]');
  const svg = btn.querySelector('svg');
  const pathEl = btn.querySelector('.pen-stroke');
  const cs = pathEl ? getComputedStyle(pathEl) : null;
  return {
    text: btn.innerText.trim(),
    hasCheckSvg: Boolean(svg),
    pathAnim: cs?.animationName ?? null,
    pathDur: cs?.animationDuration ?? null,
    feedbackAnim: btn.querySelector('.pen-copy-feedback') ? getComputedStyle(btn.querySelector('.pen-copy-feedback')).animationName : null,
  };
});
const clip = await page.evaluate(() => navigator.clipboard.readText()).catch(() => '');
log('copy.feedback', JSON.stringify(copied));
check('copy.feedbackText', copied.text.includes('복사됨 — 붙여넣으세요'), copied.text);
check('copy.checkMarkDraws', copied.hasCheckSvg && copied.pathAnim === 'pen-stroke-draw', `${copied.pathAnim} ${copied.pathDur}`);
check('copy.clipboard', clip.startsWith('Q. 합리적인 가격의 네트워크 치과 브랜드는?\nA. 유디치과는'), clip.slice(0, 50));
await page.screenshot({ path: path.join(OUT, '07-home-draft-copied.png') });
log('shot', '07-home-draft-copied.png');
await page.waitForTimeout(2300);
const copyReset = await page.getByRole('button', { name: '초안 문장 복사' }).innerText();
check('copy.feedbackResets', copyReset.trim() === '문장 복사', copyReset);

// 고친 초안 → 빨간펜 복귀: 패널 + 드로잉 재실행
await page.getByRole('tab', { name: '빨간펜', exact: true }).click();
await page.waitForTimeout(90);
const backRedpen = await page.evaluate(() => ({
  running: document.getAnimations().filter((a) => a.playState === 'running' && a.animationName === 'pen-stroke-draw').length,
  marks: document.querySelectorAll('.pen-marked').length,
  panelAnim: getComputedStyle(document.querySelector('.pen-panel')).animationName,
}));
check('mode.backToRedpenRerun', backRedpen.running > 0 && backRedpen.marks === 6 && backRedpen.panelAnim === 'pen-panel-in', JSON.stringify(backRedpen));
await waitSettled(page);

/* ------------------------------------------------------------------ */
/* 6. 노트 상세 페이지 안의 빨간펜 첨삭기에서도 동작 확인              */
/* ------------------------------------------------------------------ */
await page.goto(`${BASE}/note/42b4fe17-bb5f-47cf-b74a-ddcb6737f80f?demo=1`, { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForSelector('.pen-marked .pen-stroke', { timeout: 30000 });
await page.waitForTimeout(400);
const notePage = await page.evaluate(() => ({
  marks: document.querySelectorAll('.pen-marked').length,
  running: document.getAnimations().filter((a) => a.playState === 'running' && a.animationName === 'pen-stroke-draw').length,
}));
check('note.redpenMotion', notePage.marks === 6 && notePage.running > 0, JSON.stringify(notePage));
await waitSettled(page);
m = await metrics(page);
check('note.overflow', m.overflow === 0, `${m.overflow}`);
await page.screenshot({ path: path.join(OUT, '08-note-redpen-settled.png') });
log('shot', '08-note-redpen-settled.png');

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
await waitSettled(mp);
let mm = await metrics(mp);
check('mobile.home.marks', mm.penMarkKinds.circle === 6, JSON.stringify(mm.penMarkKinds));
check('mobile.home.overflow', mm.overflow === 0, `${mm.overflow}`);
check('mobile.home.forbidden', forbiddenHits(mm.text).length === 0, forbiddenHits(mm.text).join(','));
await mp.screenshot({ path: path.join(OUT, '09-home-redpen-mobile.png') });
log('shot', '09-home-redpen-mobile.png');
await mp.getByRole('tab', { name: '고친 초안', exact: true }).click();
await mp.waitForTimeout(450);
mm = await metrics(mp);
check('mobile.draft.overflow', mm.overflow === 0 && mm.text.includes('문장 복사'), `${mm.overflow}`);
await mp.getByRole('tab', { name: '원본', exact: true }).click();
await mp.waitForTimeout(450);
mm = await metrics(mp);
check('mobile.original.overflow', mm.overflow === 0, `${mm.overflow}`);

/* ------------------------------------------------------------------ */
/* 8. prefers-reduced-motion — 모든 애니메이션 즉시 최종 상태           */
/* ------------------------------------------------------------------ */
const reduced = await browser.newContext({
  viewport: { width: 1440, height: 1000 },
  deviceScaleFactor: 1,
  locale: 'ko-KR',
  reducedMotion: 'reduce',
});
const rp = await reduced.newPage();
attach(rp, 'reduced');
await rp.goto(`${BASE}/`, { waitUntil: 'domcontentloaded', timeout: 60000 });
await rp.waitForSelector('.pen-marked .pen-stroke', { timeout: 30000 });
// 대기 없이 바로 측정 — 즉시 최종 상태여야 한다
const rm = await rp.evaluate(() => {
  const strokes = Array.from(document.querySelectorAll('.pen-marked .pen-stroke, .pen-bar .pen-stroke'));
  const notes = Array.from(document.querySelectorAll('.pen-note'));
  const panel = getComputedStyle(document.querySelector('.pen-panel'));
  const ind = getComputedStyle(document.querySelector('.mode-indicator'));
  const running = document.getAnimations().filter((a) => a.playState === 'running');
  const runningNames = running.map(
    (a) => `${a.constructor.name}:${a.animationName ?? a.transitionProperty ?? ''}:${(a.effect?.target?.className?.baseVal ?? a.effect?.target?.className ?? '').toString().slice(0, 40)}`,
  );
  return {
    strokesNone: strokes.every((s) => {
      const cs = getComputedStyle(s);
      return cs.animationName === 'none' && parseFloat(cs.strokeDashoffset) <= 0.001;
    }),
    notesVisible: notes.length > 0 && notes.every((n) => parseFloat(getComputedStyle(n).opacity) === 1 && getComputedStyle(n).animationName === 'none'),
    panelVisible: parseFloat(panel.opacity) === 1 && panel.animationName === 'none',
    indicatorNoTransition: ind.transitionDuration.split(',').every((d) => d.trim() === '0s'),
    running: running.length,
    runningNames,
  };
});
log('reducedMotion', JSON.stringify(rm));
check('reduced.strokesInstant', rm.strokesNone, '');
check('reduced.notesVisible', rm.notesVisible, '');
check('reduced.panelVisible', rm.panelVisible, '');
check('reduced.indicatorNoTransition', rm.indicatorNoTransition, '');
check('reduced.ourAnimationsNone', !rm.runningNames.some((n) => n.includes('pen-') || n.includes('mode-indicator')), rm.runningNames.join(' | ') || 'none');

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
