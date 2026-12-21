'use client';

import { useEffect } from 'react';
import { RouteErrorView } from '@/components/RouteErrorView';

export default function NoteError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error('AI 취재노트 note error:', error);
  }, [error]);

  return (
    <RouteErrorView
      title="취재노트를 그리는 중 예기치 못한 오류가 났습니다"
      detail="잠시 뒤 다시 시도해 주세요. 계속 문제가 생기면 홈의 데모 버튼으로 저장된 스냅샷 노트를 열 수 있습니다."
      digest={error.digest}
      reset={reset}
    />
  );
}
