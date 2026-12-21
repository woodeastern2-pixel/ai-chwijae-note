import Link from 'next/link';

export interface ErrorPanelInfo {
  code: string;
  message?: string;
  retryAfterSeconds?: number | null;
  retryAt?: string | null;
}

const TITLES: Record<string, string> = {
  MISSING_KEY: '서버에 GenRank.com API 키가 설정되지 않았습니다',
  UNAUTHORIZED: 'GenRank.com API 키가 거부되었습니다',
  FORBIDDEN: '이 API 키로는 해당 데이터를 읽을 수 없습니다',
  NOT_FOUND: '요청한 데이터를 GenRank.com 지수에서 찾지 못했습니다',
  GONE: '이 브랜드는 GenRank.com 지수에서 제외되었습니다',
  RATE_LIMITED: '잠시 요청이 몰렸습니다 (분당 호출 한도)',
  QUOTA_EXCEEDED: 'GenRank.com API의 오늘·이번 달 호출 한도를 다 썼습니다',
  UNAVAILABLE: 'GenRank.com 응답이 지연되고 있습니다',
  TIMEOUT: 'GenRank.com 응답이 제한 시간 안에 오지 않았습니다',
  NETWORK: 'GenRank.com 서버에 연결하지 못했습니다',
  BAD_RESPONSE: 'GenRank.com 응답을 해석하지 못했습니다',
  VALIDATION_ERROR: '요청 값이 올바르지 않습니다',
  UNKNOWN: '노트를 여는 중 문제가 생겼습니다',
};

export function ErrorPanel({ info, retryHref = '/' }: { info: ErrorPanelInfo; retryHref?: string }) {
  const title = TITLES[info.code] ?? TITLES.UNKNOWN;
  const details: string[] = [];

  if (info.code === 'MISSING_KEY') {
    details.push('운영자: 배포 환경변수에 `GENRANK_API_KEY`를 설정하면 실시간 검색과 새 브랜드 노트가 열립니다.');
    details.push('키 없이도 홈의 "한 번 눌러 바로 열어 보기" 버튼은 저장된 주간 스냅샷으로 열립니다.');
  } else if (info.code === 'RATE_LIMITED') {
    details.push(
      info.retryAfterSeconds
        ? `GenRank.com API가 분당 30건 한도를 알려 주었습니다. 약 ${info.retryAfterSeconds}초 뒤에 다시 열어 주세요.`
        : 'GenRank.com API가 분당 30건 한도를 알려 주었습니다. 잠시 뒤에 다시 열어 주세요.',
    );
    details.push('응답은 서버에 주차별로 캐시되므로, 한 번 연 노트는 곧바로 다시 열립니다.');
  } else if (info.code === 'QUOTA_EXCEEDED') {
    details.push(
      info.retryAt
        ? `한도가 ${info.retryAt} (UTC)에 풀립니다.`
        : info.retryAfterSeconds
          ? `약 ${Math.round(info.retryAfterSeconds / 60)}분 뒤에 한도가 풀립니다.`
          : '일일(1,000건) 또는 월간(10,000건) 한도가 소진되었습니다.',
    );
    details.push('한도가 풀릴 때까지는 이미 저장된 노트와 데모 스냅샷을 볼 수 있습니다.');
  } else if (info.code === 'UNAVAILABLE' || info.code === 'TIMEOUT' || info.code === 'NETWORK' || info.code === 'BAD_RESPONSE') {
    details.push('GenRank.com 인덱스가 일시적으로 느리거나 응답하지 않을 때 나오는 안내입니다. 몇 분 뒤 다시 시도해 주세요.');
  } else if (info.code === 'UNAUTHORIZED' || info.code === 'FORBIDDEN') {
    details.push('운영자: `GENRANK_API_KEY` 값이 폐기·오타인지 확인해 주세요. 발급: https://www.genrank.com/api-key');
  } else if (info.code === 'NOT_FOUND') {
    details.push('브랜드 이름을 바꿔 검색하거나, 아래 "업종별 취재지도"에서 같은 업종의 1위·인용처를 확인해 보세요.');
  }

  return (
    <div className="mx-auto max-w-2xl rounded-2xl border border-line bg-surface/80 p-6 card-glow sm:p-8">
      <div className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-neg">
        <span className="grid h-6 w-6 place-items-center rounded-lg bg-neg/20 ring-1 ring-neg/40">!</span>
        <span>{info.code}</span>
      </div>
      <h1 className="mt-3 font-display text-2xl font-bold leading-snug text-fg">{title}</h1>
      {details.length > 0 ? (
        <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-fg-soft">
          {details.map((line, index) => (
            <li key={index}>{line}</li>
          ))}
        </ul>
      ) : null}
      {info.message ? <p className="mt-3 break-words rounded-lg border border-line bg-white/[0.03] px-3 py-2 text-xs text-fg-muted">GenRank.com 메시지: {info.message}</p> : null}
      <div className="mt-6 flex flex-wrap gap-2">
        <a href={retryHref} className="rounded-xl bg-gradient-to-r from-accent-strong to-accent px-4 py-2 text-sm font-semibold text-white hover:brightness-110">
          다시 시도
        </a>
        <Link href="/" className="rounded-xl border border-line bg-white/[0.04] px-4 py-2 text-sm font-medium text-fg-soft hover:border-line-strong hover:text-fg">
          AI 취재노트 홈으로
        </Link>
      </div>
    </div>
  );
}
