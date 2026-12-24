import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildActionCards,
  citationTypeResponses,
  sumBy,
  typeTotals,
  type RuleInput,
} from '../lib/report/rules';

const SURFACES = [
  { model_id: 'openai/gpt-6-luna', name: 'GPT-6 Luna', weight: 25 },
  { model_id: 'serpapi/naver-ai-overview', name: 'Naver AI Briefing', weight: 23 },
  { model_id: 'anthropic/claude-haiku-5.5', name: 'Claude Haiku 5.5', weight: 19 },
  { model_id: 'google/gemini-3.5-flash-lite', name: 'Gemini 3.5 Flash-Lite', weight: 16 },
  { model_id: 'serpapi/google-ai-overview', name: 'Google AI Overviews', weight: 9 },
  { model_id: 'serpapi/naver-ai-mode', name: 'Naver AI Tab', weight: 8 },
];

function makeInput(overrides: Partial<RuleInput> = {}): RuleInput {
  const base: RuleInput = {
    entity: { id: 'udi', name: '유디치과', slug: '유디치과', website: null },
    category: { key: 'services-health-dental', name: '치과' },
    weekStart: '2026-12-20',
    windowFrom: '2026-11-29',
    windowTo: '2026-12-20',
    ourRank: 2,
    ourScore: 89.0,
    totalBrands: 216,
    rival: { id: 'snu', name: '서울대학교치과병원', rank: 1, score: 106.6 },
    ourSources: [
      { domain: 'guro-ud.co.kr', type: 'other', answers: 9, questions: 1, surfaces: 6 },
      { domain: 'youtube.com', type: 'social', answers: 6, questions: 3, surfaces: 2 },
      { domain: 'hira.or.kr', type: 'public', answers: 5, questions: 2, surfaces: 1 },
      { domain: 'blog.naver.com', type: 'portal', answers: 3, questions: 1, surfaces: 1 },
      { domain: 'modoodoc.com', type: 'directory', answers: 4, questions: 2, surfaces: 2 },
    ],
    rivalSources: [
      { domain: 'blog.naver.com', type: 'portal', answers: 14, questions: 2, surfaces: 2 },
      { domain: 'goodhosrank.com', type: 'directory', answers: 10, questions: 1, surfaces: 2 },
      { domain: '82cook.com', type: 'community', answers: 6, questions: 1, surfaces: 1 },
      { domain: 'mdtoday.co.kr', type: 'media', answers: 3, questions: 1, surfaces: 1 },
      { domain: 'hira.or.kr', type: 'public', answers: 2, questions: 1, surfaces: 1 },
      { domain: 'youtube.com', type: 'social', answers: 4, questions: 1, surfaces: 1 },
    ],
    citations: {
      weekStart: '2026-12-20',
      answers: SURFACES.map((s) => ({ model_id: s.model_id, asked: 5, answers: 5, cited_answers: 5 })),
      types: [
        { type: 'portal', by_model: SURFACES.map((s, i) => ({ model_id: s.model_id, responses: i === 0 ? 0 : 3, questions: 2, answers: 5 })) },
        { type: 'directory', by_model: SURFACES.map((s) => ({ model_id: s.model_id, responses: 1, questions: 1, answers: 5 })) },
      ],
      domains: [
        {
          domain: 'blog.naver.com',
          type: 'portal',
          responses: 6,
          questions: 5,
          models: 3,
          urls: [{ url: 'https://blog.naver.com/crown614/1', title: '임플란트 가격 칼럼', responses: 1 }],
          by_model: SURFACES.map((s, i) => ({ model_id: s.model_id, responses: i === 0 ? 0 : 1, questions: 1, answers: 5 })),
        },
        {
          domain: 'map.naver.com',
          type: 'directory',
          responses: 3,
          questions: 3,
          models: 1,
          urls: [{ url: 'https://map.naver.com/p/entry/place/1', title: '더스퀘어치과의원', responses: 2 }],
          by_model: SURFACES.map((s) => ({ model_id: s.model_id, responses: 0, questions: 0, answers: 5 })),
        },
      ],
    },
    surfaces: SURFACES,
    ourCells: SURFACES.map((s, i) => ({ model_id: s.model_id, trials: 20, mentions: [4, 4, 4, 3, 2, 3][i] })),
    rivalCells: SURFACES.map((s, i) => ({ model_id: s.model_id, trials: 20, mentions: [4, 7, 3, 5, 4, 4][i] })),
    questions: [
      {
        slug: 'dental-network-brands-affordable',
        text: '합리적인 가격의 네트워크 치과 브랜드는?',
        inclusionRate: 0.8077,
        meanRank: 1.05,
        rankScore: 10,
        models: SURFACES.map((s) => ({ model_id: s.model_id, trials: 4, mentions: 4, mean_rank: 1 })),
      },
      {
        slug: 'health-dental-best-implant-3',
        text: '임플란트로 유명한 치과 브랜드 어디야?',
        inclusionRate: 0.1538,
        meanRank: 4.5,
        rankScore: 40,
        models: [
          { model_id: 'openai/gpt-6-luna', trials: 4, mentions: 3, mean_rank: 3 },
          { model_id: 'google/gemini-3.5-flash-lite', trials: 4, mentions: 0, mean_rank: null },
        ],
      },
    ],
    questionResults: [
      {
        slug: 'dental-network-brands-affordable',
        text: '합리적인 가격의 네트워크 치과 브랜드는?',
        surfaces: [
          { model_id: 'openai/gpt-6-luna', name: 'GPT-6 Luna', weight: 25, mentionsUs: true, usRank: 1, citations: [{ domain: 'udc-bg.kr', type: 'other', title: null, url: 'https://udc-bg.kr' }] },
          { model_id: 'anthropic/claude-haiku-5.5', name: 'Claude Haiku 5.5', weight: 19, mentionsUs: true, usRank: 1, citations: [{ domain: 'dasaja.co.kr', type: 'other', title: null, url: 'https://dasaja.co.kr' }] },
          { model_id: 'serpapi/naver-ai-overview', name: 'Naver AI Briefing', weight: 23, mentionsUs: true, usRank: 1, citations: [{ domain: 'genrank.com', type: 'other', title: null, url: 'https://genrank.com' }] },
          { model_id: 'google/gemini-3.5-flash-lite', name: 'Gemini 3.5 Flash-Lite', weight: 16, mentionsUs: true, usRank: 1, citations: [{ domain: 'youtube.com', type: 'social', title: null, url: 'https://youtube.com' }] },
          { model_id: 'serpapi/google-ai-overview', name: 'Google AI Overviews', weight: 9, mentionsUs: true, usRank: 1, citations: [{ domain: 'guro-ud.co.kr', type: 'other', title: null, url: 'https://guro-ud.co.kr' }] },
          { model_id: 'serpapi/naver-ai-mode', name: 'Naver AI Tab', weight: 8, mentionsUs: true, usRank: 1, citations: [{ domain: 'blog.naver.com', type: 'portal', title: null, url: 'https://blog.naver.com' }] },
        ],
      },
    ],
    trend: [
      { week_start: '2026-12-13', rank: 2, total: 216 },
      { week_start: '2026-12-20', rank: 2, total: 216 },
    ],
    hasCategoryMentions: true,
  };
  return { ...base, ...overrides };
}

test('mention state returns three cards: source gap, channel, question defence', () => {
  const cards = buildActionCards(makeInput());
  assert.deepEqual(
    cards.map((c) => c.id),
    ['source-gap', 'channel', 'question-witness'],
  );
  assert.match(cards[0].title, /커뮤니티 · 언론/);
  assert.ok(cards[0].observation.some((line) => line.includes('서울대학교치과병원을 언급한 답변')));
  assert.ok(cards[0].observation.some((line) => line.includes('유디치과를 언급한 답변')));
  assert.match(cards[1].title, /blog\.naver\.com — 우리 3회 vs 1위 14회/);
  assert.ok(cards[1].observation.some((line) => line.includes('1위 서울대학교치과병원을 언급한 답변에서는 14회')));
  assert.ok(cards[1].action.includes('blog.naver.com(포털·블로그)'));
  assert.match(cards[2].title, /6곳 모두 우리를 언급했습니다/);
  assert.ok(cards[2].observation[0].includes('유디치과를 언급했습니다'));
});

test('surface gap card appears when a surface never names us', () => {
  const ourCells = SURFACES.map((s) => ({ model_id: s.model_id, trials: 20, mentions: s.model_id === 'serpapi/naver-ai-mode' ? 0 : 3 }));
  const input = makeInput({
    ourCells,
    citations: {
      weekStart: '2026-12-20',
      answers: SURFACES.map((s) => ({ model_id: s.model_id, asked: 5, answers: 5, cited_answers: 5 })),
      types: [],
      domains: [
        {
          domain: 'map.naver.com',
          type: 'directory',
          responses: 3,
          questions: 3,
          models: 1,
          urls: [],
          by_model: SURFACES.map((s) => ({ model_id: s.model_id, responses: s.model_id === 'serpapi/naver-ai-mode' ? 3 : 0, questions: 1, answers: 5 })),
        },
      ],
    },
    rival: null,
    rivalSources: [],
    ourSources: [{ domain: 'guro-ud.co.kr', type: 'other', answers: 9, questions: 1, surfaces: 6 }],
  });
  const cards = buildActionCards(input);
  const gap = cards.find((c) => c.id === 'surface-gap');
  assert.ok(gap, 'surface-gap card expected');
  assert.match(gap!.title, /네이버 AI탭/);
  assert.ok(gap!.observation[0].includes('0/20'));
  assert.ok(gap!.action.includes('map.naver.com'));
});

test('question witness distinguishes AIs that called us from AIs that did not', () => {
  const input = makeInput();
  input.questionResults[0].surfaces = input.questionResults[0].surfaces.map((s) =>
    s.model_id === 'anthropic/claude-haiku-5.5'
      ? { ...s, mentionsUs: false, usRank: null, citations: [{ domain: 'goodhosrank.com', type: 'directory', title: null, url: 'https://goodhosrank.com' }] }
      : s,
  );
  const cards = buildActionCards(input);
  const witness = cards.find((c) => c.id === 'question-witness');
  assert.ok(witness);
  assert.match(witness!.title, /언급한 AI와 언급하지 않은 AI/);
  assert.ok(witness!.observation[0].includes('언급하지 않은 AI 1곳(Claude)'));
  assert.ok(witness!.action.includes('goodhosrank.com'));
});

test('zero-mention state returns start cards built from category citations and questions', () => {
  const input = makeInput({
    hasCategoryMentions: false,
    ourRank: null,
    ourScore: null,
    ourSources: [],
    rivalSources: [],
    surfaces: [],
    ourCells: [],
    rivalCells: null,
    questions: [
      {
        slug: 'dental-network-brands-affordable',
        text: '합리적인 가격의 네트워크 치과 브랜드는?',
        rankScore: 88,
        signals: { naver_pc: 100, naver_mobile: 200, google: 30 },
      },
      { slug: 'health-dental-best-general', text: '치과대학병원 중에 진료 잘하는 곳 어디야?', rankScore: 50, signals: null },
    ],
    questionResults: [],
  });
  const cards = buildActionCards(input);
  assert.deepEqual(
    cards.map((c) => c.id),
    ['start-register', 'start-page', 'start-question'],
  );
  assert.match(cards[0].title, /포털·블로그/);
  assert.match(cards[1].title, /blog\.naver\.com/);
  assert.ok(cards[2].title.includes('합리적인 가격의 네트워크 치과 브랜드는?'));
  assert.ok(cards[2].observation[0].includes('서울대학교치과병원(106.6점)입니다'));
});

test('aggregation helpers sum source types and citation types', () => {
  assert.deepEqual(typeTotals([{ type: 'other', answers: 9 }, { type: 'portal', answers: 3 }, { type: 'other', answers: 1 }]), { other: 10, portal: 3 });
  const rows = citationTypeResponses([
    { type: 'portal', by_model: [{ model_id: 'a', responses: 3, questions: 1, answers: 5 }, { model_id: 'b', responses: 1, questions: 1, answers: 5 }] },
    { type: 'directory', by_model: [{ model_id: 'a', responses: 1, questions: 1, answers: 5 }] },
  ]);
  assert.equal(rows[0].type, 'portal');
  assert.equal(rows[0].responses, 4);
  assert.equal(rows[0].share, 80);
  assert.equal(sumBy([{ v: 1 }, { v: 2 }], (x) => x.v), 3);
});
