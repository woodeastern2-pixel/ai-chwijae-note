import assert from 'node:assert/strict';
import test from 'node:test';
import { buildAxContext, buildCopilotInsight, type AxContext } from '../lib/ax/context';
import { buildPrompt, generateDraft, targetLabel } from '../lib/ax/drafts';
import { buildNote } from '../lib/report/buildNote';

const DEMO_UDI = '42b4fe17-bb5f-47cf-b74a-ddcb6737f80f';

function fixtureCtx(overrides: Partial<AxContext> = {}): AxContext {
  return {
    brand: { id: 'udi', name: '유디치과', slug: '유디치과', website: 'https://www.udh.co.kr' },
    category: { key: 'services-health-dental', name: '치과' },
    weekLabel: '2026-52주',
    weekStart: '2026-12-20',
    methodologyVersion: '7.2',
    rank: 2,
    totalBrands: 216,
    score: 89.0,
    rival: { id: 'snu', name: '서울대학교치과병원', rank: 1, score: 106.6 },
    hasCategoryMentions: true,
    ourTypeTotals: { other: 9, social: 6, public: 5, directory: 4, portal: 3 },
    rivalTypeTotals: { portal: 14, directory: 10, community: 6, media: 3, public: 2, social: 4, other: 0 },
    missingTypes: ['community', 'media'],
    rivalDomainsByType: [
      { type: 'community', domains: [{ domain: '82cook.com', answers: 6 }, { domain: 'cafe.naver.com', answers: 3 }] },
      { type: 'media', domains: [{ domain: 'mdtoday.co.kr', answers: 3 }] },
    ],
    ourTopDomains: [{ domain: 'guro-ud.co.kr', type: 'other', answers: 9 }],
    categoryTopDomains: [
      {
        domain: 'blog.naver.com',
        type: 'portal',
        responses: 6,
        questions: 5,
        urls: [{ url: 'https://blog.naver.com/crown614/1', title: '임플란트 가격 칼럼', responses: 1 }],
      },
    ],
    topDomainsByType: [
      { type: 'portal', domains: [{ domain: 'blog.naver.com', responses: 6, url: 'https://blog.naver.com/crown614/1', title: '임플란트 가격 칼럼' }] },
    ],
    surfaces: [{ model_id: 'openai/gpt-6-luna', name: 'GPT-6 Luna', weight: 25 }],
    ourCells: [{ model_id: 'openai/gpt-6-luna', mentions: 4, trials: 20 }],
    rivalCells: [{ model_id: 'openai/gpt-6-luna', mentions: 4, trials: 20 }],
    missedSurfaces: [],
    questions: [
      { slug: 'dental-network-brands-affordable', text: '합리적인 가격의 네트워크 치과 브랜드는?', inclusionRate: 0.8077, missedSurfaces: [] },
      { slug: 'health-dental-best-wisdom-tooth', text: '사랑니 발치 잘하는 치과 추천해 줘', inclusionRate: 0, missedSurfaces: ['ChatGPT', 'Claude'] },
    ],
    missedQuestions: [{ slug: 'health-dental-best-wisdom-tooth', text: '사랑니 발치 잘하는 치과 추천해 줘', inclusionRate: 0 }],
    coMentions: ['오스템임플란트'],
    actions: [
      {
        id: 'source-gap',
        kind: 'source-gap',
        badge: '출처 공백',
        title: '1위에게 있고 우리에겐 없는 출처 유형: 커뮤니티 · 언론',
        observation: ['1위 서울대학교치과병원을 부른 답변은 커뮤니티 유형 출처를 6회 인용했습니다.'],
        action: '커뮤니티·언론 유형 사이트에 우리 가게 정보가 최신으로 올라가 있는지 이번 주에 확인하세요.',
        actionDetail: ['커뮤니티(카페·게시판) — 1위가 인용된 곳: 82cook.com'],
        evidence: '근거: /entities/udi/graph',
      },
    ],
    ...overrides,
  };
}

test('AX drafts are deterministic and embed the real gap data (card target)', () => {
  const ctx = fixtureCtx();
  const target = { kind: 'card' as const, id: 'source-gap' };

  const a = generateDraft(ctx, target, 'blog');
  const b = generateDraft(ctx, target, 'blog');
  assert.equal(a.text, b.text);
  assert.ok(a.text.includes('유디치과'));
  assert.ok(a.text.includes('커뮤니티'));
  assert.ok(a.text.includes('82cook.com'));
  assert.ok(a.text.includes('mdtoday.co.kr'));
  assert.ok(a.text.includes('합리적인 가격의 네트워크 치과 브랜드는?'));
  assert.ok(a.text.includes('GenRank.com 2026-52주'));
  assert.match(a.filename, /-blog\.txt$/);

  const faq = generateDraft(ctx, target, 'faq');
  assert.ok(faq.text.includes('Q1. 합리적인 가격의 네트워크 치과 브랜드는?'));
  assert.ok(faq.text.includes('Q4. 예약은 어떻게 하나요?'));

  const checklist = generateDraft(ctx, target, 'checklist');
  assert.ok(checklist.text.includes('☐'));
  assert.ok(checklist.text.includes('커뮤니티 유형 정리'));
  assert.ok(checklist.text.includes('1위 서울대학교치과병원 6회 vs 우리 0회'));
});

test('JSON-LD draft is valid JSON with LocalBusiness + FAQPage', () => {
  const ctx = fixtureCtx();
  const res = generateDraft(ctx, { kind: 'card', id: 'source-gap' }, 'jsonld');
  const jsonBody = res.text.replace(/^(?:<!--[\s\S]*?-->\s*)+/u, '').split('\n\n———')[0];
  const parsed = JSON.parse(jsonBody) as { '@context': string; '@graph': { '@type': string; name?: string; mainEntity?: unknown[] }[] };
  assert.equal(parsed['@context'], 'https://schema.org');
  const types = parsed['@graph'].map((g) => g['@type']);
  assert.deepEqual(types, ['LocalBusiness', 'FAQPage']);
  assert.equal(parsed['@graph'][0].name, '유디치과');
  assert.ok((parsed['@graph'][1].mainEntity ?? []).length >= 2);
  assert.match(res.filename, /-jsonld\.jsonld$/);
});

test('question target builds a question-focused draft and prompt', () => {
  const ctx = fixtureCtx();
  const target = { kind: 'question' as const, slug: 'health-dental-best-wisdom-tooth' };
  assert.equal(targetLabel(ctx, target), '질문 "사랑니 발치 잘하는 치과 추천해 줘"');
  const blog = generateDraft(ctx, target, 'blog');
  assert.ok(blog.text.includes('사랑니 발치 잘하는 치과 추천해 줘'));
  assert.ok(blog.text.includes('ChatGPT'));

  const prompt = buildPrompt(ctx, target);
  assert.ok(prompt.includes('유디치과'));
  assert.ok(prompt.includes('치과'));
  assert.ok(prompt.includes('사랑니 발치 잘하는 치과 추천해 줘'));
  assert.ok(prompt.includes('커뮤니티'));
  assert.ok(prompt.includes('JSON-LD'));
});

test('copilot insight summarises rank 1 chase and zero-mention states', () => {
  const ctx = fixtureCtx();
  const insight = buildCopilotInsight(ctx);
  assert.equal(insight.zeroState, false);
  assert.ok(insight.headline.includes('2위'));
  assert.ok(insight.headline.includes('서울대학교치과병원'));
  assert.ok(insight.chips.some((c) => c.label === '1위에게만 있는 출처' && c.value.includes('커뮤니티')));
  assert.equal(insight.primaryActionId, 'source-gap');

  const zero = buildCopilotInsight(fixtureCtx({ hasCategoryMentions: false, ourCells: [{ model_id: 'openai/gpt-6-luna', mentions: 0, trials: 20 }] }));
  assert.equal(zero.zeroState, true);
  assert.ok(zero.headline.includes('아직'));
});

test('buildAxContext derives gaps from the bundled GenRank snapshot (유디치과)', async () => {
  const note = await buildNote(DEMO_UDI, { preferSeed: true });
  const ctx = buildAxContext(note);
  assert.equal(ctx.brand.name, '유디치과');
  assert.ok(ctx.missingTypes.includes('community'));
  assert.ok(ctx.missingTypes.includes('media'));
  assert.ok(ctx.questions.length >= 1);
  assert.ok(ctx.actions.length >= 1);
  assert.equal(ctx.weekLabel, '2026-52주');

  const draft = generateDraft(ctx, { kind: 'card', id: ctx.actions[0].id }, 'blog');
  assert.ok(draft.text.includes('유디치과'));
  assert.ok(draft.text.length > 400);
  const insight = buildCopilotInsight(ctx);
  assert.ok(insight.headline.length > 0);
  assert.ok(insight.chips.length > 0);
});
