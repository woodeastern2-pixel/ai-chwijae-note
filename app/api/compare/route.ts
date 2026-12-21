import { NextResponse, type NextRequest } from 'next/server';
import { getEntityOverview } from '@/lib/genrank/api';
import { isGenRankError } from '@/lib/genrank/client';
import { rivalQuestionStatsFromOverview } from '@/lib/report/headToHead';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /api/compare?rivalId=<uuid>&demo=1 — 1:1 질문별 승패 비교에서 다른 경쟁사를 고를 때
 * 그 브랜드의 질문별 4주 통계(GenRank /entities/{id}/overview)만 돌려준다.
 * 우리 브랜드 질문 통계는 이미 노트에 있으므로, 브라우저에서 lib/report/headToHead 로 같은 승패 계산을 한다.
 */

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const ERROR_MESSAGE: Record<string, string> = {
  MISSING_KEY: '서버에 GenRank.com API 키가 없어 저장되지 않은 경쟁사 비교를 불러올 수 없습니다.',
  NOT_FOUND: 'GenRank.com 지수에서 이 경쟁사를 찾지 못했습니다.',
  RATE_LIMITED: 'GenRank.com API 분당 한도를 잠시 넘었습니다. 조금 뒤 다시 선택해 주세요.',
  QUOTA_EXCEEDED: 'GenRank.com API 오늘 호출 한도를 다 썼습니다.',
  UNAVAILABLE: 'GenRank.com이 잠시 응답하지 않습니다. 잠시 뒤 다시 시도해 주세요.',
  TIMEOUT: 'GenRank.com 응답이 제한 시간 안에 오지 않았습니다.',
  NETWORK: 'GenRank.com에 연결하지 못했습니다.',
};

export async function GET(request: NextRequest) {
  const rivalId = (request.nextUrl.searchParams.get('rivalId') ?? '').trim();
  const demo = request.nextUrl.searchParams.get('demo') === '1';

  if (!UUID_RE.test(rivalId)) {
    return NextResponse.json({ ok: false, error: { code: 'INVALID_INPUT', message: '경쟁사 ID 형식이 올바르지 않습니다.' } }, { status: 400 });
  }

  try {
    const res = await getEntityOverview(rivalId, { preferSeed: demo });
    return NextResponse.json({
      ok: true,
      rival: { id: res.data.entity.id, slug: res.data.entity.slug, name: res.data.entity.name },
      questions: rivalQuestionStatsFromOverview(res.data.questions),
      cache: res.cache.status,
    });
  } catch (error) {
    if (isGenRankError(error)) {
      return NextResponse.json({
        ok: false,
        error: { code: error.code, message: ERROR_MESSAGE[error.code] ?? '경쟁사 질문 데이터를 불러오지 못했습니다.' },
      });
    }
    return NextResponse.json({ ok: false, error: { code: 'UNKNOWN', message: '경쟁사 질문 데이터를 불러오지 못했습니다.' } });
  }
}
