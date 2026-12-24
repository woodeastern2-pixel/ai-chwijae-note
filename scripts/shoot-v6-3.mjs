// AI 취재노트 v6.3 「빨간펜 손맛 리파인」 스크린샷 + 검증 스크립트
// 실행 예:
//   PATH=/workspace/.cache/node-v24.24.0-linux-x64/bin:$PATH \
//   LD_LIBRARY_PATH=/workspace/.cache/pw-libs/usr/lib/x86_64-linux-gnu \
//   node scripts/shoot-v6-3.mjs
// 사전 조건: next start -p 3123 (GENRANK_API_KEY 없이 = 저장된 2026-52주 스냅샷 모드)
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire('/workspace/.cache/pw/');
const { chromium } = require('playwright');

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BASE = process.env.BASE ?? 'http://localhost:3123';
const OUT = process.env.OUT ?? path.resolve(__dirname, '../docs/screenshots-v6-3');
const EXEC = process.env.CHROME ?? '/workspace/.cache/pw-browsers/chromium_headless_shell-1187/chrome-linux/headless_shell';
fs.mkdirSync(OUT, { recursive: true });

const FORBIDDEN = ['한눈에 보기', '인사이트', 'AI 코파일럿', '대시보드'];
// 이모지(그림 문자) — 화살표 기호(↗ → 등 신문 지면 표기)는 제외한다.
const EMOJI = /\p{Extended_Pictographic}/gu;
const stripArrows = (s) => s.replace(/[\u2190-\u21FF\u25A0-\u25FF]/g, '');
const EASE = 'cubic-bezier(0.32, 0.72, 0, 1)';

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

async function waitRevealed(page, timeout = 5000) {
  await page.waitForFunction(() => document.querySelectorAll('li[data-pen-row]:not(.pen-pending)').length > 0, { timeout });
}

// 화면에 드러난 카드의 획·메모만 본다. 화면 밖(pending) 카드는 잠겨 있어야 정상.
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

async function rowsState(page) {
  return await page.evaluate(() =>
    Array.from(document.querySelectorAll('li[data-pen-row]')).map((el) => ({
      i: Number(el.dataset.penRow),
      pending: el.classList.contains('pen-pending'),
      top: Math.round(el.getBoundingClientRect().top),
    })),
  );
}

/* ------------------------------------------------------------------ */
/* 1. 데스크톱 1440×1000 — 로드 직후 빨간펜 드로잉 타임라인 측정        */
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
    const strokes = Array.from(document.querySelectorAll('li[data-pen-row]:not(.pen-pending) .pen-marked .pen-stroke, li[data-pen-row]:not(.pen-pending) .pen-bar .pen-stroke'));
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
await waitRevealed(page);
await waitSettled(page);

// 타임라인 — 드러난 카드는 0 → 140 → 280ms, 화면 밖 카드는 잠금
const timeline = await page.evaluate(() => {
  const read = (el) => {
    const cs = getComputedStyle(el);
    return {
      delay: Math.round(parseFloat(cs.animationDelay) * 1000),
      dur: Math.round(parseFloat(cs.animationDuration) * 1000),
      ease: cs.animationTimingFunction,
      name: cs.animationName,
    };
  };
  const rows = Array.from(document.querySelectorAll('li[data-pen-row]'));
  const marks = [];
  const bars = [];
  const notes = [];
  rows.forEach((li) => {
    const i = Number(li.dataset.penRow);
    const pending = li.classList.contains('pen-pending');
    const mark = li.querySelector('.pen-marked');
    if (mark) marks.push({ row: i, kind: mark.getAttribute('data-mark'), pending, ...read(mark.querySelector('.pen-stroke')) });
    const bar = li.querySelector('.pen-bar .pen-stroke');
    if (bar) bars.push({ row: i, pending, ...read(bar) });
    const note = li.querySelector('.pen-note');
    if (note) notes.push({ row: i, pending, ...read(note) });
  });
  const panel = getComputedStyle(document.querySelector('.pen-panel'));
  return { marks, bars, notes, panel: { name: panel.animationName, dur: panel.animationDuration, ease: panel.animationTimingFunction }, rows: rows.length };
});
log('motion.marks', JSON.stringify(timeline.marks));
log('motion.bars', JSON.stringify(timeline.bars));
log('motion.notes', JSON.stringify(timeline.notes));

const revealedMarks = timeline.marks.filter((m) => !m.pending);
const pendingMarks = timeline.marks.filter((m) => m.pending);
check(
  'motion.stagger140ms',
  revealedMarks.length >= 2 && revealedMarks.every((m, i) => m.delay === i * 140),
  revealedMarks.map((m) => m.delay).join(','),
);
check(
  'motion.firstCardImmediate',
  revealedMarks[0]?.delay === 0,
  `${revealedMarks[0]?.delay}ms`,
);
check('motion.top3OnlyInView', revealedMarks.length === 3 && pendingMarks.length === 3, `revealed ${revealedMarks.length}, pending ${pendingMarks.length}`);
check(
  'motion.pendingLocked',
  pendingMarks.every((m) => m.name === 'none') && timeline.marks.length === 6,
  timeline.marks.filter((m) => m.pending).map((m) => `${m.row}:${m.name}`).join(','),
);
check('motion.circleDur', revealedMarks.every((m) => m.kind !== 'circle' || m.dur === 560), [...new Set(revealedMarks.map((m) => m.dur))].join(',') + 'ms');
check(
  'motion.easing',
  [...revealedMarks, ...timeline.bars.filter((b) => !b.pending), ...timeline.notes.filter((n) => !n.pending)].every((a) => a.ease === EASE),
  revealedMarks[0]?.ease,
);
const maxEnd = Math.max(...revealedMarks.map((m) => m.delay + m.dur));
check('motion.top3DrawUnder1000ms', maxEnd <= 1000, `${maxEnd}ms`);

// 메모는 획의 70% 지점에 툭: note.delay = row delay + round(dur*0.7)
const noteGap = timeline.notes
  .filter((n) => !n.pending)
  .map((n) => {
    const m = revealedMarks.find((x) => x.row === n.row);
    return m ? n.delay - m.delay : null;
  });
const expectNoteGap = revealedMarks.map((m) => Math.round(m.dur * 0.7));
check('motion.noteAt70pct', JSON.stringify(noteGap) === JSON.stringify(expectNoteGap), `${noteGap.join(',')} vs ${expectNoteGap.join(',')}ms`);
check(
  'motion.noteAnim',
  timeline.notes.filter((n) => !n.pending).every((n) => n.name === 'pen-note-in' && n.dur === 300 && n.ease === EASE),
  JSON.stringify(timeline.notes[0]),
);
check(
  'motion.pendingNoteHidden',
  timeline.notes.filter((n) => n.pending).every((n) => n.name === 'none'),
  timeline.notes.filter((n) => n.pending).map((n) => `${n.row}:${n.name}`).join(','),
);
check(
  'motion.panelAnim',
  timeline.panel.name === 'pen-panel-in' && timeline.panel.dur === '0.22s' && timeline.panel.ease === EASE,
  `${timeline.panel.name} ${timeline.panel.dur} ${timeline.panel.ease}`,
);

// 실제 시간 진행 샘플
const samples = await page.evaluate(() => window.__penSamples ?? []);
const firstSeenAt = samples[0]?.t ?? null;
let finishedAt = null;
for (let i = 0; i < samples.length; i += 1) {
  if (samples[i].o.every((v) => v <= 0.01)) {
    finishedAt = samples[i].t;
    break;
  }
}
const midSamples = samples.filter((s) => s.o.some((v) => v > 0.05 && v < 0.95)).length;
const liveDuration = firstSeenAt !== null && finishedAt !== null ? finishedAt - firstSeenAt : null;
log('motion.liveSamples', `${samples.length} samples, midStates ${midSamples}, firstSeen ${firstSeenAt}ms, finished ${finishedAt}ms, liveDuration ${liveDuration}ms`);
check('motion.liveProgressed', midSamples >= 5 && finishedAt !== null, `midStates ${midSamples}`);
check('motion.liveFinishedUnder1100ms', liveDuration !== null && liveDuration <= 1100, `${liveDuration}ms from first painted stroke`);

let m = await metrics(page);
check('desktop.home.h1', m.text.includes('“합리적인 가격의 네트워크 치과 브랜드는?”'), m.text.split('\n').find((l) => l.includes('합리적인')) ?? '');
check('desktop.home.defaultRedpen', (await page.getByRole('tab', { name: '빨간펜', exact: true }).getAttribute('aria-selected')) === 'true');
check('desktop.home.modes', (await page.getByRole('tablist', { name: '첨삭 단계' }).getByRole('tab').allInnerTexts()).map((t) => t.trim()).join(' | ') === '원본 | 빨간펜 | 고친 초안');
check('desktop.home.circleMarks', m.penMarkKinds.circle === 6 && m.penMarkKinds.underline === undefined && m.penMarkKinds.strike === undefined, JSON.stringify(m.penMarkKinds));
check('desktop.home.barsNoneWhenAllMentioned', m.penBars === 0, `bars ${m.penBars}`);
check('desktop.home.noteText', m.text.includes('1위로 꼽았다 — 근거 있음'), '');
check('desktop.home.naturalKorean', m.text.includes('꼽았다') && !m.text.includes('불렀다'), '');
check('desktop.home.overflow', m.overflow === 0, `${m.overflow}`);
check('desktop.home.forbidden', forbiddenHits(m.text).length === 0, forbiddenHits(m.text).join(','));
await page.screenshot({ path: path.join(OUT, '01-redpen-settled.png') });
log('shot', '01-redpen-settled.png');

/* ------------------------------------------------------------------ */
/* 2. 새 로드 — 드로잉 도중(320ms)·메모 등장(70%)을 정확히 포착          */
/* ------------------------------------------------------------------ */
await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForSelector('.pen-marked .pen-stroke', { timeout: 30000 });
await waitRevealed(page);
const mid = await page.evaluate(() => {
  document.getAnimations().forEach((a) => {
    a.pause();
    a.currentTime = 320;
  });
  const notes = Array.from(document.querySelectorAll('.pen-note')).map((el) => parseFloat(getComputedStyle(el).opacity));
  const markedOffs = Array.from(document.querySelectorAll('li[data-pen-row]')).map((li) => {
    const el = li.querySelector('.pen-marked');
    if (!el) return { row: Number(li.dataset.penRow), pending: li.classList.contains('pen-pending'), off: null };
    const p = el.querySelector('.pen-stroke');
    return {
      row: Number(li.dataset.penRow),
      pending: li.classList.contains('pen-pending'),
      kind: el.getAttribute('data-mark'),
      off: Math.round(parseFloat(getComputedStyle(p).strokeDashoffset) * 100) / 100,
    };
  });
  return { markedOffs, notes };
});
log('motion.mid320', JSON.stringify(mid.markedOffs));
check(
  'motion.midFramePartial',
  mid.markedOffs.some((x) => !x.pending && x.off > 0.05 && x.off < 0.95) && mid.markedOffs.filter((x) => x.pending).every((x) => x.off === 1),
  'top card strokes mid-draw, pending rows untouched (dashoffset 1)',
);
check('motion.midFrameNotesHidden', mid.notes.every((o) => o === 0), mid.notes.join(','));
await page.screenshot({ path: path.join(OUT, '03-redpen-mid-draw.png') });
log('shot', '03-redpen-mid-draw.png');

// 메모 등장 순간(첫 카드 noteDelay 392ms + 120ms): translateX(4px→0) + scale(0.97→1) 중간 상태
const noteMidAnim = await page.evaluate(() => {
  document.getAnimations().forEach((a) => {
    a.pause();
    a.currentTime = 392 + 110;
  });
  const n = document.querySelector('.pen-note');
  const cs = getComputedStyle(n);
  return { opacity: parseFloat(cs.opacity), transform: cs.transform };
});
log('motion.noteMid', JSON.stringify(noteMidAnim));
const mat = /matrix\(([^)]+)\)/.exec(noteMidAnim.transform)?.[1]?.split(',').map(Number);
check(
  'motion.notePopFromRightAndScale',
  noteMidAnim.opacity > 0 && noteMidAnim.opacity < 1 && mat && mat[0] > 0.96 && mat[0] < 1 && mat[4] > 0.3 && mat[4] <= 4.1,
  `opacity ${noteMidAnim.opacity}, scale ${mat?.[0]}, tx ${mat?.[4]}`,
);

// 재개하고 완료까지 대기
await page.evaluate(() => document.getAnimations().forEach((a) => a.play()));
await waitSettled(page);

/* ------------------------------------------------------------------ */
/* 3. 스크롤 진입 — 아래 카드는 스크롤할 때 그 카드부터 0 → 140ms         */
/* ------------------------------------------------------------------ */
await page.evaluate(() => window.scrollTo({ top: 500, behavior: 'instant' }));
await page.waitForTimeout(90);
const afterScroll = await page.evaluate(() => {
  const rows = Array.from(document.querySelectorAll('li[data-pen-row]')).map((el) => {
    const mark = el.querySelector('.pen-marked .pen-stroke');
    const bar = el.querySelector('.pen-bar .pen-stroke');
    const note = el.querySelector('.pen-note');
    return {
      i: Number(el.dataset.penRow),
      pending: el.classList.contains('pen-pending'),
      delay: mark ? Math.round(parseFloat(getComputedStyle(mark).animationDelay) * 1000) : bar ? Math.round(parseFloat(getComputedStyle(bar).animationDelay) * 1000) : null,
      noteDelay: note ? Math.round(parseFloat(getComputedStyle(note).animationDelay) * 1000) : null,
    };
  });
  return rows;
});
log('scroll.rows', JSON.stringify(afterScroll));
const wave2 = afterScroll.filter((r) => r.i >= 3 && !r.pending);
check('scroll.newRowsReveal', wave2.length >= 1 && wave2.every((r, i) => r.delay === i * 140), wave2.map((r) => `${r.i}:${r.delay}`).join(','));
check('scroll.lastRowStillPending', afterScroll[5].pending, `row5 pending ${afterScroll[5].pending}`);
await page.waitForTimeout(180);
await page.screenshot({ path: path.join(OUT, '04-redpen-scroll-reveal.png') });
log('shot', '04-redpen-scroll-reveal.png');
await waitSettled(page);
await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }));
await page.waitForTimeout(180);
const bottom = await page.evaluate(() =>
  Array.from(document.querySelectorAll('li[data-pen-row]')).map((el) => ({
    i: Number(el.dataset.penRow),
    pending: el.classList.contains('pen-pending'),
  })),
);
check('scroll.bottomAllRevealed', bottom.every((r) => !r.pending), JSON.stringify(bottom));
await waitSettled(page);
m = await metrics(page);
check('scroll.allNotesVisible', m.penNotes === 6, `notes ${m.penNotes}`);
await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
await page.waitForTimeout(250);

/* ------------------------------------------------------------------ */
/* 4. 브랜드 전환 — 서울대학교치과병원: 재실행 + 취소선·누락 바 확인     */
/* ------------------------------------------------------------------ */
await page.evaluate(() => document.querySelectorAll('.pen-panel .pen-stroke').forEach((el) => el.setAttribute('data-probe', 'old')));
await page.getByRole('button', { name: '서울대학교치과병원', exact: true }).click();
await page.waitForTimeout(160);
const afterBrand = await page.evaluate(() => {
  const running = document.getAnimations().filter((a) => a.playState === 'running' && a.animationName === 'pen-stroke-draw').length;
  const oldLeft = document.querySelectorAll('[data-probe="old"]').length;
  const marks = Array.from(document.querySelectorAll('.pen-marked')).map((el) => el.getAttribute('data-mark'));
  const counts = marks.reduce((acc, k) => ({ ...acc, [k]: (acc[k] ?? 0) + 1 }), {});
  const bars = document.querySelectorAll('.pen-bar').length;
  const notes = Array.from(document.querySelectorAll('.pen-note')).map((n) => ({ op: parseFloat(getComputedStyle(n).opacity), pending: n.closest('li').classList.contains('pen-pending') }));
  const revealed = document.querySelectorAll('li[data-pen-row]:not(.pen-pending)').length;
  const panel = getComputedStyle(document.querySelector('.pen-panel'));
  return {
    running,
    oldLeft,
    counts,
    bars,
    revealed,
    pendingNotesHidden: notes.every((n) => !n.pending || n.op === 0),
    panelAnim: panel.animationName,
    panelDur: panel.animationDuration,
  };
});
log('brand.switch.immediate', JSON.stringify(afterBrand));
check('brand.switch.remountRerun', afterBrand.oldLeft === 0 && afterBrand.running > 0, `old ${afterBrand.oldLeft}, running ${afterBrand.running}`);
check('brand.switch.marksKinds', afterBrand.counts.strike === 1 && afterBrand.counts.circle === 1, JSON.stringify(afterBrand.counts));
check('brand.switch.missingBars', afterBrand.bars === 2, `bars ${afterBrand.bars} (Claude strike + 네이버 AI 브리핑 caret)`);
check('brand.switch.pendingNotesHidden', afterBrand.pendingNotesHidden, 'pending rows stay locked after switch');
check('brand.switch.panelAnim', afterBrand.panelAnim === 'pen-panel-in' && afterBrand.panelDur === '0.22s', `${afterBrand.panelAnim} ${afterBrand.panelDur}`);
await waitSettled(page);
await page.screenshot({ path: path.join(OUT, '02-redpen-snu-settled.png') });
log('shot', '02-redpen-snu-settled.png');
m = await metrics(page);
check('brand.switch.content', m.text.includes('서울대학교치과병원 누락 — 1위 연세대학교 치과대학병원') && m.text.includes('AI 6곳 중 4곳 언급'), '');
check('brand.switch.overflow', m.overflow === 0, `${m.overflow}`);

/* ------------------------------------------------------------------ */
/* 5. 질문 전환 — 서울대 사랑니(4주 통계 1/6) · 유디치과 0/6 · 준오 밑줄  */
/* ------------------------------------------------------------------ */
await page.evaluate(() => document.querySelectorAll('.pen-panel .pen-stroke').forEach((el) => el.setAttribute('data-probe', 'old')));
await page.locator('#rp-question').selectOption('health-dental-best-wisdom-tooth');
await page.waitForTimeout(160);
const afterQ = await page.evaluate(() => ({
  oldLeft: document.querySelectorAll('[data-probe="old"]').length,
  running: document.getAnimations().filter((a) => a.playState === 'running' && a.animationName === 'pen-stroke-draw').length,
  bars: document.querySelectorAll('.pen-bar').length,
  marks: document.querySelectorAll('.pen-marked').length,
  pending: document.querySelectorAll('li.pen-pending').length,
}));
log('question.switch.snuStats.immediate', JSON.stringify(afterQ));
check('question.switch.remountRerun', afterQ.oldLeft === 0 && afterQ.running > 0, `old ${afterQ.oldLeft}, running ${afterQ.running}`);
check('question.switch.statsMissingBars', afterQ.bars === 5 && afterQ.marks === 0, `bars ${afterQ.bars}, marks ${afterQ.marks}`);
await waitSettled(page);
m = await metrics(page);
check('question.switch.statsContent', m.text.includes('4주 통계 · AI 6곳 중 1곳 언급') && m.text.includes('4주 0/'), '');
check('question.switch.overflow', m.overflow === 0, `${m.overflow}`);
await page.screenshot({ path: path.join(OUT, '11-home-snu-stats-settled.png') });
log('shot', '11-home-snu-stats-settled.png');

await page.getByRole('button', { name: '유디치과', exact: true }).click();
await page.waitForTimeout(120);
await waitRevealed(page);
await waitSettled(page);
await page.locator('#rp-question').selectOption('health-dental-best-wisdom-tooth');
await page.waitForTimeout(120);
await waitRevealed(page);
await waitSettled(page);
m = await metrics(page);
log('wisdom.udd.marks', `${JSON.stringify(m.penMarkKinds)} bars ${m.penBars}`);
check('wisdom.udd.strikeAndBars', m.penMarkKinds.strike === 3 && m.penBars === 6, `${JSON.stringify(m.penMarkKinds)} bars ${m.penBars}`);
check('wisdom.udd.content', m.text.includes('AI 6곳 중 0곳 언급 · 전부 누락') && m.text.includes('유디치과 누락 — 1위 '), '');
check('wisdom.udd.overflow', m.overflow === 0, `${m.overflow}`);
await page.screenshot({ path: path.join(OUT, '07-home-wisdom-allmissing-settled.png') });
log('shot', '07-home-wisdom-allmissing-settled.png');

await page.getByRole('button', { name: '준오헤어', exact: true }).click();
await page.waitForTimeout(120);
await waitRevealed(page);
await waitSettled(page);
m = await metrics(page);
log('underline.brand', JSON.stringify(m.penMarkKinds));
check('underline.marks', m.penMarkKinds.underline === 2 && m.penMarkKinds.circle === 2 && m.penBars === 0, JSON.stringify(m.penMarkKinds));
check('underline.overflow', m.overflow === 0, `${m.overflow}`);
await page.screenshot({ path: path.join(OUT, '08-home-juno-underline-settled.png') });
log('shot', '08-home-juno-underline-settled.png');

// 유디치과 + 기본 질문(6/6 1위)으로 복귀
await page.getByRole('button', { name: '유디치과', exact: true }).click();
await page.waitForTimeout(120);
await waitRevealed(page);
await waitSettled(page);
await page.locator('#rp-question').selectOption('dental-network-brands-affordable');
await page.waitForTimeout(120);
await waitRevealed(page);
await waitSettled(page);

/* ------------------------------------------------------------------ */
/* 6. 3단 스위치 — 인디케이터 정렬 · 높이 안정화 · 패널 전환 · 복사       */
/* ------------------------------------------------------------------ */
const indicatorCss = await page.evaluate(() => {
  const ind = document.querySelector('.mode-indicator');
  const cs = getComputedStyle(ind);
  return {
    transitionProperty: cs.transitionProperty,
    transitionDuration: cs.transitionDuration,
    transitionEase: cs.transitionTimingFunction,
    bg: cs.backgroundColor,
  };
});
log('mode.indicator', JSON.stringify(indicatorCss));
check(
  'mode.indicatorCss',
  indicatorCss.transitionProperty.includes('transform') &&
    indicatorCss.transitionDuration.startsWith('0.3s') &&
    indicatorCss.transitionEase === EASE,
  `${indicatorCss.transitionProperty} ${indicatorCss.transitionDuration} ${indicatorCss.transitionEase}`,
);
check('mode.indicatorRed', indicatorCss.bg === 'rgb(184, 50, 39)', indicatorCss.bg);

async function indicatorFit(page) {
  return await page.evaluate(() => {
    const ind = document.querySelector('.mode-indicator').getBoundingClientRect();
    const tabs = Array.from(document.querySelectorAll('[role="tab"]')).map((t) => t.getBoundingClientRect());
    return {
      ind: { l: Math.round(ind.left * 10) / 10, r: Math.round(ind.right * 10) / 10 },
      tabs: tabs.map((t) => ({ l: Math.round(t.left * 10) / 10, r: Math.round(t.right * 10) / 10 })),
    };
  });
}
const fitRedpen = await indicatorFit(page);
const fitBest = fitRedpen.tabs.reduce((best, t, i) => (Math.abs(t.l - fitRedpen.ind.l) < Math.abs(fitRedpen.tabs[best].l - fitRedpen.ind.l) ? i : best), 0);
check(
  'mode.indicatorAlignRedpen',
  fitBest === 1 && Math.abs(fitRedpen.ind.l - fitRedpen.tabs[1].l) <= 1.2 && Math.abs(fitRedpen.ind.r - fitRedpen.tabs[1].r) <= 1.2,
  `ind ${fitRedpen.ind.l}..${fitRedpen.ind.r} vs tab1 ${fitRedpen.tabs[1].l}..${fitRedpen.tabs[1].r}`,
);

// 빨간펜(1) → 원본(0)
const wrapH0 = await page.evaluate(() => Math.round(document.querySelector('.pen-panel').parentElement.getBoundingClientRect().height));
await page.getByRole('tab', { name: '원본', exact: true }).click();
const indEarly = await page.evaluate(() => {
  const ind = document.querySelector('.mode-indicator');
  const anims = ind.getAnimations().map((a) => `${a.constructor.name}:${a.transitionProperty ?? a.animationName}`);
  const panel = getComputedStyle(document.querySelector('.pen-panel'));
  return {
    anims,
    panelAnim: panel.animationName,
    panelDur: panel.animationDuration,
    panelOpacity: parseFloat(panel.opacity),
  };
});
log('mode.switch.original.early', JSON.stringify(indEarly));
check('mode.indicatorTransitions', indEarly.anims.some((a) => a.includes('CSSTransition') && a.includes('transform')), indEarly.anims.join(','));
check('mode.panelAnim', indEarly.panelAnim === 'pen-panel-in' && indEarly.panelDur === '0.22s', `${indEarly.panelAnim} ${indEarly.panelDur}`);
check('mode.panelFade', indEarly.panelOpacity < 1, `opacity ${indEarly.panelOpacity}`);
await page.waitForTimeout(480);
const fitOriginal = await indicatorFit(page);
check(
  'mode.indicatorAlignOriginal',
  Math.abs(fitOriginal.ind.l - fitOriginal.tabs[0].l) <= 1.2 && Math.abs(fitOriginal.ind.r - fitOriginal.tabs[0].r) <= 1.2,
  `ind ${fitOriginal.ind.l}..${fitOriginal.ind.r} vs tab0 ${fitOriginal.tabs[0].l}..${fitOriginal.tabs[0].r}`,
);
m = await metrics(page);
check('mode.originalContent', m.text.includes('꼽았다 · 1위') && m.penMarks === 0, `marks ${m.penMarks}`);
check('mode.original.overflow', m.overflow === 0, `${m.overflow}`);
await page.screenshot({ path: path.join(OUT, '05-home-original.png') });
log('shot', '05-home-original.png');

// 원본(0) → 고친 초안(2): 인디케이터 두 칸 슬라이드 + 높이 점프 없이 부드럽게 줄어듦
const hBefore = await page.evaluate(() => Math.round(document.querySelector('.pen-panel').parentElement.getBoundingClientRect().height));
await page.evaluate(() => {
  window.__hSamples = [];
  const t0 = performance.now();
  const tick = () => {
    const w = document.querySelector('.pen-panel').parentElement;
    const f = document.querySelector('article footer').getBoundingClientRect();
    window.__hSamples.push({ t: Math.round(performance.now() - t0), h: Math.round(w.getBoundingClientRect().height), ft: Math.round(f.top) });
    if (performance.now() - t0 < 900) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
});
await page.getByRole('tab', { name: '고친 초안', exact: true }).click();
await page.waitForTimeout(70);
const draftMid = await page.evaluate(() => {
  const ind = document.querySelector('.mode-indicator');
  const cs = getComputedStyle(ind);
  const mm = /matrix\(([^)]+)\)/.exec(cs.transform);
  const tx = mm ? Number(mm[1].split(',')[4]) : 0;
  const w = document.querySelector('.pen-panel').parentElement;
  const ws = getComputedStyle(w);
  const footer = document.querySelector('article footer').getBoundingClientRect();
  const panel = getComputedStyle(document.querySelector('.pen-panel'));
  return {
    tx,
    width: Math.round(ind.getBoundingClientRect().width * 10) / 10,
    wrapH: Math.round(w.getBoundingClientRect().height),
    wrapStyleH: w.style.height,
    wrapTransition: ws.transitionDuration,
    footerTop: Math.round(footer.top),
    panelAnim: panel.animationName,
    panelOpacity: parseFloat(panel.opacity),
  };
});
log('mode.switch.draft.mid', JSON.stringify(draftMid));
check('mode.indicatorMidSlide', draftMid.tx > 0 && draftMid.tx < draftMid.width * 2 - 1, `tx ${draftMid.tx} / target ~${draftMid.width * 2}`);
check(
  'height.lockedAndAnimating',
  draftMid.wrapStyleH !== '' && draftMid.wrapTransition === '0.34s' && draftMid.wrapH < hBefore - 20,
  `h ${hBefore} → ${draftMid.wrapH} (style ${draftMid.wrapStyleH}, ${draftMid.wrapTransition})`,
);
await page.waitForTimeout(520);
const draftEnd = await page.evaluate(() => {
  const w = document.querySelector('.pen-panel').parentElement;
  const r = w.getBoundingClientRect();
  const inner = document.querySelector('.pen-panel').getBoundingClientRect();
  return { wrapH: Math.round(r.height * 10) / 10, innerH: Math.round(inner.height * 10) / 10, styleH: w.style.height, overflow: w.style.overflow };
});
const hSamples = await page.evaluate(() => window.__hSamples);
const distinct = hSamples.map((s) => s.h).filter((v, i, a) => i === 0 || v !== a[i - 1]);
const footerSteps = hSamples.map((s) => s.ft).filter((v, i, a) => i === 0 || v !== a[i - 1]);
log('height.samples', `${hSamples.length} samples, distinct ${distinct.length}, first ${distinct.slice(0, 4).join('→')}, last ${distinct.slice(-2).join('→')}, footerSteps ${footerSteps.length}`);
check('height.smoothRelease', distinct.length >= 8 && distinct[0] >= hBefore - 2, `distinct ${distinct.length}, first ${distinct[0]} (from ${hBefore})`);
check('height.noFooterJump', footerSteps.length >= 8, `footer steps ${footerSteps.length}`);
check(
  'height.settledAuto',
  draftEnd.styleH === '' && draftEnd.overflow === '' && Math.abs(draftEnd.wrapH - draftEnd.innerH) <= 1,
  `wrap ${draftEnd.wrapH} vs inner ${draftEnd.innerH}, style '${draftEnd.styleH}'`,
);
const fitDraft = await indicatorFit(page);
check(
  'mode.indicatorAlignDraft',
  Math.abs(fitDraft.ind.l - fitDraft.tabs[2].l) <= 1.2 && Math.abs(fitDraft.ind.r - fitDraft.tabs[2].r) <= 1.2,
  `ind ${fitDraft.ind.l}..${fitDraft.ind.r} vs tab2 ${fitDraft.tabs[2].l}..${fitDraft.tabs[2].r}`,
);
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
await page.screenshot({ path: path.join(OUT, '06-home-draft-copied.png') });
log('shot', '06-home-draft-copied.png');
await page.waitForTimeout(2300);
const copyReset = await page.getByRole('button', { name: '초안 문장 복사' }).innerText();
check('copy.feedbackResets', copyReset.trim() === '문장 복사', copyReset);

// 고친 초안 → 빨간펜 복귀: 높이 늘어나며 + 획 재실행 + 위 3개부터 다시
const hShort = await page.evaluate(() => Math.round(document.querySelector('.pen-panel').parentElement.getBoundingClientRect().height));
await page.getByRole('tab', { name: '빨간펜', exact: true }).click();
await page.waitForTimeout(140);
const backRedpen = await page.evaluate(() => {
  const w = document.querySelector('.pen-panel').parentElement;
  return {
    running: document.getAnimations().filter((a) => a.playState === 'running' && a.animationName === 'pen-stroke-draw').length,
    marks: document.querySelectorAll('.pen-marked').length,
    revealed: document.querySelectorAll('li[data-pen-row]:not(.pen-pending)').length,
    pending: document.querySelectorAll('li.pen-pending').length,
    pendingHidden: Array.from(document.querySelectorAll('li.pen-pending .pen-note')).every((n) => parseFloat(getComputedStyle(n).opacity) === 0),
    panelAnim: getComputedStyle(document.querySelector('.pen-panel')).animationName,
    wrapStyleH: w.style.height,
    wrapH: Math.round(w.getBoundingClientRect().height),
  };
});
log('mode.backToRedpen.early', JSON.stringify(backRedpen));
check(
  'mode.backToRedpenRerun',
  backRedpen.running > 0 && backRedpen.marks === 6 && backRedpen.panelAnim === 'pen-panel-in' && backRedpen.revealed === 3 && backRedpen.pending === 3 && backRedpen.pendingHidden,
  JSON.stringify(backRedpen),
);
check('mode.backToRedpenGrows', backRedpen.wrapStyleH !== '' && backRedpen.wrapH > hShort + 20, `h ${hShort} → ${backRedpen.wrapH}`);
await waitSettled(page);
const fitBack = await indicatorFit(page);
check('mode.indicatorAlignBack', Math.abs(fitBack.ind.l - fitBack.tabs[1].l) <= 1.2 && Math.abs(fitBack.ind.r - fitBack.tabs[1].r) <= 1.2, `ind ${fitBack.ind.l}..${fitBack.ind.r} vs tab1 ${fitBack.tabs[1].l}..${fitBack.tabs[1].r}`);
await page.waitForTimeout(450);
const backEnd = await page.evaluate(() => {
  const w = document.querySelector('.pen-panel').parentElement;
  return { styleH: w.style.height, h: Math.round(w.getBoundingClientRect().height) };
});
check('mode.backToRedpenSettled', backEnd.styleH === '' && Math.abs(backEnd.h - wrapH0) <= 2, `h ${backEnd.h} vs initial ${wrapH0}, style '${backEnd.styleH}'`);

/* ------------------------------------------------------------------ */
/* 7. 노트 상세 페이지 안의 빨간펜 첨삭기                              */
/* ------------------------------------------------------------------ */
await page.goto(`${BASE}/note/42b4fe17-bb5f-47cf-b74a-ddcb6737f80f?demo=1`, { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForSelector('.pen-marked .pen-stroke', { timeout: 30000 });
await waitRevealed(page);
const notePage = await page.evaluate(() => ({
  marks: document.querySelectorAll('.pen-marked').length,
  revealed: document.querySelectorAll('li[data-pen-row]:not(.pen-pending)').length,
  running: document.getAnimations().filter((a) => a.playState === 'running' && a.animationName === 'pen-stroke-draw').length,
}));
check('note.redpenMotion', notePage.marks === 6 && notePage.revealed >= 1 && notePage.running > 0, JSON.stringify(notePage));
await waitSettled(page);
m = await metrics(page);
check('note.overflow', m.overflow === 0, `${m.overflow}`);
await page.screenshot({ path: path.join(OUT, '10-note-redpen-settled.png') });
log('shot', '10-note-redpen-settled.png');

log('desktop.consoleErrors', consoleErrors.length);

/* ------------------------------------------------------------------ */
/* 8. 모바일 390×844                                                    */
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
check('mobile.home.marks', mm.penMarkKinds.circle === 6 && mm.revealed >= 1 && mm.pending >= 1, `${JSON.stringify(mm.penMarkKinds)} revealed ${mm.revealed} pending ${mm.pending}`);
check('mobile.home.overflow', mm.overflow === 0, `${mm.overflow}`);
check('mobile.home.forbidden', forbiddenHits(mm.text).length === 0, forbiddenHits(mm.text).join(','));
await mp.screenshot({ path: path.join(OUT, '09-home-redpen-mobile.png') });
log('shot', '09-home-redpen-mobile.png');
await mp.getByRole('tab', { name: '고친 초안', exact: true }).click();
await mp.waitForTimeout(500);
mm = await metrics(mp);
check('mobile.draft.overflow', mm.overflow === 0 && mm.text.includes('문장 복사'), `${mm.overflow}`);
await mp.getByRole('tab', { name: '원본', exact: true }).click();
await mp.waitForTimeout(500);
mm = await metrics(mp);
check('mobile.original.overflow', mm.overflow === 0, `${mm.overflow}`);

/* ------------------------------------------------------------------ */
/* 9. prefers-reduced-motion — 모든 애니메이션 즉시 최종 상태           */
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
// reduced-motion 에서는 모드 전환 높이 잠금도 쓰지 않는다
await rp.getByRole('tab', { name: '고친 초안', exact: true }).click();
await rp.waitForTimeout(60);
const rmDraft = await rp.evaluate(() => {
  const w = document.querySelector('.pen-panel').parentElement;
  return { styleH: w.style.height, styleTrans: w.style.transition };
});
check('reduced.noHeightLock', rmDraft.styleH === '' && rmDraft.styleTrans === '', JSON.stringify(rmDraft));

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
