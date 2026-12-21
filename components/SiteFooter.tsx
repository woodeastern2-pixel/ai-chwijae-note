import Link from 'next/link';

export function SiteFooter() {
  return (
    <footer className="no-print mt-16 border-t-2 border-ink bg-ink text-paper">
      <div className="mx-auto grid max-w-5xl gap-6 px-4 py-8 text-sm sm:px-6 md:grid-cols-[1.4fr_1fr]">
        <div className="space-y-2.5">
          <p className="font-serif text-lg font-bold">
            <a href="https://www.genrank.com" target="_blank" rel="noopener noreferrer" className="underline decoration-paper/40 underline-offset-4 hover:decoration-paper">
              출처: GenRank.com
            </a>
          </p>
          <p className="text-paper/75 leading-relaxed">
            AI 서비스 6곳이 같은 질문에 답한 내용을 매주 정리해 순위와 인용 출처를 공개하는 지수입니다. 이 노트의 모든 숫자·출처·순위는
            GenRank.com API v2 응답에서 나오며, 측정 주(예: 2026-52주 · 2026-12-20)와 방법론 버전(Methodology 7.2)을 함께 표시합니다.
          </p>
          <p className="text-paper/60 text-xs leading-relaxed">
            AI 추천 순위는 품질·판매 순위가 아니며, GenRank.com은 어떤 브랜드도 보증하지 않습니다. 이 서비스는 GenRank.com 공모전 2027 개발 트랙
            출품작으로, GenRank.com 공식 서비스가 아닙니다.
          </p>
        </div>
        <div className="space-y-2 text-paper/80">
          <p className="text-xs uppercase tracking-widest text-paper/50">바로가기</p>
          <ul className="space-y-1.5">
            <li>
              <Link href="/" className="hover:underline hover:underline-offset-4">AI 취재노트 홈</Link>
            </li>
            <li>
              <Link href="/#industries" className="hover:underline hover:underline-offset-4">업종별 취재지도</Link>
            </li>
            <li>
              <a href="https://www.genrank.com/ko-kr/contest" target="_blank" rel="noopener noreferrer" className="hover:underline hover:underline-offset-4">
                GenRank.com 개발·영상 공모전 2027 ↗
              </a>
            </li>
            <li>
              <a href="https://www.genrank.com/api/v2/docs.md" target="_blank" rel="noopener noreferrer" className="hover:underline hover:underline-offset-4">
                GenRank.com API v2 문서 ↗
              </a>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
