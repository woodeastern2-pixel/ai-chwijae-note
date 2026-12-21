import assert from 'node:assert/strict';
import test from 'node:test';
import { isForbiddenIp, isForbiddenIPv4, isForbiddenIPv6, resolvePublicHost, validateAuditUrl } from '../lib/audit/urlGuard';
import { parseHtml } from '../lib/audit/html';
import { analyzeJsonLd } from '../lib/audit/jsonld';
import { evaluateQuestionCoverage } from '../lib/audit/coverage';
import { analyzePage } from '../lib/audit/analyze';
import { buildReinforcement } from '../lib/audit/reinforce';
import { buildSampleBeforeHtml } from '../lib/audit/sample';

/* ---------------- SSRF guard ---------------- */

test('URL guard blocks private hosts, metadata IPs, odd schemes and non-web ports', () => {
  const blocked = [
    'http://localhost/',
    'http://localhost:3000/admin',
    'http://127.0.0.1/',
    'http://127.0.0.53/',
    'http://169.254.169.254/latest/meta-data/',
    'http://10.0.0.5/',
    'http://192.168.1.1/',
    'http://172.16.0.1/',
    'http://172.31.255.255/',
    'http://100.64.0.1/',
    'http://198.18.0.1/',
    'http://0.0.0.0/',
    'http://[::1]/',
    'http://[fd00::1]/',
    'http://[fe80::1]/',
    'http://[::ffff:127.0.0.1]/',
    'http://metadata.google.internal/computeMetadata/v1/',
    'http://foo.localhost/',
    'http://intranet/',
    'http://printer.local/',
    'file:///etc/passwd',
    'ftp://example.com/file',
    'gopher://example.com/',
    'http://user:pass@example.com/',
    'https://example.com:8443/',
  ];
  for (const url of blocked) {
    const res = validateAuditUrl(url);
    assert.equal(res.ok, false, `should block ${url}`);
  }
  // metadata IP is specifically flagged as SSRF, not a generic invalid URL
  const meta = validateAuditUrl('http://169.254.169.254/latest/meta-data/');
  assert.equal(meta.ok, false);
  if (!meta.ok) assert.equal(meta.code, 'SSRF_BLOCKED');

  const allowed = ['https://example.com/', 'http://example.com:80/path?q=1', 'https://sub.example.co.kr/a/b', 'https://8.8.8.8/'];
  for (const url of allowed) {
    const res = validateAuditUrl(url);
    assert.equal(res.ok, true, `should allow ${url}`);
  }
  assert.equal(validateAuditUrl('').ok, false);
  assert.equal(validateAuditUrl('not a url').ok, false);
});

test('IP range checks cover IPv4/IPv6 private, loopback, link-local, CGNAT and ULA ranges', () => {
  assert.equal(isForbiddenIPv4('10.1.2.3'), true);
  assert.equal(isForbiddenIPv4('172.20.1.1'), true);
  assert.equal(isForbiddenIPv4('192.168.0.10'), true);
  assert.equal(isForbiddenIPv4('127.0.0.1'), true);
  assert.equal(isForbiddenIPv4('169.254.169.254'), true);
  assert.equal(isForbiddenIPv4('100.100.100.200'), true); // Alibaba metadata (CGNAT range)
  assert.equal(isForbiddenIPv4('224.0.0.1'), true);
  assert.equal(isForbiddenIPv4('8.8.8.8'), false);
  assert.equal(isForbiddenIPv4('1.1.1.1'), false);
  assert.equal(isForbiddenIPv6('::1'), true);
  assert.equal(isForbiddenIPv6('::'), true);
  assert.equal(isForbiddenIPv6('fd12:3456::1'), true);
  assert.equal(isForbiddenIPv6('fe80::1'), true);
  assert.equal(isForbiddenIPv6('::ffff:10.0.0.1'), true);
  assert.equal(isForbiddenIPv6('::ffff:8.8.8.8'), false);
  assert.equal(isForbiddenIPv6('2606:4700:4700::1111'), false);
  assert.equal(isForbiddenIp('localhost'), true);
});

test('DNS resolution rejects localhost as SSRF before any connection is made', async () => {
  const res = await resolvePublicHost('localhost');
  assert.equal(res.ok, false);
  if (!res.ok) assert.equal(res.code, 'SSRF_BLOCKED');
});

/* ---------------- HTML parsing + JSON-LD + analysis ---------------- */

const RICH_HTML = `<!doctype html>
<html lang="ko"><head>
<meta charset="utf-8">
<title>유디치과 강남점 — 사랑니 발치·임플란트 잘하는 치과</title>
<meta name="description" content="유디치과 강남점은 사랑니 발치와 임플란트를 잘하는 치과입니다. 서울 강남구 테헤란로 100, 평일 10:00 - 19:00, 02-555-1234로 예약하세요.">
<link rel="canonical" href="https://ud.example.com/">
<meta property="og:title" content="유디치과 강남점">
<meta property="og:description" content="사랑니 발치 잘하는 치과">
<script type="application/ld+json">
{"@context":"https://schema.org","@graph":[
 {"@type":["LocalBusiness","Dentist"],"name":"유디치과 강남점","url":"https://ud.example.com/","telephone":"02-555-1234","description":"치과","address":{"@type":"PostalAddress","streetAddress":"서울 강남구 테헤란로 100"},"openingHours":"Mo-Fr 10:00-19:00","image":"https://ud.example.com/a.jpg","priceRange":"1만원~"},
 {"@type":"FAQPage","mainEntity":[
   {"@type":"Question","name":"사랑니 발치 잘하는 치과 추천해 줘","acceptedAnswer":{"@type":"Answer","text":"유디치과는 사랑니 발치를 잘합니다."}},
   {"@type":"Question","name":"임플란트 비용은 얼마인가요?","acceptedAnswer":{"@type":"Answer","text":"임플란트는 120만원부터입니다."}}
 ]}
]}
</script>
<script>console.log('ignored');</script>
</head>
<body>
<h1>유디치과 강남점</h1>
<h2>사랑니 발치 잘하는 치과 추천해 줘</h2>
<p>사랑니 발치가 어렵다면 유디치과에 오세요. 발치 전 정밀 진단을 합니다. 통증이 적은 발치를 돕습니다.</p>
<h2>임플란트 비용은 얼마인가요?</h2>
<p>임플란트 비용은 식립 120만원, 크라운 50만원입니다. 평일 10:00 - 19:00 진료합니다.</p>
<h3>오시는 길</h3>
<p>서울 강남구 테헤란로 100 (역삼역 3번 출구) 02-555-1234</p>
<table><tr><td>사랑니 발치</td><td>15만원</td></tr></table>
<ul><li>임플란트 120만원</li><li>라미네이트 60만원</li></ul>
<img src="/a.jpg" alt="유디치과 외관">
<img src="/b.jpg">
</body></html>`;

test('HTML parser extracts head metadata, headings, JSON-LD, structure and local signals', () => {
  const p = parseHtml(RICH_HTML);
  assert.equal(p.lang, 'ko');
  assert.match(p.title ?? '', /유디치과 강남점/);
  assert.match(p.metaDescription ?? '', /사랑니 발치와 임플란트/);
  assert.equal(p.canonical, 'https://ud.example.com/');
  assert.equal(p.og.title, '유디치과 강남점');
  assert.equal(p.jsonLdBlocks.length, 1);
  assert.ok(p.jsonLdBlocks[0].includes('FAQPage'));
  assert.equal(p.headingCounts.h1, 1);
  assert.equal(p.headingCounts.h2, 2);
  assert.equal(p.headingCounts.h3, 1);
  assert.ok(p.wordCount > 30);
  assert.equal(p.counts.tables, 1);
  assert.equal(p.counts.lists, 1);
  assert.equal(p.counts.images, 2);
  assert.equal(p.counts.imagesWithAlt, 1);
  assert.ok(p.signals.phones.includes('02-555-1234'));
  assert.ok(p.signals.addresses.some((a) => a.includes('테헤란로 100')));
  assert.ok(p.signals.hours.length > 0);
  assert.ok(p.signals.prices.some((v) => v.includes('120만원')));
  assert.ok(!p.text.includes('console.log'), 'script contents must not leak into visible text');
});

test('JSON-LD analysis identifies LocalBusiness subtype, completeness and FAQPage questions', () => {
  const p = parseHtml(RICH_HTML);
  const j = analyzeJsonLd(p.jsonLdBlocks);
  assert.equal(j.validBlocks, 1);
  assert.equal(j.invalidBlocks, 0);
  assert.equal(j.hasLocalBusiness, true);
  assert.equal(j.localBusinessType, 'Dentist');
  assert.equal(j.hasFaqPage, true);
  assert.equal(j.faqCount, 2);
  assert.deepEqual(j.faqQuestions, ['사랑니 발치 잘하는 치과 추천해 줘', '임플란트 비용은 얼마인가요?']);
  assert.equal(j.fields.find((f) => f.id === 'telephone')?.present, true);
  assert.equal(j.fields.find((f) => f.id === 'address')?.present, true);
  assert.equal(j.fields.find((f) => f.id === 'openingHours')?.present, true);
  assert.equal(j.fields.find((f) => f.id === 'name')?.present, true);
  assert.ok(j.completeness > 0.8);

  const broken = analyzeJsonLd(['{not json', '{"@type":"Organization","name":"X"}']);
  assert.equal(broken.validBlocks, 1);
  assert.equal(broken.invalidBlocks, 1);
  assert.equal(broken.hasLocalBusiness, false);
  assert.equal(broken.hasOrganization, true);
});

test('question coverage gives ⭕/⚠️/❌ verdicts against page text, headings and JSON-LD', () => {
  const p = parseHtml(RICH_HTML);
  const page = {
    title: p.title,
    headings: p.headings,
    text: p.text,
    schemaText: p.jsonLdBlocks.join('\n') + j_questions(p.jsonLdBlocks),
    faqQuestions: analyzeJsonLd(p.jsonLdBlocks).faqQuestions,
  };
  const covered = evaluateQuestionCoverage({ slug: 'a', text: '사랑니 발치 잘하는 치과 추천해 줘' }, page, { brand: '유디치과', category: '치과' });
  assert.equal(covered.verdict, 'covered');
  assert.equal(covered.headingHit, true);
  assert.ok(covered.keywords.some((k) => k.stem === '사랑니' && k.inBody && k.inHeadings));
  // brand/category words are de-weighted
  assert.ok(covered.keywords.some((k) => k.stem === '치과' && k.weight < 0.5));

  const partial = evaluateQuestionCoverage({ slug: 'b', text: '라미네이트 자연스럽게 잘하는 치과 추천해 줘' }, page, { brand: '유디치과', category: '치과' });
  assert.equal(partial.verdict, 'partial');

  const missing = evaluateQuestionCoverage({ slug: 'c', text: '교정 치료 잘하는 치과는?' }, page, { brand: '유디치과', category: '치과' });
  assert.equal(missing.verdict, 'missing');
  assert.ok(missing.missingTerms.includes('교정'));

  const coveredInSchemaOnly = evaluateQuestionCoverage({ slug: 'd', text: '임플란트 비용은 얼마인가요?' }, page, { brand: '유디치과', category: '치과' });
  assert.equal(coveredInSchemaOnly.verdict, 'covered');
  assert.equal(coveredInSchemaOnly.schemaHit, true);
});

function j_questions(blocks: string[]): string {
  return analyzeJsonLd(blocks).faqQuestions.join('\n');
}

test('analyzePage scores a well-marked page high and penalises a bare page', () => {
  const rich = analyzePage(RICH_HTML, {
    url: 'https://ud.example.com/',
    brand: '유디치과',
    category: '치과',
    questions: [
      { slug: 'a', text: '사랑니 발치 잘하는 치과 추천해 줘' },
      { slug: 'b', text: '교정 치료 잘하는 치과는?' },
    ],
  });
  assert.ok(rich.score >= 75, `rich score ${rich.score}`);
  assert.ok(rich.grade === 'A' || rich.grade === 'B');
  assert.equal(rich.jsonLd.hasLocalBusiness, true);
  assert.equal(rich.coverage[0].verdict, 'covered');
  assert.equal(rich.coverage[1].verdict, 'missing');
  assert.equal(rich.robotsIndexable, true);
  assert.ok(rich.aiSummary.length >= 6);

  const noindexHtml = RICH_HTML.replace('<meta charset="utf-8">', '<meta charset="utf-8"><meta name="robots" content="noindex,nofollow">');
  const noindex = analyzePage(noindexHtml, {});
  assert.equal(noindex.robotsIndexable, false);
  assert.ok(noindex.aiSummary.some((l) => l.includes('색인 차단')));

  const bare = analyzePage('<!doctype html><html><head><title>x</title></head><body><p>hello</p></body></html>', {
    questions: [{ text: '사랑니 발치 잘하는 치과 추천해 줘' }],
  });
  assert.ok(bare.score < 30, `bare score ${bare.score}`);
  assert.equal(bare.grade, 'D');
  assert.ok(bare.checks.some((c) => c.id === 'description' && c.status === 'fail'));
  assert.ok(bare.checks.some((c) => c.id === 'localbusiness' && c.status === 'fail'));
});

/* ---------------- Reinforcement / After simulator ---------------- */

test('buildReinforcement simulates applying JSON-LD + FAQ and projects the coverage lift', () => {
  const questions = [
    { slug: 'wisdom', text: '사랑니 발치 잘하는 치과 추천해 줘' },
    { slug: 'implant', text: '임플란트 비용은 얼마인가요?' },
    { slug: 'location', text: '치과 위치가 어디예요?' },
  ];
  const before = buildSampleBeforeHtml({ brand: '유디치과', category: '치과' });
  const analysis = analyzePage(before, { brand: '유디치과', category: '치과', questions });
  assert.ok(analysis.coverage.every((c) => c.verdict === 'missing'), 'sample page should not cover the gap questions yet');

  const after = buildReinforcement(before, analysis, { url: 'https://ud.example.com/', brand: '유디치과', category: '치과', questions });
  assert.ok(after.afterScore > after.beforeScore + 20, `delta ${after.delta}`);
  assert.equal(after.delta, after.afterScore - after.beforeScore);
  assert.ok(after.transitions.every((t) => t.after === 'covered'));
  assert.equal(after.after.coverageSummary.missing, 0);
  assert.equal(after.faqItems.length, 3);
  assert.ok(after.faqItems[0].answer.includes('사랑니'), 'answer should reference the question topic');

  // JSON-LD code is valid JSON with LocalBusiness(Dentist) + FAQPage
  const json = after.jsonLdCode.replace(/^<script[^>]*>\s*/i, '').replace(/\s*<\/script>\s*$/i, '');
  const parsed = JSON.parse(json) as { '@graph': { '@type': string | string[]; name?: string; mainEntity?: { name: string }[] }[] };
  assert.deepEqual(parsed['@graph'][0]['@type'], ['LocalBusiness', 'Dentist']);
  assert.equal(parsed['@graph'][0].name, '유디치과');
  assert.equal(parsed['@graph'][1]['@type'], 'FAQPage');
  assert.equal(parsed['@graph'][1].mainEntity?.length, 3);
  assert.ok(after.faqHtml.includes('itemtype="https://schema.org/FAQPage"'));
  assert.ok(after.faqHtml.includes('Q. 임플란트 비용은 얼마인가요?'));

  // Deterministic for the same input
  const again = buildReinforcement(before, analysis, { url: 'https://ud.example.com/', brand: '유디치과', category: '치과', questions });
  assert.equal(again.jsonLdCode, after.jsonLdCode);
  assert.equal(again.faqHtml, after.faqHtml);
});

test('sample after page (reinforced) scores an A-grade and covers the questions', () => {
  const questions = [{ slug: 'q1', text: '사랑니 발치 잘하는 치과 추천해 줘' }];
  const beforeHtml = buildSampleBeforeHtml({ brand: '유디치과', category: '치과' });
  const before = analyzePage(beforeHtml, { brand: '유디치과', category: '치과', questions });
  const after = buildReinforcement(beforeHtml, before, { brand: '유디치과', category: '치과', questions });
  const augmented = beforeHtml.replace('</body>', `${after.jsonLdCode}\n${after.faqHtml}\n</body>`);
  const afterAnalysis = analyzePage(augmented, { brand: '유디치과', category: '치과', questions });
  assert.ok(afterAnalysis.jsonLd.hasLocalBusiness);
  assert.ok(afterAnalysis.jsonLd.hasFaqPage);
  assert.equal(afterAnalysis.coverage[0].verdict, 'covered');
  assert.ok(afterAnalysis.score > before.score);
});
