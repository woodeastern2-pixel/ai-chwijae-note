/**
 * GenRank.com 개별 페이지 딥링크.
 *
 * 2026-12-24 실제 `https://www.genrank.com/ko-kr/e/유디치과` 페이지에서 검증된 패턴만 사용한다.
 *   - 브랜드 페이지   : /ko-kr/e/{slug 또는 이름}
 *   - 업종 카테고리   : /ko-kr/c/{categoryKey}
 *   - 질문 페이지     : /ko-kr/q/{questionSlug}
 *
 * 모든 값은 encodeURIComponent로 경로 세그먼트를 인코딩한다(한글 브랜드 이름 포함).
 */

export const GENRANK_WEB_BASE = 'https://www.genrank.com/ko-kr';

/** 화면에 붙이는 작은 딥링크 라벨 — 문구를 한곳에서 관리한다. */
export const GENRANK_LINK_LABEL = 'GenRank 원문 ↗';

function segment(value: string): string {
  return encodeURIComponent(value.trim());
}

/** 브랜드(엔티티) 페이지. API 응답에 slug가 있으면 slug, 없으면 name을 그대로 넣는다. */
export function entityUrl(slugOrName: string, base: string = GENRANK_WEB_BASE): string {
  const key = (slugOrName ?? '').trim();
  if (!key) return base;
  return `${base}/e/${segment(key)}`;
}

/** 업종 카테고리 페이지. categoryKey는 예: services-health-dental */
export function categoryUrl(categoryKey: string, base: string = GENRANK_WEB_BASE): string {
  const key = (categoryKey ?? '').trim();
  if (!key) return base;
  return `${base}/c/${segment(key)}`;
}

/** 질문 페이지. questionSlug는 예: dental-network-brands-affordable */
export function questionUrl(questionSlug: string, base: string = GENRANK_WEB_BASE): string {
  const slug = (questionSlug ?? '').trim();
  if (!slug) return base;
  return `${base}/q/${segment(slug)}`;
}

/** 검색 결과 항목에 slug가 없을 때 이름으로 브랜드 페이지를 만든다. */
export function entityUrlFor(entity: { slug?: string | null; name: string }, base: string = GENRANK_WEB_BASE): string {
  return entityUrl(entity.slug && entity.slug.trim() ? entity.slug : entity.name, base);
}
