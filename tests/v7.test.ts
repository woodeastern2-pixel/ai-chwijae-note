import assert from 'node:assert/strict';
import test from 'node:test';
import { buildNote } from '../lib/report/buildNote';
import { buildRedPenBrand } from '../lib/report/redpen';
import { evaluateDraft } from '../lib/report/draftCheck';
import {
  NOTEBOOK_KEY,
  getDraftProgress,
  parseNotebook,
  saveDraftProgress,
  serializeNotebook,
  snapshotFromReport,
} from '../lib/report/notebook';

const IDS = [
  '42b4fe17-bb5f-47cf-b74a-ddcb6737f80f',
  '985a9c57-39ac-4444-9259-99c371000639',
  '61887c16-3078-4d3f-aab1-24fce6e19c63',
  '2c441e63-29f9-4098-ad0e-30a228c02e07',
];

test('v7 불변 조건 — 모든 브랜드·모든 시트에 파생 지표 3종과 초안 기준이 실린다', async () => {
  for (const id of IDS) {
    const note = await buildNote(id, { preferSeed: true });
    const brand = buildRedPenBrand(note);
    assert.ok(brand.rivalEntityUrl === null || brand.rivalEntityUrl.startsWith('https://www.genrank.com/ko-kr/e/'));
    for (const s of brand.sheets) {
      // 파생 지표 3종
      assert.ok(s.derived.consistency.score >= 0 && s.derived.consistency.score <= 100);
      assert.equal(s.derived.consistency.sampleSize, s.lines.length);
      assert.ok(s.derived.consistency.formula.includes('ln'));
      assert.equal(s.derived.sourceBattle.count >= 0, true);
      assert.ok(s.derived.sourceBattle.top.length <= 3);
      assert.equal(s.derived.weekly.inclusionWeeklyComparable, false);
      assert.ok(s.derived.weekly.spark.length <= 4);

      // 초안 기준: 브랜드명 + 핵심 기준어 1~2개 + 출처 + 자리표시자
      const ids = s.criteria.map((c) => c.id);
      assert.ok(ids.includes('brand'));
      assert.ok(ids.includes('keyword:0'));
      const keywords = ids.filter((x) => x.startsWith('keyword:'));
      assert.ok(keywords.length >= 1 && keywords.length <= 2, `${s.questionSlug} keywords ${keywords.length}`);
      assert.ok(ids.includes('source'));
      assert.ok(ids.includes('fill'));
      assert.equal(s.criteria.length, 1 + keywords.length + 1 + 1, `${brand.name} ${s.questionSlug} 기준 수`);
      assert.equal(s.criteria[0].target, brand.name);
      for (const k of s.criteria.filter((c) => c.kind === 'keyword')) {
        assert.ok(s.questionText.includes(k.target), `기준어 ${k.target} 은 질문 원문에서 나온 말`);
      }

      // 자동 초안 채점은 항상 같은 결과(결정적)이고, 기준 수를 넘지 않는다
      const ev = evaluateDraft(s.draft.a, s.criteria, s.questionText);
      assert.equal(ev.total, s.criteria.length);
      assert.ok(ev.matched >= 1 && ev.matched <= ev.total);
      assert.equal(ev.scoreText, `${ev.matched}/${ev.total}`);
    }
  }
});

test('내 취재수첩 지난 스냅샷 비교 — 첫 기록은 previous null, 다시 기록하면 직전 충족도를 돌려준다', async () => {
  const note = await buildNote(IDS[0], { preferSeed: true });
  const brand = buildRedPenBrand(note);
  const sheet = brand.sheets.find((s) => s.questionSlug === brand.defaultQuestionSlug)!;
  const snapshot = snapshotFromReport(note);
  const auto = evaluateDraft(sheet.draft.a, sheet.criteria, sheet.questionText);

  let state = parseNotebook(null);
  const first = saveDraftProgress(state, {
    brandId: brand.id,
    brandSlug: brand.slug,
    brandName: brand.name,
    snapshot,
    questionSlug: sheet.questionSlug,
    matched: auto.matched,
    total: auto.total,
    text: sheet.draft.a,
    now: new Date('2026-12-24T06:00:00Z'),
  });
  assert.equal(first.previous, null, '첫 기록은 이전 기록이 없다');
  assert.equal(first.current.matched, 2);
  assert.equal(first.current.total, 5);
  assert.equal(first.current.rank, 2);
  assert.equal(first.current.mentions4w, 32);
  state = first.state;

  // 직렬화 → 파싱 왕복 후에도 남는다
  const round = parseNotebook(serializeNotebook(state));
  const stored = getDraftProgress(round, brand.id, sheet.questionSlug);
  assert.ok(stored);
  assert.equal(stored.matched, 2);
  assert.equal(stored.text, sheet.draft.a);
  assert.equal(stored.rank, 2);

  // 같은 질문을 다시 기록하면 직전 기록(2/5)을 previous 로 돌려준다
  const second = saveDraftProgress(state, {
    brandId: brand.id,
    brandSlug: brand.slug,
    brandName: brand.name,
    snapshot,
    questionSlug: sheet.questionSlug,
    matched: 5,
    total: 5,
    text: '고친 초안',
    now: new Date('2026-12-24T06:10:00Z'),
  });
  assert.ok(second.previous);
  assert.equal(second.previous?.matched, 2);
  assert.equal(second.previous?.total, 5);
  assert.equal(second.current.matched, 5);
  assert.equal(getDraftProgress(second.state, brand.id, sheet.questionSlug)?.matched, 5);

  // 다른 질문은 따로 기록된다 — previous 는 그 질문의 것만
  const other = saveDraftProgress(second.state, {
    brandId: brand.id,
    brandSlug: brand.slug,
    brandName: brand.name,
    snapshot,
    questionSlug: 'health-dental-best-wisdom-tooth',
    matched: 1,
    total: 5,
    text: '다른 초안',
    now: new Date('2026-12-24T06:20:00Z'),
  });
  assert.equal(other.previous, null);
  assert.equal(getDraftProgress(other.state, brand.id, 'health-dental-best-wisdom-tooth')?.matched, 1);
  assert.equal(getDraftProgress(other.state, brand.id, sheet.questionSlug)?.matched, 5);
  assert.equal(NOTEBOOK_KEY, 'ai-chwijae-note:notebook:v1');
});

test('교정수첩 항목 detail 에 초안 충족도가 붙는다', async () => {
  const { redpenChecklistItem } = await import('../lib/report/redpen');
  const note = await buildNote(IDS[0], { preferSeed: true });
  const brand = buildRedPenBrand(note);
  const sheet = brand.sheets.find((s) => s.questionSlug === brand.defaultQuestionSlug)!;
  const plain = redpenChecklistItem(sheet);
  const scored = redpenChecklistItem(sheet, { matched: 2, total: 5 });
  assert.ok(!plain.detail.includes('초안 충족도'));
  assert.ok(scored.detail.includes('초안 충족도 2/5'));
});
