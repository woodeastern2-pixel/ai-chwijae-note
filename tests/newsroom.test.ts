import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildNewsroom,
  computeCoMentionBrief,
  computeExclusiveMentions,
  computeSourceConcentration,
} from '../lib/report/newsroom';
import { categoryUrl, entityUrl, entityUrlFor, questionUrl, GENRANK_LINK_LABEL } from '../lib/genrank/links';
import {
  NOTEBOOK_KEY,
  buildChecklist,
  daysToNextEdition,
  diffSnapshots,
  emptyNotebook,
  issueLabel,
  mergeChecklist,
  nextEditionDate,
  parseNotebook,
  progressOf,
  recordVisit,
  serializeNotebook,
  snapshotFromReport,
  toggleCheck,
  trendDelta,
} from '../lib/report/notebook';
import { buildNote } from '../lib/report/buildNote';
import type { CoMention, SourceDomain } from '../lib/genrank/types';
import type { NoteQuestionResultView, NoteQuestionView } from '../lib/report/buildNote';

const DEMO_UDI = '42b4fe17-bb5f-47cf-b74a-ddcb6737f80f';

const GPT = 'openai/gpt-6-luna';
const CLAUDE = 'anthropic/claude-haiku-5.5';
const GEMINI = 'google/gemini-3.5-flash-lite';
const NAVER = 'serpapi/naver-ai-overview';

function qView(slug: string, text: string, models: [string, number, number][], inclusionRate = 0, rankScore = 50): NoteQuestionView {
  return {
    slug,
    text,
    intent: 'best',
    status: 'active',
    inclusionRate,
    meanRank: inclusionRate > 0 ? 2 : null,
    rankScore,
    gatePublished: true,
    signals: null,
    models: models.map(([model_id, mentions, trials]) => ({ model_id, trials, mentions, mean_rank: null })),
  };
}

function resultView(
  slug: string,
  text: string,
  surfaces: { model_id: string; name: string; top?: string | null; mentionsUs?: boolean }[],
): NoteQuestionResultView {
  return {
    slug,
    text,
    weekStart: '2026-12-20',
    methodologyVersion: '7.2',
    surfaces: surfaces.map((s) => ({
      model_id: s.model_id,
      name: s.name,
      weight: 0.2,
      status: 'ok',
      mentionsUs: Boolean(s.mentionsUs),
      usRank: s.mentionsUs ? 1 : null,
      responseText: '',
      entities: s.top ? [{ id: `e-${s.top}`, name: s.top, rank: 1 }] : [],
      citations: [],
    })),
  };
}

function src(domain: string, answers: number, type = 'other'): SourceDomain {
  return { domain, answers, type: type as SourceDomain['type'], questions: 1, surfaces: 2 };
}

function co(id: string, name: string, answers: number, surfaces = 2): CoMention {
  return { id, slug: name, name, answers, questions: 1, surfaces };
}

test('GenRank deep links follow the verified /ko-kr/e, /c, /q patterns with encoded segments', () => {
  assert.equal(entityUrl('유디치과'), `https://www.genrank.com/ko-kr/e/${encodeURIComponent('유디치과')}`);
  assert.equal(categoryUrl('services-health-dental'), 'https://www.genrank.com/ko-kr/c/services-health-dental');
  assert.equal(questionUrl('dental-network-brands-affordable'), 'https://www.genrank.com/ko-kr/q/dental-network-brands-affordable');
  assert.equal(entityUrlFor({ slug: '오스템임플란트', name: '오스템' }), `https://www.genrank.com/ko-kr/e/${encodeURIComponent('오스템임플란트')}`);
  assert.equal(entityUrlFor({ slug: null, name: '서울대학교치과병원' }), `https://www.genrank.com/ko-kr/e/${encodeURIComponent('서울대학교치과병원')}`);
  assert.equal(entityUrl(''), 'https://www.genrank.com/ko-kr');
  assert.equal(questionUrl('a b/c'), 'https://www.genrank.com/ko-kr/q/a%20b%2Fc');
  assert.equal(GENRANK_LINK_LABEL, 'GenRank 원문 ↗');
});

test('computeExclusiveMentions finds solo briefs (1–2 AIs) and split top-1 verdicts', () => {
  const questions = [
    qView('all-ai', '모두 부름', [[GPT, 4, 4], [CLAUDE, 4, 4], [GEMINI, 3, 4], [NAVER, 2, 4]], 0.8, 90),
    qView('solo-gpt', 'ChatGPT만 부름', [[GPT, 3, 4], [CLAUDE, 0, 4], [GEMINI, 0, 4], [NAVER, 0, 4]], 0.19, 60),
    qView('duo', '두 곳만 부름', [[GPT, 2, 4], [CLAUDE, 1, 4], [GEMINI, 0, 4], [NAVER, 0, 4]], 0.13, 40),
    qView('too-few-surfaces', '응답 2곳뿐', [[GPT, 1, 4], [CLAUDE, 0, 4]], 0.2, 10),
  ];
  const results = [
    resultView('split-q', '엇갈린 질문', [
      { model_id: GPT, name: 'GPT-6 Luna', top: '브랜드A' },
      { model_id: CLAUDE, name: 'Claude Haiku 5.5', top: '브랜드B' },
      { model_id: GEMINI, name: 'Gemini 3.5 Flash-Lite', top: '브랜드A' },
    ]),
    resultView('agree-q', '만장일치 질문', [
      { model_id: GPT, name: 'GPT-6 Luna', top: '유디치과', mentionsUs: true },
      { model_id: CLAUDE, name: 'Claude Haiku 5.5', top: '유디치과', mentionsUs: true },
    ]),
  ];

  const ex = computeExclusiveMentions(questions, results, [{ model_id: GPT }, { model_id: CLAUDE }, { model_id: GEMINI }, { model_id: NAVER }]);
  assert.equal(ex.solo.length, 2);
  assert.equal(ex.solo[0].questionSlug, 'solo-gpt');
  assert.equal(ex.solo[0].label, 'ChatGPT 단독 보도');
  assert.deepEqual(ex.solo[0].aiNames, ['ChatGPT']);
  assert.equal(ex.solo[0].mentions, 3);
  assert.equal(ex.solo[0].trials, 4);
  assert.equal(ex.solo[0].url, 'https://www.genrank.com/ko-kr/q/solo-gpt');
  assert.equal(ex.solo[1].label, 'ChatGPT·Claude만 불렀다');

  assert.equal(ex.splits.length, 1);
  assert.equal(ex.splits[0].questionSlug, 'split-q');
  assert.equal(ex.splits[0].weMentioned, false);
  assert.deepEqual(ex.splits[0].distinctTops, ['브랜드A', '브랜드B']);
  assert.ok(ex.splits[0].headline.includes('브랜드A'));
  assert.ok(ex.splits[0].headline.includes('브랜드B'));
  assert.ok(ex.summary.includes('단독 보도'));
});

test('computeExclusiveMentions puts questions where we are not mentioned first', () => {
  const results = [
    resultView('we-mentioned', '우리가 일부 불린 질문', [
      { model_id: GPT, name: 'GPT-6 Luna', top: '유디치과', mentionsUs: true },
      { model_id: CLAUDE, name: 'Claude Haiku 5.5', top: '다른브랜드' },
    ]),
    resultView('we-absent', '우리 미언급 질문', [
      { model_id: GPT, name: 'GPT-6 Luna', top: '브랜드X' },
      { model_id: CLAUDE, name: 'Claude Haiku 5.5', top: '브랜드Y' },
    ]),
  ];
  const ex = computeExclusiveMentions([], results);
  assert.equal(ex.splits.length, 2);
  assert.equal(ex.splits[0].questionSlug, 'we-absent');
  assert.equal(ex.splits[0].weMentioned, false);
  assert.equal(ex.splits[1].weMentioned, true);
});

test('computeSourceConcentration computes top share, HHI, verdicts and blind spots', () => {
  const concentrated = computeSourceConcentration(
    [src('own-a.co.kr', 60), src('own-b.co.kr', 20), src('own-c.co.kr', 10), src('own-d.co.kr', 10)],
    [src('rival-only.com', 7, 'community'), src('own-a.co.kr', 30), src('second-rival.com', 3, 'media')],
  );
  assert.equal(concentrated.totalAnswers, 100);
  assert.equal(concentrated.domainCount, 4);
  assert.equal(concentrated.topDomain, 'own-a.co.kr');
  assert.equal(concentrated.topShare, 0.6);
  assert.equal(concentrated.hhi, 4200);
  assert.equal(concentrated.verdict, 'alert');
  assert.equal(concentrated.verdictLabel, '취재원 1곳 집중 경보');
  assert.deepEqual(
    concentrated.blindSpots.map((b) => b.domain),
    ['rival-only.com', 'second-rival.com'],
  );
  assert.ok(concentrated.summary.includes('own-a.co.kr'));

  const balanced = computeSourceConcentration([src('a', 20), src('b', 20), src('c', 20), src('d', 20), src('e', 20)]);
  assert.equal(balanced.verdict, 'good');
  assert.equal(balanced.verdictLabel, '취재원 분산 양호');
  assert.equal(balanced.hhi, 2000);

  const watch = computeSourceConcentration([src('a', 35), src('b', 25), src('c', 20), src('d', 20)]);
  assert.equal(watch.verdict, 'watch');
  assert.equal(watch.verdictLabel, '취재원 편중 주의');

  const none = computeSourceConcentration([], []);
  assert.equal(none.verdict, 'unknown');
  assert.equal(none.totalAnswers, 0);
  assert.equal(none.topDomain, null);
});

test('computeCoMentionBrief names the top partner and explains together vs apart from rank #1', () => {
  const mentions = [co('a', '오스템임플란트', 13, 4), co('b', '브랜드B', 6, 2), co('c', '서울대학교치과병원', 4, 3)];
  const apart = computeCoMentionBrief([mentions[0], mentions[1]], { id: 'rival', name: '서울대학교치과병원', rank: 1 }, '유디치과');
  assert.equal(apart.topPartner?.name, '오스템임플란트');
  assert.equal(apart.topPartner?.answers, 13);
  assert.equal(apart.relationLabel, '분리 노출');
  assert.ok(apart.sentence.includes('오스템임플란트'));
  assert.ok(apart.sentence.includes('서울대학교치과병원'));

  const together = computeCoMentionBrief(mentions, { id: 'c', name: '서울대학교치과병원', rank: 1 }, '유디치과');
  assert.equal(together.rivalRelation, 'together');
  assert.equal(together.rivalAnswers, 4);
  assert.equal(together.relationLabel, '동반 노출');

  const none = computeCoMentionBrief([], null, '유디치과');
  assert.equal(none.topPartner, null);
  assert.equal(none.relationLabel, '비교 대상 없음');
});

test('buildNewsroom derives the lead story and findings from the bundled GenRank snapshot (유디치과)', async () => {
  const note = await buildNote(DEMO_UDI, { preferSeed: true });
  const newsroom = buildNewsroom(note);

  assert.ok(newsroom.lead.headline.length > 0);
  assert.ok(newsroom.lead.body.length >= 2);
  assert.ok(newsroom.lead.facts.length >= 3);
  assert.equal(newsroom.lead.kind, 'exclusive');
  assert.ok(newsroom.lead.headline.includes('단독') || newsroom.lead.headline.includes('만'));

  assert.ok(newsroom.exclusive.solo.length >= 1);
  assert.ok(newsroom.exclusive.solo.some((s) => /단독 보도|만 불렀다/.test(s.label)));
  // Benchmark question (사랑니 발치… — we are not mentioned) is fetched and AI 6인의 1위 is split.
  assert.ok(newsroom.exclusive.splits.length >= 1);
  assert.equal(newsroom.exclusive.splits[0].weMentioned, false);
  assert.ok(newsroom.exclusive.splits[0].distinctTops.length >= 2);

  assert.equal(newsroom.concentration.topDomain, 'guro-ud.co.kr');
  assert.equal(newsroom.concentration.topDomainAnswers, 9);
  assert.ok(newsroom.concentration.totalAnswers > 0);
  assert.ok(newsroom.concentration.blindSpots.length >= 1);

  assert.equal(newsroom.coMention.topPartner?.name, '오스템임플란트');
  assert.equal(newsroom.coMention.topPartner?.answers, 13);
  assert.equal(newsroom.coMention.relationLabel, '분리 노출');
  assert.ok(newsroom.deskLine.length > 0);
});

test('notebook state survives serialization and invalid storage falls back to empty', () => {
  assert.deepEqual(parseNotebook(null), emptyNotebook());
  assert.deepEqual(parseNotebook('not json'), emptyNotebook());
  assert.deepEqual(parseNotebook('{"version":99,"brands":{}}'), emptyNotebook());
  assert.equal(NOTEBOOK_KEY, 'ai-chwijae-note:notebook:v1');

  const state = { version: 1 as const, brands: {} };
  assert.equal(serializeNotebook(parseNotebook(serializeNotebook(state))), serializeNotebook(state));
});

test('snapshot diff, trend delta, next edition D-N and issue label', () => {
  const prev = { weekStart: '2026-12-13', categoryKey: 'c', categoryName: '치과', rank: 3, totalBrands: 216, score: 85.2, mentions4w: 28, trials4w: 104, inclusionRate: 28 / 104, savedAt: '2026-12-13T00:00:00.000Z' };
  const cur = { ...prev, weekStart: '2026-12-20', rank: 2, score: 89.0, mentions4w: 32, trials4w: 104, inclusionRate: 32 / 104 };
  const diff = diffSnapshots(prev, cur);
  assert.equal(diff.hasPrevious, true);
  assert.equal(diff.weekChanged, true);
  assert.equal(diff.rankDelta, 1);
  assert.equal(diff.scoreDelta, 3.8);
  assert.equal(diff.rateDeltaPp, 3.8);

  const sameWeek = diffSnapshots(cur, cur);
  assert.equal(sameWeek.weekChanged, false);
  assert.equal(sameWeek.rankDelta, 0);
  assert.equal(diffSnapshots(null, cur).hasPrevious, false);

  const td = trendDelta([
    { week_start: '2026-12-13', rank: 3, total: 216 },
    { week_start: '2026-12-20', rank: 2, total: 216 },
  ]);
  assert.deepEqual(td, { previousWeekStart: '2026-12-13', rankDelta: 1 });
  assert.equal(trendDelta([{ week_start: '2026-12-20', rank: 2, total: 216 }]), null);

  assert.equal(nextEditionDate('2026-12-20'), '2026-12-27');
  assert.equal(daysToNextEdition('2026-12-20', Date.parse('2026-12-24T07:57:00+09:00')), 3);
  assert.equal(daysToNextEdition('2026-12-20', Date.parse('2026-12-28T00:00:00+09:00')), 0);
  assert.equal(issueLabel('2026-12-20'), '2026-52호');
});

test('weekly checklist: build → merge → toggle → progress → recordVisit diff', async () => {
  const note = await buildNote(DEMO_UDI, { preferSeed: true });
  const checklist = buildChecklist(note);
  const kinds = new Set(checklist.map((i) => i.kind));
  assert.ok(kinds.has('source'));
  assert.ok(kinds.has('draft'));
  assert.ok(kinds.has('page'));
  assert.ok(checklist.some((i) => i.id.startsWith('source:')));
  assert.ok(checklist.some((i) => i.id === 'page:audit'));
  assert.equal(new Set(checklist.map((i) => i.id)).size, checklist.length);

  const snapshot = snapshotFromReport(note, new Date('2026-12-24T00:00:00.000Z'));
  assert.equal(snapshot.weekStart, '2026-12-20');
  assert.equal(snapshot.rank, 2);

  // first visit
  const first = recordVisit(emptyNotebook(), { id: note.entity.id, slug: note.entity.slug, name: note.entity.name, snapshot, checklist, now: new Date('2026-12-24T00:00:00.000Z') });
  assert.equal(first.diff.hasPrevious, false);
  assert.equal(first.notebook.visits, 1);
  assert.equal(first.notebook.checklist.length, checklist.length);
  assert.deepEqual(progressOf(first.notebook.checklist), {
    done: 0,
    total: checklist.length,
    percent: 0,
    byKind: progressOf(first.notebook.checklist).byKind,
  });

  // toggle one item
  const itemId = checklist[0].id;
  const toggled = toggleCheck(first.state, note.entity.id, itemId, new Date('2026-12-24T01:00:00.000Z'));
  const p1 = progressOf(toggled.brands[note.entity.id].checklist);
  assert.equal(p1.done, 1);
  assert.ok(p1.percent > 0);

  // revisit same week keeps done state and snapshot, increments visits
  const revisit = recordVisit(toggled, { id: note.entity.id, slug: note.entity.slug, name: note.entity.name, snapshot, checklist, now: new Date('2026-12-24T02:00:00.000Z') });
  assert.equal(revisit.notebook.visits, 2);
  assert.equal(revisit.diff.weekChanged, false);
  assert.equal(revisit.notebook.previousSnapshot, null);
  assert.equal(revisit.notebook.checklist.find((i) => i.id === itemId)?.done, true);
  assert.equal(revisit.notebook.openedWeeks.length, 1);

  // next edition snapshot produces a real diff
  const nextSnapshot = { ...snapshot, weekStart: '2026-12-27', rank: 1, score: 92.0, mentions4w: 40, inclusionRate: 40 / 104 };
  const next = recordVisit(revisit.state, { id: note.entity.id, slug: note.entity.slug, name: note.entity.name, snapshot: nextSnapshot, checklist, now: new Date('2026-12-31T00:00:00.000Z') });
  assert.equal(next.diff.hasPrevious, true);
  assert.equal(next.diff.weekChanged, true);
  assert.equal(next.diff.rankDelta, 1);
  assert.equal(next.diff.scoreDelta, 3);
  assert.equal(next.notebook.previousSnapshot?.weekStart, '2026-12-20');
  assert.equal(next.notebook.openedWeeks.length, 2);
  // done state survives into the new week
  assert.equal(next.notebook.checklist.find((i) => i.id === itemId)?.done, true);

  // merge drops stale items and keeps done flags for matching ids
  const merged = mergeChecklist(next.notebook.checklist, [{ id: itemId, kind: 'source', title: '새 제목', detail: '새 상세' }, { id: 'new:item', kind: 'page', title: '새 항목', detail: '' }]);
  assert.equal(merged.length, 2);
  assert.equal(merged[0].done, true);
  assert.equal(merged[0].title, '새 제목');
  assert.equal(merged[1].done, false);
});
