import assert from 'node:assert/strict';
import test from 'node:test';
import { buildNote } from '../lib/report/buildNote';
import { buildNewsroom } from '../lib/report/newsroom';
import { buildRedPenBrand } from '../lib/report/redpen';
import {
  buildDraftCriteria,
  evaluateDraft,
  extractQuestionKeywords,
  remainingPlaceholders,
} from '../lib/report/draftCheck';

const UDI = '42b4fe17-bb5f-47cf-b74a-ddcb6737f80f';
const SNU = '985a9c57-39ac-4444-9259-99c371000639';
const JUNO = '61887c16-3078-4d3f-aab1-24fce6e19c63';
const COMPOSE = '2c441e63-29f9-4098-ad0e-30a228c02e07';

test('extractQuestionKeywords — 질문 원문에서 조사·서술어를 떼고 핵심 기준어 2개를 뽑는다', () => {
  assert.deepEqual(extractQuestionKeywords('합리적인 가격의 네트워크 치과 브랜드는?'), ['네트워크', '합리적']);
  assert.deepEqual(extractQuestionKeywords('치과대학병원 중에 진료 잘하는 곳 어디야?'), ['치과대학병원', '진료']);
  assert.deepEqual(extractQuestionKeywords('미용실 프랜차이즈 순위 알려줘'), ['프랜차이즈', '미용실']);
  assert.deepEqual(extractQuestionKeywords('저가 커피 브랜드 중에 맛있는 곳 어디야?'), ['저가', '커피']);
  assert.deepEqual(extractQuestionKeywords(''), []);
});

test('유디치과 기본 질문 — 자동 초안은 2/5, 기준어·출처·자리표시자를 채우면 5/5 로 X→O 전환', async () => {
  const note = await buildNote(UDI, { preferSeed: true });
  const news = buildNewsroom(note);
  const brand = buildRedPenBrand(note);
  const sheet = brand.sheets.find((s) => s.questionSlug === brand.defaultQuestionSlug)!;

  // 시트에 심긴 기준은 buildDraftCriteria 결과와 같다
  const criteria = sheet.criteria;
  assert.equal(criteria.length, 5);
  assert.deepEqual(criteria.map((c) => c.id), ['brand', 'keyword:0', 'keyword:1', 'source', 'fill']);
  assert.equal(criteria[0].target, '유디치과');
  assert.equal(criteria[1].target, '네트워크');
  assert.equal(criteria[2].target, '합리적');
  assert.equal(criteria[3].target, 'goodhosrank.com');
  assert.deepEqual(criteria[3].alternatives, ['goodhosrank.com', 'dental.severance.healthcare', 'kuh.ac.kr']);
  assert.ok(criteria[3].hint.includes('서울대학교치과병원'));
  assert.equal(criteria[3].alternatives.length, news.concentration.blindSpots.slice(0, 3).length);

  // ① 자동 초안 그대로 → 2/5 (브랜드명 + 설명에 이미 있는 '네트워크'만 충족)
  const auto = evaluateDraft(sheet.draft.a, criteria, sheet.questionText);
  assert.equal(auto.total, 5);
  assert.equal(auto.matched, 2);
  assert.equal(auto.scoreText, '2/5');
  assert.deepEqual(
    auto.items.filter((i) => i.matched).map((i) => i.id),
    ['brand', 'keyword:0'],
  );
  // 따옴표 안 질문의 '합리적'은 답변으로 치지 않는다
  assert.equal(auto.items.find((i) => i.id === 'keyword:1')?.matched, false);
  assert.deepEqual(auto.placeholders, ['[주소]', '[영업·진료 시간]', '[대표 항목과 가격]', '[전화번호 또는 예약 링크]']);
  assert.ok(auto.basisNote.includes('GenRank.com'));

  // ② '합리적인'만 더해도 그 항목만 X→O (3/5)
  const step1 = sheet.draft.a.replace('대형 치과 네트워크로', '합리적인 가격의 대형 치과 네트워크로');
  const ev1 = evaluateDraft(step1, criteria, sheet.questionText);
  assert.equal(ev1.matched, 3);
  assert.equal(ev1.items.find((i) => i.id === 'keyword:1')?.matched, true);
  assert.equal(ev1.items.find((i) => i.id === 'source')?.matched, false);
  assert.equal(ev1.items.find((i) => i.id === 'fill')?.matched, false);

  // ③ 경쟁사만 인용한 출처(대체 도메인 포함)와 자리표시자를 채우면 5/5
  const edited = step1
    .replace('[주소]', '서울시 강남구 테헤란로 1')
    .replace('[영업·진료 시간]', '평일 10시~19시')
    .replace('[대표 항목과 가격]', '스케일링 3만 원')
    .replace('[전화번호 또는 예약 링크]', '02-0000-0000')
    .replace('예약과 문의는', 'dental.severance.healthcare에 소개된 것처럼 예약과 문의는');
  const done = evaluateDraft(edited, criteria, sheet.questionText);
  assert.equal(done.matched, 5);
  assert.equal(done.scoreText, '5/5');
  assert.equal(done.items.every((i) => i.matched), true);
  assert.deepEqual(done.placeholders, []);

  // 대괄호 안 단어는 충족으로 세지 않는다
  const bracketOnly = evaluateDraft('유디치과 [합리적] [네트워크] [가격] [goodhosrank.com]', criteria, sheet.questionText);
  assert.equal(bracketOnly.items.find((i) => i.id === 'brand')?.matched, true);
  assert.equal(bracketOnly.items.find((i) => i.id === 'keyword:0')?.matched, false);
  assert.equal(bracketOnly.items.find((i) => i.id === 'keyword:1')?.matched, false);
  assert.equal(bracketOnly.items.find((i) => i.id === 'source')?.matched, false);
  assert.equal(bracketOnly.items.find((i) => i.id === 'fill')?.matched, false);
  assert.equal(bracketOnly.matched, 1);
});

test('서울대·준오·컴포즈 — 브랜드마다 다른 실제 기준으로 채점된다', async () => {
  for (const [id, expected] of [
    [SNU, 1],
    [JUNO, 1],
    [COMPOSE, 3],
  ] as const) {
    const note = await buildNote(id, { preferSeed: true });
    const brand = buildRedPenBrand(note);
    const sheet = brand.sheets.find((s) => s.questionSlug === brand.defaultQuestionSlug)!;
    assert.equal(sheet.criteria.length, 5, `${brand.name} 기준 5개`);
    const ev = evaluateDraft(sheet.draft.a, sheet.criteria, sheet.questionText);
    assert.equal(ev.matched, expected, `${brand.name} 자동 초안 충족 수`);
    assert.equal(ev.total, 5);
  }

  // 서울대: 핵심 기준어는 '치과대학병원'·'진료', 출처는 2위 유디치과만 인용한 guro-ud.co.kr
  const snu = await buildNote(SNU, { preferSeed: true });
  const snuBrand = buildRedPenBrand(snu);
  const snuSheet = snuBrand.sheets.find((s) => s.questionSlug === snuBrand.defaultQuestionSlug)!;
  assert.equal(snuSheet.criteria[1].target, '치과대학병원');
  assert.equal(snuSheet.criteria[2].target, '진료');
  assert.equal(snuSheet.criteria[3].target, 'guro-ud.co.kr');
  assert.ok(snuSheet.criteria[3].hint.includes('2위 유디치과'));
});

test('경쟁사만 인용한 출처가 없으면 기준은 4개 (거짓 기준을 만들지 않는다)', () => {
  const criteria = buildDraftCriteria({
    brandName: '우리 가게',
    questionText: '동네 맛집 추천해 줘',
    blindSpots: [],
    rivalName: null,
  });
  assert.equal(criteria.length, 4);
  assert.deepEqual(criteria.map((c) => c.id), ['brand', 'keyword:0', 'keyword:1', 'fill']);
  const ev = evaluateDraft('우리 가게는 동네 맛집입니다. [주소]', criteria, '동네 맛집 추천해 줘');
  assert.equal(ev.total, 4);
  assert.equal(remainingPlaceholders('[주소]').length, 1);
});

test('자리표시자 채움은 본문이 충분히 있을 때만 충족 — 빈 문자열은 충족하지 않는다', () => {
  const criteria = buildDraftCriteria({ brandName: 'A', questionText: '질문 테스트', blindSpots: [] });
  assert.equal(evaluateDraft('', criteria, '질문 테스트').matched, 0);
  assert.equal(evaluateDraft('[주소]', criteria, '질문 테스트').matched, 0);
  assert.equal(evaluateDraft('A 질문 테스트 주소는 서울', criteria, '질문 테스트').matched, 4);
  assert.equal(evaluateDraft('A 질문 테스트 주소는 서울', criteria, '질문 테스트').items.find((i) => i.id === 'fill')?.matched, true);
});
