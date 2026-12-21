/**
 * 내장 샘플 — 대상 사이트가 봇을 막거나(403) URL이 없어도 진단기를 바로 체험할 수 있도록
 * "흔한 소상공인 홈페이지(미보강)" HTML을 브랜드·업종에 맞춰 만든다. 보강 페이지는 이 샘플에
 * buildReinforcement()의 JSON-LD + FAQ를 실제로 넣어 만든다(미보강 vs 보강 비교용).
 */

export interface SampleOptions {
  brand: string;
  category: string;
}

function escapeHtml(s: string): string {
  return s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

/** 흔한 소상공인 홈페이지 수준(미보강): 메타 설명·canonical·OG·JSON-LD·FAQ 없음, 질문형 헤딩 없음. */
export function buildSampleBeforeHtml(opts: SampleOptions): string {
  const brand = escapeHtml(opts.brand || '우리 가게');
  const category = escapeHtml(opts.category || '동네 가게');
  return `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${brand}</title>
</head>
<body>
<header>
  <h1>${brand}</h1>
  <p>${category} — 오래된 한자리를 지켜온 우리 동네 ${category}입니다.</p>
</header>
<main>
  <img src="/images/store-front.jpg">
  <h2>환영합니다</h2>
  <p>안녕하세요, ${brand}입니다. 찾아 주셔서 감사합니다. 저희는 매일 아침 정성껏 준비한 상품과 편안한 공간으로 고객 한 분 한 분을 모시고 있습니다. 오랜 시간 이 자리를 지켜온 만큼 단골 고객님들과의 약속을 가장 소중하게 생각합니다.</p>
  <p>처음 오시는 분들도 부담 없이 들러 주세요. 궁금한 점은 언제든 편하게 문의해 주시면 친절하게 안내해 드리겠습니다. 앞으로도 더 나은 서비스로 보답하겠습니다.</p>
  <h2>대표 상품</h2>
  <ul>
    <li>대표 상품 1 — 12,000원</li>
    <li>대표 상품 2 — 18,000원</li>
    <li>대표 상품 3 — 25,000원</li>
  </ul>
  <h2>오시는 길</h2>
  <p>주소: 서울특별시 마포구 월드컵로 100</p>
  <p>전화: 02-1234-5678</p>
  <p>영업시간: 평일 10:00 - 19:00</p>
</main>
<footer>
  <p>© ${brand}</p>
</footer>
</body>
</html>`;
}
