'use client';

import { useEffect } from 'react';
import { RouteErrorView } from '@/components/RouteErrorView';

export default function IndustryError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error('AI 취재노트 industry error:', error);
  }, [error]);

  return (
    <RouteErrorView
      title="업종 취재지도를 그리는 중 예기치 못한 오류가 났습니다"
      detail="잠시 뒤 다시 시도해 주세요. 계속 문제가 생기면 홈의 업종 버튼으로 저장된 스냅샷 지도를 열 수 있습니다."
      digest={error.digest}
      reset={reset}
    />
  );
}
