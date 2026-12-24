import assert from 'node:assert/strict';
import test from 'node:test';
import { buildShareUrl, buildWeeklyReminderIcs, formatIcsUtc } from '../lib/report/ics';
import { buildNote } from '../lib/report/buildNote';
import { buildRedPenBrand } from '../lib/report/redpen';
import { buildReportMarkdown, buildSheetShareUrl } from '../lib/report/reportExport';
import { evaluateDraft } from '../lib/report/draftCheck';

const UDI = '42b4fe17-bb5f-47cf-b74a-ddcb6737f80f';

const FORBIDDEN = ['한눈에 보기', '인사이트', 'AI 코파일럿', '대시보드', '불렀다', '부른'];

test('formatIcsUtc — KST 다음 발행일(일요일 00:00)을 UTC Z 표기로 바꾼다', () => {
  // 2026-12-27 00:00 KST = 2026-12-26 15:00 UTC
  assert.equal(formatIcsUtc(Date.parse('2026-12-27T00:00:00+09:00')), '20261226T150000Z');
});

test('주간 리마인더(.ics) — 다음 발행일·제목·매주 반복·딥링크·HTML 이스케이프', () => {
  const r = buildWeeklyReminderIcs({
    brandId: UDI,
    brandSlug: '유디치과',
    brandName: '유디치과',
    questionSlug: 'dental-network-brands-affordable',
    questionText: '합리적인 가격의 네트워크 치과 브랜드는?',
    weekStart: '2026-12-20',
    siteUrl: 'https://ai-chwijae-note.amplify.app',
    genrankQuestionUrl: 'https://www.genrank.com/ko-kr/q/dental-network-brands-affordable',
    now: new Date('2026-12-24T06:50:00Z'),
  });

  assert.equal(r.nextDate, '2026-12-27');
  assert.equal(r.dtstartUtc, '20261226T150000Z');
  assert.equal(r.summary, 'AI 취재노트 새 발행호 확인 — 유디치과');
  assert.equal(r.shareUrl, `https://ai-chwijae-note.amplify.app/?brand=${UDI}&q=dental-network-brands-affordable`);
  assert.ok(r.filename.endsWith('-2026-12-27.ics'));
  assert.ok(r.filename.startsWith('ai-chwijae-note-유디치과-'));

  assert.ok(r.content.startsWith('BEGIN:VCALENDAR\r\n'));
  assert.ok(r.content.endsWith('END:VCALENDAR\r\n'));
  assert.ok(r.content.includes('VERSION:2.0'));
  assert.ok(r.content.includes('BEGIN:VEVENT'));
  assert.ok(r.content.includes('DTSTART:20261226T150000Z'));
  assert.ok(r.content.includes('DTEND:20261226T153000Z'));
  assert.ok(r.content.includes('DTSTAMP:20261224T065000Z'));
  const unfolded = r.content.replace(/\r\n /g, '');
  assert.ok(unfolded.includes(`UID:ai-chwijae-note-${UDI}-dental-network-brands-affordable-weekly@ai-chwijae-note.amplify.app`));
  assert.ok(unfolded.includes('SUMMARY:AI 취재노트 새 발행호 확인 — 유디치과'));
  assert.ok(unfolded.includes(`URL:${r.shareUrl}`));
  assert.ok(unfolded.includes('https://www.genrank.com/ko-kr/q/dental-network-brands-affordable'));
  assert.ok(r.content.includes('RRULE:FREQ=WEEKLY'));
  assert.ok(r.content.includes('BEGIN:VALARM'));
  assert.ok(r.content.includes('TRIGGER:-PT30M'));

  // 모든 줄은 RFC 5545 접기(75옥타브) 이내
  const enc = new TextEncoder();
  for (const line of r.content.split('\r\n')) {
    assert.ok(enc.encode(line).length <= 75, `line too long: ${enc.encode(line).length} — ${line.slice(0, 40)}`);
  }

  // 설명의 줄바꿈은 \n 로 이스케이프된다
  assert.ok(unfolded.includes('측정 질문: 합리적인 가격의 네트워크 치과 브랜드는?\\n교정지 바로 열기:'));

  // 쉼표·세미콜론 이스케이프
  const escaped = buildWeeklyReminderIcs({
    brandId: 'x',
    brandSlug: 'brand',
    brandName: 'A, B; C',
    questionSlug: 'q',
    questionText: '질문',
    weekStart: '2026-12-20',
  });
  assert.ok(escaped.content.includes('SUMMARY:AI 취재노트 새 발행호 확인 — A\\, B\\; C'));
});

test('buildShareUrl — brand·q 를 인코딩해 홈 공유 URL 을 만든다', () => {
  assert.equal(
    buildShareUrl('https://ai-chwijae-note.amplify.app/', '유디치과', 'dental-network-brands-affordable'),
    'https://ai-chwijae-note.amplify.app/?brand=%EC%9C%A0%EB%94%94%EC%B9%98%EA%B3%BC&q=dental-network-brands-affordable',
  );
  assert.equal(buildShareUrl('', 'a b', 'q/1'), 'https://ai-chwijae-note.amplify.app/?brand=a%20b&q=q%2F1');
});

test('교정 리포트(.md) — 실제 데이터·편집 중 초안·충족도·딥링크를 담고 금지 문구가 없다', async () => {
  const note = await buildNote(UDI, { preferSeed: true });
  const brand = buildRedPenBrand(note);
  const sheet = brand.sheets.find((s) => s.questionSlug === brand.defaultQuestionSlug)!;
  const edited = sheet.draft.a
    .replace('대형 치과 네트워크로', '합리적인 가격의 대형 치과 네트워크로')
    .replace('[주소]', '서울시 강남구 테헤란로 1')
    .replace('[영업·진료 시간]', '평일 10시~19시')
    .replace('[대표 항목과 가격]', '스케일링 3만 원')
    .replace('[전화번호 또는 예약 링크]', '02-0000-0000')
    .replace('예약과 문의는', 'goodhosrank.com에 소개된 것처럼 예약과 문의는');
  const evaluation = evaluateDraft(edited, sheet.criteria, sheet.questionText);
  const exported = buildReportMarkdown({
    brand,
    sheet,
    draftText: edited,
    evaluation,
    siteUrl: 'https://ai-chwijae-note.amplify.app',
    now: new Date('2026-12-24T07:00:00Z'),
  });

  assert.ok(exported.filename.startsWith('ai-chwijae-note-유디치과-dental-network-brands-affordable-report'));
  assert.equal(exported.shareUrl, buildSheetShareUrl(brand, sheet.questionSlug, 'https://ai-chwijae-note.amplify.app'));
  assert.ok(exported.shareUrl.includes(`brand=${encodeURIComponent('유디치과')}`));
  assert.ok(exported.content.startsWith('# AI 취재노트 교정 리포트 — 유디치과'));
  assert.ok(exported.content.includes('“합리적인 가격의 네트워크 치과 브랜드는?”'));
  assert.ok(exported.content.includes('2026-52주 (2026.12.20) · Methodology 7.2'));
  assert.ok(exported.content.includes('## 빨간펜 첨삭'));
  assert.ok(exported.content.includes('6곳 모두 유디치과를 1위로 꼽았다 — 근거 있음'));
  assert.ok(exported.content.includes('## AI별 응답 판정'));
  assert.ok(exported.content.includes('### AI 일관성 지수 100 / 100'));
  assert.ok(exported.content.includes('### 출처 쟁탈전 — 1위 서울대학교치과병원만 인용받은 곳 5곳'));
  assert.ok(exported.content.includes('- goodhosrank.com — 10회 · 리뷰·중개'));
  assert.ok(exported.content.includes('### 주간 변화폭'));
  assert.ok(exported.content.includes('## 고친 초안 — 초안 충족도 5/5'));
  assert.ok(exported.content.includes('- [O] 브랜드명 — 유디치과'));
  assert.ok(exported.content.includes('- [O] 경쟁사만 인용한 출처 — goodhosrank.com · dental.severance.healthcare · kuh.ac.kr'));
  assert.ok(exported.content.includes('https://www.genrank.com/ko-kr/q/dental-network-brands-affordable'));
  assert.ok(exported.content.includes(`https://www.genrank.com/ko-kr/e/`));
  assert.ok(exported.content.includes('2026.12.24 16:00 KST'));

  // 사용자가 고친 본문이 그대로 실린다
  assert.ok(exported.content.includes('goodhosrank.com에 소개된 것처럼'));

  for (const w of FORBIDDEN) {
    assert.ok(!exported.content.includes(w), `리포트에 금지 문구: ${w}`);
  }
});
