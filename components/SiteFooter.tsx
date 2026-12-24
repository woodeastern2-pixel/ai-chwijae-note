import Link from 'next/link';
import { DEMO_MANIFEST } from '@/lib/demo';
import { dotDate, weekLabel } from '@/lib/report/format';
import { issueLabel } from '@/lib/report/notebook';

export function SiteFooter() {
  const weekStart = DEMO_MANIFEST.weekStart;
  return (
    <footer className="no-print mt-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="rule-top-double pt-8">
          <div className="grid gap-8 text-sm md:grid-cols-[1.5fr_1fr_1fr]">
            <div className="space-y-3">
              <p className="font-display text-lg font-black text-fg">AI 취재노트</p>
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-fg-muted">
                {issueLabel(weekStart)} · {weekLabel(weekStart)} ({dotDate(weekStart)}) 에디션 · Methodology {DEMO_MANIFEST.methodologyVersion}
              </p>
              <p className="leading-relaxed text-fg-soft">
                AI 서비스 6곳이 같은 질문에 답한 실제 응답 원고를 펼쳐 빨간펜으로 첨삭하는 편집국입니다. AI가 부른 브랜드와 인용 출처를 원문에서 확인해 빠진 곳·엇갈린 1위·쏠린 출처를 표시하고, 홈페이지 FAQ에 붙여넣을 고친 후 초안과 주간 마감표를 만듭니다. 모든 숫자·출처·순위는
                GenRank.com API v2 응답에서 나오며, 측정 주와 방법론 버전을 함께 표시합니다.
              </p>
              <p className="text-xs leading-relaxed text-fg-muted">
                AI 추천 순위는 품질·판매 순위가 아니며, GenRank.com은 어떤 브랜드도 보증하지 않습니다. 이 서비스는 GenRank.com 공모전 2027 개발 트랙 출품작으로, GenRank.com 공식 서비스가 아닙니다.
              </p>
            </div>
            <div className="space-y-2.5 text-fg-soft">
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-fg-muted">취재 원칙</p>
              <ul className="space-y-2 text-[13px] leading-relaxed">
                <li>관찰(API 응답 사실)과 추천 행동(가설)을 나눠 씁니다.</li>
                <li>모든 수치에 측정 주와 방법론 버전을 답니다.</li>
                <li>AI 6인의 답변을 한쪽 말만 듣지 않고 교차 확인합니다.</li>
              </ul>
            </div>
            <div className="space-y-2.5 text-fg-soft">
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-fg-muted">바로가기</p>
              <ul className="space-y-2">
                <li>
                  <Link href="/" className="transition-colors hover:text-fg">
                    AI 취재노트 1면
                  </Link>
                </li>
                <li>
                  <Link href="/#industries" className="transition-colors hover:text-fg">
                    업종별 취재지도
                  </Link>
                </li>
                <li>
                  <a href="https://www.genrank.com/ko-kr/contest" target="_blank" rel="noopener noreferrer" className="transition-colors hover:text-fg">
                    GenRank.com 개발·영상 공모전 2027 ↗
                  </a>
                </li>
                <li>
                  <a href="https://www.genrank.com/api/v2/docs.md" target="_blank" rel="noopener noreferrer" className="transition-colors hover:text-fg">
                    GenRank.com API v2 문서 ↗
                  </a>
                </li>
                <li>
                  <a href="https://www.genrank.com/ko-kr" target="_blank" rel="noopener noreferrer" className="transition-colors hover:text-fg">
                    출처: GenRank.com ↗
                  </a>
                </li>
              </ul>
            </div>
          </div>
          <div className="mt-8 flex flex-wrap items-center justify-between gap-2 border-t border-line py-4 font-mono text-[11px] text-fg-muted">
            <span>AI 취재노트 · AI 답변 빨간펜 첨삭기</span>
            <span>발행 매주 일요일 00:00 KST · 출처: GenRank.com</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
