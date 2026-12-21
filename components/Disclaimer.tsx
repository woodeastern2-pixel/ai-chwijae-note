export const DISCLAIMER_TEXT =
  'AI 서비스 6곳이 같은 질문에 답한 내용을 정리한 GenRank.com 데이터를 해설한 것이며, 브랜드 품질·판매 순위가 아닙니다. 관찰은 API 응답의 사실이고 추천 행동은 가설이며 인과관계를 보장하지 않습니다.';

export function Disclaimer({ className = '' }: { className?: string }) {
  return (
    <p className={`rounded-md border border-dashed border-ink/40 bg-paper-deep/60 px-3 py-2 text-xs leading-relaxed text-ink-soft ${className}`}>
      {DISCLAIMER_TEXT}
    </p>
  );
}
