import assert from 'node:assert/strict';
import test from 'node:test';
import { buildHeadToHead, rivalQuestionStatsFromOverview, verdictLabel, type H2HQuestionInput, type RivalQuestionStat } from '../lib/report/headToHead';
import { buildNote } from '../lib/report/buildNote';

const DEMO_UDI = '42b4fe17-bb5f-47cf-b74a-ddcb6737f80f';
const DEMO_JUNO = '61887c16-3078-4d3f-aab1-24fce6e19c63';

const SURFACES = [
  { model_id: 'openai/gpt-6-luna', name: 'GPT-6 Luna' },
  { model_id: 'anthropic/claude-haiku-5.5', name: 'Claude Haiku 5.5' },
  { model_id: 'serpapi/naver-ai-overview', name: 'Naver AI Briefing' },
];

function ourQ(slug: string, rate: number, mentions: number[], rankScore = 50): H2HQuestionInput {
  return {
    slug,
    text: `질문 ${slug}`,
    intent: 'best',
    status: 'active',
    rankScore,
    inclusionRate: rate,
    meanRank: rate > 0 ? 2 : null,
    models: SURFACES.map((s, i) => ({ model_id: s.model_id, mentions: mentions[i] ?? 0, trials: 4 })),
  };
}

function rivalQ(slug: string, rate: number, mentions: number[]): RivalQuestionStat {
  return {
    slug,
    inclusionRate: rate,
    meanRank: rate > 0 ? 1 : null,
    models: SURFACES.map((s, i) => ({ model_id: s.model_id, mentions: mentions[i] ?? 0, trials: 4 })),
  };
}

test('buildHeadToHead classifies win / tie / rival-only / rival-ahead and counts them', () => {
  const ours = [
    ourQ('win', 0.8, [4, 3, 2]),
    ourQ('tie-draw', 0.5, [2, 2, 2]),
    ourQ('tie-zero', 0, [0, 0, 0]),
    ourQ('rival-only', 0, [0, 0, 0], 90),
    ourQ('rival-ahead', 0.25, [1, 0, 0]),
  ];
  const rival = [
    rivalQ('win', 0.2, [0, 1, 1]),
    rivalQ('tie-draw', 0.5, [2, 2, 2]),
    rivalQ('rival-only', 0.75, [4, 3, 2]),
    rivalQ('rival-ahead', 0.75, [3, 4, 2]),
  ];
  const h = buildHeadToHead({ ourQuestions: ours, rivalQuestions: rival, surfaces: SURFACES, rival: { name: '1위브랜드', rank: 1 } });
  assert.equal(h.available, true);
  assert.equal(h.totalQuestions, 5);
  assert.deepEqual(h.counts, { win: 1, tie: 2, tieZero: 1, rivalOnly: 1, rivalAhead: 1 });

  const bySlug = new Map(h.questions.map((q) => [q.slug, q]));
  assert.equal(bySlug.get('win')?.verdict, 'win');
  assert.equal(bySlug.get('tie-draw')?.verdict, 'tie');
  assert.equal(bySlug.get('tie-draw')?.verdictLabel, verdictLabel('tie'));
  assert.equal(bySlug.get('tie-zero')?.isTieZero, true);
  assert.equal(bySlug.get('tie-zero')?.verdictLabel, '둘 다 언급 없음');
  assert.equal(bySlug.get('rival-only')?.verdict, 'rival-only');
  assert.deepEqual(bySlug.get('rival-only')?.rivalOnlyModels, ['ChatGPT', 'Claude', 'AI 브리핑']);
  assert.equal(bySlug.get('rival-ahead')?.verdict, 'rival-ahead');
  assert.deepEqual(bySlug.get('rival-ahead')?.ourWinModels, []);
  assert.deepEqual(bySlug.get('rival-ahead')?.rivalWinModels, ['ChatGPT', 'Claude', 'AI 브리핑']);

  // reversal candidates only include questions the rival leads; a partial-presence question
  // (rival-ahead where we are already called by one AI) outranks the zero-presence rival-only one
  assert.equal(h.reversalTop.length, 2);
  assert.equal(h.reversalTop[0].slug, 'rival-ahead');
  assert.equal(h.reversalTop[1].slug, 'rival-only');
  assert.ok(h.reversalTop[1].reversalReasons.some((r) => r.includes('1위 75% vs 우리 0%')));
  assert.ok(h.reversalTop[1].reversalReasons.some((r) => r.includes('1위만 언급')));
  assert.ok(h.reversalTop[0].reversalReasons.some((r) => r.includes('이미 있음') || r.includes('더 언급하면')));
  assert.ok(h.reversalTop[0].reversalScore > h.reversalTop[1].reversalScore);

  // per-AI tally: ChatGPT 3 questions won by us? win(4:0), tie-draw(2:2), tie-zero(0:0), rival-only(0:4), rival-ahead(1:3)
  const gpt = h.modelTally.find((t) => t.model_id === 'openai/gpt-6-luna');
  assert.deepEqual({ w: gpt?.ourWins, r: gpt?.rivalWins, t: gpt?.ties }, { w: 1, r: 2, t: 2 });
  assert.ok(h.headline.includes('우리 우세 1'));
});

test('buildHeadToHead degrades gracefully without rival question data', () => {
  const h = buildHeadToHead({ ourQuestions: [ourQ('a', 0.5, [1, 1, 1])], rivalQuestions: null, surfaces: SURFACES, rival: { name: '경쟁사', rank: 2 } });
  assert.equal(h.available, false);
  assert.equal(h.reversalTop.length, 0);
  assert.ok(h.headline.includes('불러오지 못해'));
});

test('rivalQuestionStatsFromOverview maps GenRank overview question stats', () => {
  const mapped = rivalQuestionStatsFromOverview([
    {
      slug: 'q1',
      text: '질문',
      status: 'active',
      from_week: '2026-11-29',
      to_week: '2026-12-20',
      inclusion_rate_4w: 0.75,
      mean_rank: 1.5,
      models: [{ model_id: 'openai/gpt-6-luna', trials: 4, mentions: 3, mean_rank: 1, cited: null }],
    },
  ]);
  assert.deepEqual(mapped, [
    { slug: 'q1', text: '질문', inclusionRate: 0.75, meanRank: 1.5, models: [{ model_id: 'openai/gpt-6-luna', mentions: 3, trials: 4 }] },
  ]);
  assert.deepEqual(rivalQuestionStatsFromOverview(null), []);
});

test('bundled snapshot: 1:1 comparison for 유디치과 vs 1위 서울대학교치과병원 and 준오헤어 vs 리안헤어', async () => {
  const udi = await buildNote(DEMO_UDI, { preferSeed: true });
  assert.equal(udi.entity.name, '유디치과');
  assert.equal(udi.rival?.name, '서울대학교치과병원');
  assert.ok((udi.rivalQuestions ?? []).length > 0, 'rival overview should come from the bundled seed');

  const h = buildHeadToHead({
    ourQuestions: udi.questions.map((q) => ({
      slug: q.slug,
      text: q.text,
      intent: q.intent,
      status: q.status,
      rankScore: q.rankScore,
      inclusionRate: q.inclusionRate,
      meanRank: q.meanRank,
      models: q.models,
    })),
    rivalQuestions: udi.rivalQuestions,
    surfaces: udi.surfaces,
    rival: udi.rival ? { name: udi.rival.name, rank: udi.rival.rank } : null,
  });
  assert.equal(h.available, true);
  assert.equal(h.totalQuestions, udi.questions.length);
  assert.equal(h.counts.win + h.counts.tie + h.counts.rivalOnly + h.counts.rivalAhead, h.totalQuestions);
  // 서울대학교치과병원 only is called for the dental-hospital question; 유디치과 wins the network-brand question.
  const hospital = h.questions.find((q) => q.slug === 'health-dental-best-general');
  assert.equal(hospital?.verdict, 'rival-only');
  const network = h.questions.find((q) => q.slug === 'dental-network-brands-affordable');
  assert.equal(network?.verdict, 'win');
  assert.ok(h.reversalTop.length > 0 && h.reversalTop.length <= 3);
  assert.ok(h.reversalTop.every((q) => q.verdict === 'rival-only' || q.verdict === 'rival-ahead'));
  assert.equal(udi.contenders[0]?.name, '서울대학교치과병원');
  assert.ok(!udi.contenders.some((c) => c.id === DEMO_UDI));

  const juno = await buildNote(DEMO_JUNO, { preferSeed: true });
  assert.equal(juno.entity.name, '준오헤어');
  assert.equal(juno.rival?.name, '리안헤어');
  assert.equal(juno.rivalQuestions?.length, 9);
});
