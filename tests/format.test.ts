import assert from 'node:assert/strict';
import test from 'node:test';
import { cacheKey, canonicalParams, keyHash } from '../lib/genrank/cache';
import { summarizeCaches, type CacheInfo } from '../lib/genrank/client';
import { dotDate, josa, josaSuffix, pct, shortDate, truncate, weekLabel } from '../lib/report/format';

test('weekLabel follows GenRank Korean edition numbering (Sunday start, ISO week of the Monday)', () => {
  assert.equal(weekLabel('2026-12-20'), '2026-52주');
  assert.equal(weekLabel('2026-12-13'), '2026-51주');
  assert.equal(weekLabel('2025-12-28'), '2026-01주');
  assert.equal(weekLabel('not-a-date'), 'not-a-date');
});

test('date and number formatting', () => {
  assert.equal(dotDate('2026-12-20'), '2026.12.20');
  assert.equal(dotDate(null), '—');
  assert.equal(shortDate('2026-12-20'), '12.20');
  assert.equal(pct(32, 104), 31);
  assert.equal(pct(1, 0), 0);
  assert.equal(truncate('가나다라마바사', 5), '가나다라…');
});

test('josa picks the right Korean particle', () => {
  assert.equal(josa('유디치과', '을/를'), '유디치과를');
  assert.equal(josa('서울대학교치과병원', '을/를'), '서울대학교치과병원을');
  assert.equal(josa('준오헤어', '이/가'), '준오헤어가');
  assert.equal(josa('서울대학교치과병원', '이/가'), '서울대학교치과병원이');
  assert.equal(josa('유디치과', '와/과'), '유디치과와');
  assert.equal(josa('투썸', '와/과'), '투썸과');
  assert.equal(josa('ChatGPT', '이/가'), 'ChatGPT가');
  assert.equal(josa('Claude', '이/가'), 'Claude가');
  assert.equal(josa('네이버 AI 브리핑', '으로/로'), '네이버 AI 브리핑으로');
  assert.equal(josa('유디치과', '으로/로'), '유디치과로');
  // Numbers are read in Korean: 5 오(no batchim) → 는, 3 삼(batchim) → 이.
  assert.equal(josa('Claude Sonnet 5', '은/는'), 'Claude Sonnet 5는');
  assert.equal(josa('Gemini 3.7 Flash', '은/는'), 'Gemini 3.7 Flash는');
  assert.equal(josa('3', '이/가'), '3이');
  assert.equal(josa('2', '이/가'), '2가');
});

test('josaSuffix returns only the particle for names rendered separately', () => {
  assert.equal(josaSuffix('네이버 AI 브리핑', '은/는'), '은');
  assert.equal(josaSuffix('네이버 AI탭', '은/는'), '은');
  assert.equal(josaSuffix('구글 AI 개요', '은/는'), '는');
  assert.equal(josaSuffix('ChatGPT', '은/는'), '는');
  assert.equal(josaSuffix('서울대학교치과병원', '을/를'), '을');
  assert.equal(josaSuffix('리안헤어', '을/를'), '를');
  assert.equal(josaSuffix('박승철헤어스투디오, 아이디헤어, 마끼에', '을/를'), '를');
  assert.equal(josaSuffix('Find-a-Dentist', '을/를'), '을');
  assert.equal(josaSuffix('서울대학교치과병원', '이/가'), '이');
  assert.equal(josaSuffix('준오헤어', '와/과'), '와');
});

test('cache key is canonical: query order and undefined values do not matter', () => {
  const a = cacheKey('/entities/search', { language: 'ko', q: '유디치과', limit: 8, pin: undefined });
  const b = cacheKey('/entities/search', { limit: '8', q: '유디치과', language: 'ko', pin: null });
  assert.equal(a, b);
  assert.equal(a, '/entities/search?language=ko&limit=8&q=%EC%9C%A0%EB%94%94%EC%B9%98%EA%B3%BC');
  assert.deepEqual(canonicalParams({ b: '', a: 1, c: undefined }), { a: '1' });
  assert.equal(keyHash(a).length, 24);
  assert.equal(keyHash(a), keyHash(b));
});

test('summarizeCaches classifies snapshot, live, cache and stale', () => {
  const info = (status: CacheInfo['status'], fetchedAt: number): CacheInfo => ({ status, fetchedAt, etag: null, staleAt: null });
  assert.equal(summarizeCaches([info('seed', 1), info('seed', 2)]).kind, 'snapshot');
  assert.equal(summarizeCaches([info('memory', 1), info('network', 5)]).kind, 'live');
  assert.equal(summarizeCaches([info('disk', 1), info('memory', 2)]).kind, 'cache');
  assert.equal(summarizeCaches([info('disk', 1), info('stale', 2)]).kind, 'stale');
  assert.equal(summarizeCaches([info('seed', 1), info('network', 2)]).kind, 'mixed');
  assert.equal(summarizeCaches([info('seed', 1), info('network', 9)]).fetchedAt, 9);
});
