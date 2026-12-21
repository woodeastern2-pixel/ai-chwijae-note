import { NextResponse, type NextRequest } from 'next/server';
import { searchEntities } from '@/lib/genrank/api';
import { isGenRankError } from '@/lib/genrank/client';
import { matchingDemoBrands } from '@/lib/demo';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ERROR_MESSAGE: Record<string, string> = {
  MISSING_KEY: '서버에 GenRank.com API 키가 설정되지 않아 실시간 검색을 할 수 없습니다. 아래 추천 브랜드는 저장된 스냅샷으로 열립니다.',
  RATE_LIMITED: 'GenRank.com API 분당 한도에 걸렸습니다. 잠시 뒤 다시 입력해 주세요.',
  QUOTA_EXCEEDED: 'GenRank.com API의 오늘·이번 달 호출 한도를 다 썼습니다. 아래 추천 브랜드는 저장된 스냅샷으로 열립니다.',
  UNAVAILABLE: 'GenRank.com이 잠시 응답하지 않습니다. 다시 입력하거나 아래 추천 브랜드를 눌러 주세요.',
  TIMEOUT: 'GenRank.com 응답이 제한 시간 안에 오지 않았습니다. 다시 시도해 주세요.',
  NETWORK: 'GenRank.com에 연결하지 못했습니다. 잠시 뒤 다시 시도해 주세요.',
  UNAUTHORIZED: 'GenRank.com API 키가 거부되었습니다. 운영자가 키를 확인해야 합니다.',
};

export async function GET(request: NextRequest) {
  const raw = request.nextUrl.searchParams.get('q') ?? '';
  const q = raw.trim().slice(0, 100);

  if (q.length < 2) {
    return NextResponse.json({ q, mode: 'idle', entities: [], error: null });
  }

  try {
    const res = await searchEntities(q, { limit: 8 });
    const entities = res.data.entities.map((entity) => ({
      id: entity.id,
      slug: entity.slug,
      name: entity.name,
      type: entity.type,
      categories: entity.categories.map((c) => ({ key: c.key, name: c.name_ko })),
      inclusionRate: entity.score_summary?.inclusion_rate_4w ?? null,
      trials: entity.score_summary?.trials_4w ?? 0,
      mentions: entity.score_summary?.mentions_4w ?? 0,
      questions: entity.score_summary?.questions ?? 0,
      matchKind: entity.match?.kind ?? '',
      matchScore: entity.match?.score ?? 0,
      fallback: false,
    }));
    const cacheStatus = res.cache.status;
    return NextResponse.json({
      q,
      mode: cacheStatus === 'seed' ? 'seed' : 'live',
      entities,
      error: null,
    });
  } catch (error) {
    const code = isGenRankError(error) ? error.code : 'UNKNOWN';
    const demo = matchingDemoBrands(q).map((brand) => ({
      id: brand.id,
      slug: brand.slug,
      name: brand.name,
      type: '',
      categories: [{ key: brand.categoryKey, name: brand.categoryName }],
      inclusionRate: null,
      trials: 0,
      mentions: 0,
      questions: 0,
      matchKind: 'exact',
      matchScore: 1,
      fallback: true,
    }));
    return NextResponse.json({
      q,
      mode: demo.length > 0 ? 'fallback' : 'error',
      entities: demo,
      error: { code, message: ERROR_MESSAGE[code] ?? '검색 중 문제가 생겼습니다. 잠시 뒤 다시 시도해 주세요.' },
    });
  }
}
