import assert from 'node:assert/strict';
import test from 'node:test';
import { buildNote } from '../lib/report/buildNote';
import {
  buildRedPenBrand,
  cleanExcerpt,
  redPenAiName,
  redpenChecklistItem,
  redpenItemId,
  splitExcerpt,
  type RedPenSheet,
} from '../lib/report/redpen';
import { entityUrlFor, questionUrl } from '../lib/genrank/links';
import {
  buildChecklist,
  emptyNotebook,
  parseNotebook,
  saveChecklistItem,
  serializeNotebook,
  toggleCheck,
} from '../lib/report/notebook';

const UDI = '42b4fe17-bb5f-47cf-b74a-ddcb6737f80f';
const SNU = '985a9c57-39ac-4444-9259-99c371000639';
const JUNO = '61887c16-3078-4d3f-aab1-24fce6e19c63';
const COMPOSE = '2c441e63-29f9-4098-ad0e-30a228c02e07';

const CLAUDE = 'anthropic/claude-haiku-5.5';
const GEMINI = 'google/gemini-3.5-flash-lite';
const GPT = 'openai/gpt-6-luna';
const NAVER_BRIEF = 'serpapi/naver-ai-overview';
const GOOGLE_OVERVIEW = 'serpapi/google-ai-overview';
const NAVER_TAB = 'serpapi/naver-ai-mode';

function sheetOf(sheets: RedPenSheet[], slug: string): RedPenSheet {
  const found = sheets.find((s) => s.questionSlug === slug);
  assert.ok(found, `sheet ${slug} exists`);
  return found;
}

test('cleanExcerpt strips markdown and highlight markers without inventing text', () => {
  const raw =
    '**[강조 표시 시작] 유디치과 [강조 표시 끝]**는 [공식 안내](https://udc-bg.kr/about)와 `가격표`를 봅니다.\n### 1. 유디치과 (UD Dental)\n- **특징:** 전국 네트워크';
  const { text, truncated } = cleanExcerpt(raw, 500);
  assert.equal(truncated, false);
  assert.ok(!text.includes('**'));
  assert.ok(!text.includes('[강조 표시 시작]'));
  assert.ok(!text.includes('https://udc-bg.kr'));
  assert.ok(!text.includes('###'));
  assert.ok(text.includes('유디치과'));
  assert.ok(text.includes('공식 안내'));
  assert.ok(!/\s{2,}/.test(text));

  // 자르기: 원문의 연속 구간만 남기고, 문장 경계에서 자른다
  const long = '첫 문장입니다. 둘째 문장은 조금 더 깁니다. 셋째 문장은 아주 길게 이어집니다. 넷째 문장입니다.';
  const cut = cleanExcerpt(long, 42);
  assert.equal(cut.truncated, true);
  assert.ok(cut.text.length <= 42);
  assert.ok(long.startsWith(cut.text.replace(/…$/, '')));
  assert.ok(cut.text.endsWith('.'));

  // 빈 입력
  assert.deepEqual(cleanExcerpt('', 100), { text: '', truncated: false });
});

test('splitExcerpt finds the first brand hit for the red-pen circle', () => {
  const hit = splitExcerpt('가격을 우선으로 본다면 유디치과부터 비교해볼 만합니다.', ['유디치과 (UD Dental)', '유디치과']);
  assert.ok(hit);
  assert.equal(hit.hit, '유디치과');
  assert.ok(hit.before.endsWith('본다면 '));
  assert.ok(hit.after.startsWith('부터'));
  assert.equal(splitExcerpt('브랜드 이름이 없는 답변', ['유디치과']), null);
  assert.equal(splitExcerpt('', ['유디치과']), null);
  // 공백 무시 2차 매칭 — 원문 "연세대학교치과대학병원" vs 엔티티 "연세대학교 치과대학병원"
  const spaced = splitExcerpt('자료에는 대형 치과대학병원 연세대학교치과대학병원(서울 신촌)이 있다.', ['연세대학교 치과대학병원']);
  assert.ok(spaced);
  assert.equal(spaced.hit, '연세대학교치과대학병원');
});

test('redPenAiName maps the six measured surfaces and known extra models', () => {
  assert.equal(redPenAiName(GPT), 'ChatGPT');
  assert.equal(redPenAiName(NAVER_BRIEF), '네이버 AI 브리핑');
  assert.equal(redPenAiName(CLAUDE), 'Claude');
  assert.equal(redPenAiName(GEMINI), 'Gemini');
  assert.equal(redPenAiName(GOOGLE_OVERVIEW), '구글 AI 개요');
  assert.equal(redPenAiName(NAVER_TAB), '네이버 AI탭');
  assert.equal(redPenAiName('serpapi/bing-copilot', 'Bing Copilot'), 'Bing Copilot');
});

test('유디치과 ② 빨간펜 — 1위로 꼽힌 질문은 6곳 모두 동그라미, 누락 질문은 0/6 첨삭', async () => {
  const note = await buildNote(UDI, { preferSeed: true });
  const brand = buildRedPenBrand(note);

  assert.equal(brand.name, '유디치과');
  assert.equal(brand.defaultQuestionSlug, 'dental-network-brands-affordable');
  assert.equal(brand.categoryName, '치과');
  assert.equal(brand.rank, 2);
  assert.equal(brand.rivalName, '서울대학교치과병원');
  assert.equal(brand.entityUrl, entityUrlFor({ slug: note.entity.slug, name: note.entity.name }));

  // ① 원본 응답 — 실제 시드 원문 6개, 모두 유디치과를 1위로 꼽았다
  const web = sheetOf(brand.sheets, 'dental-network-brands-affordable');
  assert.equal(web.source, 'result');
  assert.equal(web.resultWeekStart, '2026-12-20');
  assert.equal(web.surfaceCount, 6);
  assert.equal(web.callerCount, 6);
  assert.equal(web.missedNames.length, 0);
  assert.equal(web.inclusionRate, 0.8077);
  assert.equal(web.lines.length, 6);
  for (const line of web.lines) {
    assert.equal(line.mentionsUs, true);
    assert.equal(line.usRank, 1);
    assert.equal(line.topEntity, '유디치과');
    assert.ok(line.excerpt.length > 40 && line.excerpt.length <= 230, `${line.aiName} excerpt length`);
    assert.ok(!line.excerpt.includes('**'), 'markdown bold stripped');
    assert.ok(!line.excerpt.includes('[강조 표시 시작]'));
    assert.ok(!line.excerpt.includes(']('), 'markdown link stripped');
    assert.ok(line.mark);
    assert.equal(line.mark.kind, 'circle');
    assert.equal(line.mark.tone, 'pos');
    assert.ok(line.mark.label.includes('1위로 꼽았다 — 근거 있음'));
    assert.ok(line.citations.length >= 1);
    assert.equal(line.targetName, '유디치과');
  }
  // 실제 원문에 우리 이름이 들어 있다 (지어낸 문장 아님)
  const naverBrief = web.lines.find((l) => l.modelId === NAVER_BRIEF);
  assert.ok(naverBrief && naverBrief.excerpt.includes('유디치과'));

  // ② 종합 첨삭 — 6곳 모두 1위 / HHI 분산 / 1위만 인용받는 사각지대
  assert.ok(web.marks.some((m) => m.label === '6곳 모두 유디치과를 1위로 꼽았다 — 근거 있음'));
  assert.ok(web.marks.some((m) => m.label.includes('HHI 532') && m.tone === 'pos'));
  assert.ok(web.marks.some((m) => m.label.includes('서울대학교치과병원만 인용받은 사각지대') && m.note.includes('goodhosrank.com')));
  assert.ok(!web.marks.some((m) => m.label.includes('HHI 경보')), 'no false concentration alert');

  // 검증된 GenRank 딥링크
  assert.equal(web.links.question, questionUrl('dental-network-brands-affordable'));
  assert.equal(web.links.entity, entityUrlFor({ slug: note.entity.slug, name: note.entity.name }));
  assert.ok(web.links.category?.includes('/ko-kr/c/'));

  // ③ 고친 후 초안 — 실제 설명·질문·근거에서 조합, 수치 지어내지 않음
  assert.ok(web.draft.heading.includes('홈페이지 FAQ 문장'));
  assert.equal(web.draft.q, '합리적인 가격의 네트워크 치과 브랜드는?');
  assert.ok(web.draft.a.includes(note.entity.description ?? ''));
  assert.ok(web.draft.a.includes('합리적인 가격의 네트워크 치과 브랜드는?'));
  assert.ok(web.draft.a.includes('[주소]'));
  assert.equal(web.draft.copyText, `Q. ${web.draft.q}\nA. ${web.draft.a}`);
  assert.ok(web.draft.basis[0].includes('이번 주 응답 6곳 중 6곳'));
  assert.ok(web.draft.basis[0].includes('80.8%'));
  assert.ok(web.draft.basis.some((b) => b.includes('genrank.com(3)') || b.includes('인용한 곳')));
  assert.ok(web.draft.caution.includes('대괄호'));

  // 사랑니 발치 질문 — 6곳 모두 누락 + 진술 불일치
  const wisdom = sheetOf(brand.sheets, 'health-dental-best-wisdom-tooth');
  assert.equal(wisdom.source, 'result');
  assert.equal(wisdom.callerCount, 0);
  assert.equal(wisdom.surfaceCount, 6);
  assert.equal(wisdom.missedNames.length, 6);
  assert.ok(wisdom.marks.some((m) => m.kind === 'cross' && m.label === '6곳 모두 유디치과 누락 — 0/6'));
  const splitMark = wisdom.marks.find((m) => m.id === 'split');
  assert.ok(splitMark);
  assert.equal(splitMark.kind, 'arrow');
  assert.ok(splitMark.label.includes('진술 불일치'));
  assert.ok(splitMark.note.includes('명동콤비치과의원'));

  const navBriefLine = wisdom.lines.find((l) => l.modelId === NAVER_BRIEF);
  assert.ok(navBriefLine);
  assert.equal(navBriefLine.mentionsUs, false);
  assert.equal(navBriefLine.topEntity, '서울대학교치과병원');
  assert.equal(navBriefLine.mark?.kind, 'strike');
  assert.equal(navBriefLine.mark?.label, '유디치과 누락 — 1위 서울대학교치과병원');
  assert.ok(navBriefLine.mark?.note.includes('서울대학교치과병원을 1위로 꼽았고 유디치과는 없다'));
  assert.equal(navBriefLine.targetName, '서울대학교치과병원');

  const gptLine = wisdom.lines.find((l) => l.modelId === GPT);
  assert.ok(gptLine);
  assert.equal(gptLine.topEntity, null);
  assert.equal(gptLine.mark?.kind, 'caret');
  assert.ok(gptLine.mark?.note.includes('지역을 되묻는 답변'));

  const geminiLine = wisdom.lines.find((l) => l.modelId === GEMINI);
  assert.ok(geminiLine);
  assert.equal(geminiLine.topEntity, null);
  assert.ok(geminiLine.mark?.note.includes('브랜드명 없이 기준만 설명'));

  assert.ok(wisdom.draft.heading === '홈페이지 FAQ에 추가할 문장');
  assert.ok(wisdom.draft.basis.some((b) => b.includes('이번 주 응답 6곳 중 0곳')));
  assert.ok(wisdom.draft.basis.some((b) => b.includes('우리를 언급하지 않은 AI')));
  assert.ok(wisdom.draft.basis.some((b) => b.includes('서울대학교치과병원')));
});

test('유디치과 질문 전환 — "디지털 임플란트로 유명한 치과 어디야?"는 4주 통계 1/6 (Gemini만)', async () => {
  const note = await buildNote(UDI, { preferSeed: true });
  const brand = buildRedPenBrand(note);
  const sheet = sheetOf(brand.sheets, 'health-implant-best-general-3');

  assert.equal(sheet.questionText, '디지털 임플란트로 유명한 치과 어디야?');
  assert.equal(sheet.source, 'stats');
  assert.equal(sheet.callerCount, 1);
  assert.deepEqual(sheet.callerNames, ['Gemini']);
  assert.equal(sheet.chipLabel, '1/6');
  assert.equal(sheet.lines.length, 6);
  for (const line of sheet.lines) {
    assert.equal(line.excerpt, '', 'stats sheet has no response text — nothing fabricated');
    assert.equal(line.resultWeekStart, null);
    assert.ok(line.trials4w > 0);
    assert.ok(line.mark);
    assert.ok(line.mark.note.length > 0);
  }
  const gem = sheet.lines.find((l) => l.modelId === GEMINI);
  assert.equal(gem?.mentionsUs, true);
  assert.equal(gem?.mentions4w, 1);
  assert.equal(gem?.trials4w, 4);
  assert.equal(gem?.mark?.kind, 'check');
  assert.ok(sheet.marks.some((m) => m.label === 'Gemini만 4주 동안 언급했다'));
  assert.ok(sheet.marks.some((m) => m.label === '나머지 5곳은 4주 동안 누락'));
  assert.ok(sheet.draft.basis.some((b) => b.includes('이 질문은 이번 주 응답 원문이 노트에 실려 있지 않아')));
});

test('서울대학교치과병원 — 4곳만 언급한 질문에서 Claude는 1위 경쟁사, 네이버 AI 브리핑은 브랜드 없이 답변', async () => {
  const note = await buildNote(SNU, { preferSeed: true });
  const brand = buildRedPenBrand(note);

  assert.equal(brand.defaultQuestionSlug, 'health-dental-best-general');
  const sheet = sheetOf(brand.sheets, 'health-dental-best-general');
  assert.equal(sheet.source, 'result');
  assert.equal(sheet.callerCount, 4);
  assert.equal(sheet.surfaceCount, 6);
  assert.deepEqual([...sheet.missedNames].sort(), ['Claude', '네이버 AI 브리핑'].sort());

  const claude = sheet.lines.find((l) => l.modelId === CLAUDE);
  assert.ok(claude);
  assert.equal(claude.mentionsUs, false);
  assert.equal(claude.topEntity, '연세대학교 치과대학병원');
  assert.equal(claude.mark?.kind, 'strike');
  assert.ok(claude.mark?.label.includes('서울대학교치과병원 누락 — 1위 연세대학교 치과대학병원'));

  const navBrief = sheet.lines.find((l) => l.modelId === NAVER_BRIEF);
  assert.ok(navBrief);
  assert.equal(navBrief.topEntity, null);
  assert.equal(navBrief.mark?.kind, 'caret');
  assert.ok(navBrief.mark?.note.includes('브랜드명 없이 기준만 설명'));

  assert.ok(sheet.marks.some((m) => m.label === '6곳 중 4곳만 언급 — Claude · 네이버 AI 브리핑 누락'));
  assert.ok(sheet.marks.some((m) => m.id === 'split' && m.label === 'AI마다 1위가 2갈래 — 진술 불일치'));
  assert.ok(sheet.marks.some((m) => m.id === 'blind' && m.label.includes('2위 유디치과만 인용받은 사각지대')));

  // 이전 주차(2026-09-27 · Methodology 3.2) 응답은 이번 주 원문인 척하지 않는다
  assert.ok(brand.sheets.every((s) => s.source !== 'result' || s.resultWeekStart === '2026-12-20'));
  assert.ok(!brand.sheets.some((s) => s.questionSlug === 'dental-clinics-trusted-ko' && s.source === 'result'));
  // 은퇴한 질문은 시트에서 제외
  assert.ok(!brand.sheets.some((s) => s.questionSlug === 'dental-clinics-trusted-ko'));
});

test('준오헤어 — 6곳 모두 언급했지만 5·7위로 꼽힌 답변이 있다', async () => {
  const note = await buildNote(JUNO, { preferSeed: true });
  const brand = buildRedPenBrand(note);

  assert.equal(brand.defaultQuestionSlug, 'beauty-hair-best-general');
  const sheet = sheetOf(brand.sheets, 'beauty-hair-best-general');
  assert.equal(sheet.callerCount, 6);
  assert.ok(sheet.marks.some((m) => m.label === '6곳 모두 언급 — 3곳은 1위'));

  const gpt = sheet.lines.find((l) => l.modelId === GPT);
  assert.ok(gpt);
  assert.equal(gpt.usRank, 7);
  assert.equal(gpt.topEntity, '리안헤어');
  assert.equal(gpt.mark?.tone, 'warn');
  assert.ok(gpt.mark?.label.includes('7위로 꼽았다 — 1위 리안헤어'));

  const gemini = sheet.lines.find((l) => l.modelId === GEMINI);
  assert.equal(gemini?.usRank, 5);
  assert.ok(gemini?.mark?.label.includes('5위로 꼽았다'));

  // 손상모 펌 질문은 0/6 — 모두 누락
  const damaged = sheetOf(brand.sheets, 'beauty-hair-best-hair-clinic-2');
  assert.equal(damaged.source, 'result');
  assert.equal(damaged.callerCount, 0);
  assert.ok(damaged.marks.some((m) => m.label === '6곳 모두 준오헤어 누락 — 0/6'));
});

test('컴포즈커피 — 섞인 질문(5/6)이 기본, 1위 질문은 전부 2위로 꼽혔다', async () => {
  const note = await buildNote(COMPOSE, { preferSeed: true });
  const brand = buildRedPenBrand(note);

  // 언급하는 곳과 빼먹는 곳(네이버 AI탭)이 섞인 질문이 기본
  assert.equal(brand.defaultQuestionSlug, 'cafes-transactional-general');
  const cheap = sheetOf(brand.sheets, 'cafes-transactional-general');
  assert.equal(cheap.callerCount, 5);
  assert.deepEqual(cheap.missedNames, ['네이버 AI탭']);
  assert.ok(cheap.marks.some((m) => m.label === '6곳 중 5곳만 언급 — 네이버 AI탭 누락'));
  const navTab = cheap.lines.find((l) => l.modelId === NAVER_TAB);
  assert.equal(navTab?.mentionsUs, false);
  assert.equal(navTab?.mark?.kind, 'strike');
  assert.ok(navTab?.mark?.label.includes('컴포즈커피 누락 — 1위 메가커피'));

  // 카페 프랜차이즈 순위 질문 — 6곳 모두 2위로 꼽았다
  const best = sheetOf(brand.sheets, 'cafes-best-general');
  assert.equal(best.callerCount, 6);
  assert.ok(best.marks.some((m) => m.label === '6곳 모두 언급 — 2위로 꼽았다'));
  for (const line of best.lines) {
    assert.equal(line.usRank, 2);
    assert.ok(line.mark?.label.startsWith('2위로 꼽았다 — 1위 '));
  }
});

test('빨간펜 시트 불변 조건 — 모든 브랜드 · 모든 시트', async () => {
  for (const id of [UDI, SNU, JUNO, COMPOSE]) {
    const note = await buildNote(id, { preferSeed: true });
    const brand = buildRedPenBrand(note);
    assert.ok(brand.sheets.length > 0, `${brand.name} has sheets`);
    assert.ok(brand.sheets.some((s) => s.questionSlug === brand.defaultQuestionSlug));
    const seen = new Set<string>();
    for (const s of brand.sheets) {
      assert.ok(!seen.has(s.questionSlug), 'unique question per sheet');
      seen.add(s.questionSlug);
      assert.ok(s.marks.length >= 1, `${s.questionSlug} has at least one mark`);
      assert.equal(s.callerCount, s.lines.filter((l) => l.mentionsUs).length);
      assert.equal(s.callerCount + s.missedNames.length, s.lines.length);
      assert.equal(s.surfaceCount, s.lines.length);
      assert.equal(s.chipLabel, `${s.callerCount}/${s.lines.length}`);
      assert.ok(s.links.question.startsWith('https://www.genrank.com/ko-kr/q/'));
      assert.ok(s.draft.q.length > 0 && s.draft.a.length > 0 && s.draft.copyText.startsWith(`Q. ${s.draft.q}\nA. `));
      for (const line of s.lines) {
        assert.ok(line.mark, `${line.aiName} has a mark`);
        assert.ok(line.mark.label.length > 0 && line.mark.note.length > 0);
        if (s.source === 'result') {
          assert.ok(line.excerpt.length <= 230);
          assert.ok(!line.excerpt.includes('**'));
        } else {
          assert.equal(line.excerpt, '');
        }
      }
    }
  }
});

test('redpenChecklistItem — 교정수첩 저장 항목 id 는 buildChecklist 와 같은 규칙', async () => {
  const note = await buildNote(UDI, { preferSeed: true });
  const brand = buildRedPenBrand(note);
  const sheet = sheetOf(brand.sheets, 'health-dental-best-wisdom-tooth');
  const item = redpenChecklistItem(sheet);
  assert.equal(item.id, redpenItemId('health-dental-best-wisdom-tooth'));
  assert.equal(item.id, 'redpen:health-dental-best-wisdom-tooth');
  assert.equal(item.kind, 'draft');
  assert.ok(item.title.startsWith('빨간펜 초안 — '));
  assert.ok(item.title.includes('사랑니 발치'));
});

test('buildChecklist 에 빨간펜 초안 항목이 포함된다 (교정지 탭 마감표)', async () => {
  const note = await buildNote(UDI, { preferSeed: true });
  const checklist = buildChecklist(note);
  const redpenIds = checklist.filter((i) => i.id.startsWith('redpen:')).map((i) => i.id);
  assert.ok(redpenIds.includes('redpen:health-dental-best-wisdom-tooth'));
  assert.ok(redpenIds.includes('redpen:dental-network-brands-affordable'));
  assert.equal(new Set(checklist.map((i) => i.id)).size, checklist.length);
});

test('교정수첩 저장 — 빨간펜 초안이 localStorage 수첩 상태에 남는다', async () => {
  const note = await buildNote(UDI, { preferSeed: true });
  const brand = buildRedPenBrand(note);
  const sheet = sheetOf(brand.sheets, 'health-dental-best-wisdom-tooth');
  const item = redpenChecklistItem(sheet);

  let state = saveChecklistItem(emptyNotebook(), {
    brandId: brand.id,
    brandSlug: brand.slug,
    brandName: brand.name,
    snapshot: brand.snapshot,
    item,
    now: new Date('2026-12-24T03:00:00.000Z'),
  });
  const nb = state.brands[brand.id];
  assert.equal(nb.name, '유디치과');
  assert.equal(nb.checklist.length, 1);
  assert.equal(nb.checklist[0].id, item.id);
  assert.equal(nb.checklist[0].done, false);
  assert.equal(nb.snapshot.weekStart, '2026-12-20');
  assert.equal(nb.visits, 0);

  // 직렬화 왕복 후에도 남는다
  const round = parseNotebook(serializeNotebook(state));
  assert.equal(round.brands[brand.id].checklist[0].title, item.title);
  assert.equal(round.brands[brand.id].checklist[0].id, 'redpen:health-dental-best-wisdom-tooth');

  // 체크한 뒤 다시 저장해도 완료 표시는 유지되고 항목은 중복되지 않는다
  state = toggleCheck(state, brand.id, item.id, new Date('2026-12-24T03:10:00.000Z'));
  state = saveChecklistItem(state, {
    brandId: brand.id,
    brandSlug: brand.slug,
    brandName: brand.name,
    snapshot: brand.snapshot,
    item,
    now: new Date('2026-12-24T03:20:00.000Z'),
  });
  const again = state.brands[brand.id].checklist;
  assert.equal(again.length, 1);
  assert.equal(again[0].done, true);
  assert.equal(again[0].updatedAt, '2026-12-24T03:20:00.000Z');
});
