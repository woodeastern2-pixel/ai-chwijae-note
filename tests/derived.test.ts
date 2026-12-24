import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeConsistency,
  computeSourceBattle,
  computeWeeklyChange,
  verdictCategory,
  type ConsistencyLine,
} from '../lib/report/derived';
import { buildNote } from '../lib/report/buildNote';
import { buildRedPenBrand } from '../lib/report/redpen';
import { buildNewsroom } from '../lib/report/newsroom';

const UDI = '42b4fe17-bb5f-47cf-b74a-ddcb6737f80f';
const SNU = '985a9c57-39ac-4444-9259-99c371000639';
const JUNO = '61887c16-3078-4d3f-aab1-24fce6e19c63';

function line(status: string, mentionsUs: boolean, usRank: number | null): ConsistencyLine {
  return { aiName: 'AI', status, mentionsUs, usRank };
}

test('verdictCategory — 응답 상태와 순위를 판정 카테고리로 바꾼다', () => {
  assert.equal(verdictCategory(line('ok', true, 1)), '1위');
  assert.equal(verdictCategory(line('ok', true, 3)), '3위');
  assert.equal(verdictCategory(line('stats', true, null)), '언급');
  assert.equal(verdictCategory(line('ok', false, null)), '누락');
  assert.equal(verdictCategory(line('failed', false, null)), '응답 없음');
  assert.equal(verdictCategory(line('none', false, null)), '기록 없음');
});

test('AI 일관성 지수 — 6곳이 모두 같으면 100, 엇갈리면 엔트로피만큼 내려간다', () => {
  const allSame = computeConsistency([
    line('ok', true, 1),
    line('ok', true, 1),
    line('ok', true, 1),
    line('ok', true, 1),
    line('ok', true, 1),
    line('ok', true, 1),
  ]);
  assert.equal(allSame.score, 100);
  assert.equal(allSame.sampleSize, 6);
  assert.equal(allSame.distinct, 1);
  assert.equal(allSame.majority, "6곳 모두 '1위'");
  assert.equal(allSame.formula, '일관성 = 100 × (1 − H / ln 6) · H = −Σ p ln p');

  // 4곳 1위 · 2곳 누락 → H = 0.6365, 1 − H/ln6 = 0.6448 → 64
  const mixed = computeConsistency([
    line('ok', true, 1),
    line('ok', true, 1),
    line('ok', true, 1),
    line('ok', true, 1),
    line('ok', false, null),
    line('ok', false, null),
  ]);
  assert.equal(mixed.score, 64);
  assert.equal(mixed.distinct, 2);
  assert.equal(mixed.categories[0].label, '1위');
  assert.equal(mixed.categories[0].count, 4);
  assert.equal(mixed.categories[1].label, '누락');
  assert.equal(mixed.categories[1].count, 2);
  // 점수는 0~100 범위
  for (const c of mixed.categories) assert.ok(c.share > 0 && c.share <= 1);

  // 모두 다르면(6가지 판정) 1 − ln6/ln6 = 0
  const allDiff = computeConsistency([
    line('ok', true, 1),
    line('ok', true, 2),
    line('ok', true, 3),
    line('ok', true, 4),
    line('ok', true, 5),
    line('ok', false, null),
  ]);
  assert.equal(allDiff.score, 0);
  assert.equal(allDiff.distinct, 6);

  // 빈 입력은 판정 없음
  const empty = computeConsistency([]);
  assert.equal(empty.score, 100);
  assert.equal(empty.majority, '판정 없음');
});

test('출처 쟁탈전 — 1위만 인용받은 도메인 수와 TOP 3(인용 많은 순) · 딥링크', () => {
  const battle = computeSourceBattle(
    [
      { domain: 'b.example.com', type: 'directory', answers: 4 },
      { domain: 'a.example.com', type: 'portal', answers: 10 },
      { domain: 'c.example.com', type: 'public', answers: 7 },
      { domain: 'd.example.com', type: 'other', answers: 1 },
    ],
    { name: '서울대학교치과병원', entityUrl: 'https://www.genrank.com/ko-kr/e/seoul', tag: '1위' },
    'https://www.genrank.com/ko-kr/c/services-health-dental',
  );
  assert.equal(battle.count, 4);
  assert.equal(battle.top.length, 3);
  assert.deepEqual(
    battle.top.map((b) => b.domain),
    ['a.example.com', 'c.example.com', 'b.example.com'],
  );
  assert.equal(battle.top[0].typeLabel, '포털·블로그');
  assert.equal(battle.top[1].typeLabel, '공공기관');
  assert.equal(battle.headline, '1위 서울대학교치과병원만 인용받은 곳 4곳');
  assert.equal(battle.rivalEntityUrl, 'https://www.genrank.com/ko-kr/e/seoul');
  assert.ok(battle.categoryUrl?.includes('/ko-kr/c/'));

  const none = computeSourceBattle([], { name: null, entityUrl: null }, null);
  assert.equal(none.count, 0);
  assert.equal(none.top.length, 0);
  assert.equal(none.headline, '경쟁사만 인용받은 곳 없음');
});

test('주간 변화폭 — 4주 추이에서 직전 주 대비 순위 변화와 4주 평균 순위를 계산한다', () => {
  const trend = [
    { week_start: '2026-11-29', methodology_version: '4.3', rank: 2, total: 274 },
    { week_start: '2026-12-06', methodology_version: '7.0', rank: 3, total: 209 },
    { week_start: '2026-12-13', methodology_version: '7.1', rank: 2, total: 216 },
    { week_start: '2026-12-20', methodology_version: '7.2', rank: 2, total: 216 },
  ];
  const w = computeWeeklyChange(trend, { inclusion_rate_4w: 0.3077, trials_4w: 104, mentions_4w: 32 }, '2026-11-29', '2026-12-20');
  assert.equal(w.points.length, 4);
  assert.equal(w.latest?.rank, 2);
  assert.equal(w.previous?.rank, 2);
  assert.equal(w.rankDelta, 0);
  assert.equal(w.avgRank, 2.25);
  assert.equal(w.vsAvg, 0.25);
  assert.equal(w.bestRank, 2);
  assert.equal(w.worstRank, 3);
  assert.equal(w.spark.length, 4);
  assert.ok(w.spark.every((v) => v >= 0 && v <= 1));
  assert.equal(w.inclusionRate4w, 0.3077);
  assert.equal(w.inclusionWeeklyComparable, false);
  assert.ok(w.note.includes('4주 합산'));
  assert.ok(w.headline.includes('지난주와 같은 2위'));
  assert.ok(w.headline.includes('4주 평균 2.25위'));

  // 상승: 3위 → 2위 = +1
  const rising = computeWeeklyChange(
    [
      { week_start: '2026-12-13', methodology_version: '7.1', rank: 3, total: 200 },
      { week_start: '2026-12-20', methodology_version: '7.2', rank: 2, total: 216 },
    ],
    { inclusion_rate_4w: null, trials_4w: 10, mentions_4w: 4 },
  );
  assert.equal(rising.rankDelta, 1);
  assert.equal(rising.avgRank, 2.5);
  assert.ok(rising.headline.includes('▲1'));
  assert.equal(rising.inclusionRate4w, 0.4);

  // 추이 없음 → 거짓 숫자를 만들지 않는다
  const none = computeWeeklyChange([], { inclusion_rate_4w: null, trials_4w: 0, mentions_4w: 0 });
  assert.equal(none.latest, null);
  assert.equal(none.rankDelta, null);
  assert.equal(none.avgRank, null);
  assert.equal(none.spark.length, 0);
  assert.equal(none.headline, '4주 순위 기록 없음');
});

test('실제 스냅샷 브랜드 — 유디치과·서울대·준오헤어의 파생 지표가 응답 데이터와 맞는다', async () => {
  const udi = await buildNote(UDI, { preferSeed: true });
  const udiBrand = buildRedPenBrand(udi);
  const web = udiBrand.sheets.find((s) => s.questionSlug === udiBrand.defaultQuestionSlug)!;
  assert.equal(web.derived.consistency.score, 100);
  assert.equal(web.derived.consistency.majority, "6곳 모두 '1위'");
  assert.equal(web.derived.sourceBattle.count, 5);
  assert.equal(web.derived.sourceBattle.top[0].domain, 'goodhosrank.com');
  assert.equal(web.derived.sourceBattle.top[0].answers, 10);
  assert.ok(web.derived.sourceBattle.rivalEntityUrl?.includes('/ko-kr/e/'));
  assert.equal(web.derived.weekly.rankDelta, 0);
  assert.equal(web.derived.weekly.avgRank, 2.25);
  assert.equal(web.derived.weekly.latest?.rank, 2);
  assert.ok(web.derived.weekly.windowFrom === '2026-11-29' && web.derived.weekly.windowTo === '2026-12-20');

  // 사랑니 질문(0/6): 모두 '누락'으로 만장일치 → 일관성 100, 다만 majority 가 누락
  const wisdom = udiBrand.sheets.find((s) => s.questionSlug === 'health-dental-best-wisdom-tooth')!;
  assert.equal(wisdom.derived.consistency.score, 100);
  assert.ok(wisdom.derived.consistency.majority.includes('누락'));

  // 서울대 기본 질문: 4곳 1위 · 2곳 누락 → 64
  const snu = await buildNote(SNU, { preferSeed: true });
  const snuBrand = buildRedPenBrand(snu);
  const snuSheet = snuBrand.sheets.find((s) => s.questionSlug === snuBrand.defaultQuestionSlug)!;
  assert.equal(snuSheet.derived.consistency.score, 64);
  assert.equal(snuSheet.derived.sourceBattle.top[0].domain, 'guro-ud.co.kr');
  assert.equal(snuSheet.derived.sourceBattle.count, 5);

  // 준오헤어 기본 질문: 1위 3 · 7위 2 · 5위 1 → 3갈래, 44
  const juno = await buildNote(JUNO, { preferSeed: true });
  const junoBrand = buildRedPenBrand(juno);
  const junoSheet = junoBrand.sheets.find((s) => s.questionSlug === junoBrand.defaultQuestionSlug)!;
  assert.equal(junoSheet.derived.consistency.distinct, 3);
  assert.equal(junoSheet.derived.consistency.score, 44);
  assert.equal(junoSheet.derived.weekly.rankDelta, 0);

  // 뉴스룸 집중도와 같은 blindSpots 를 재사용한다(지어낸 도메인 없음)
  const news = buildNewsroom(udi);
  assert.equal(web.derived.sourceBattle.count, news.concentration.blindSpots.length);
  assert.deepEqual(
    web.derived.sourceBattle.top.map((b) => b.domain),
    news.concentration.blindSpots.slice(0, 3).map((b) => b.domain),
  );
});
