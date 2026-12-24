import type { CSSProperties } from 'react';
import type { PenMarkKind } from '@/lib/report/redpen';

/**
 * 손으로 그린 듯한 SVG 교정 빨간펜 마크.
 * - PenIcon : 여백 메모 옆의 작은 교정 부호(동그라미 · V · X · ^ · 밑줄 · 화살표 · 취소선)
 * - PenCircleOverlay : 원문 속 우리 브랜드(또는 1위 경쟁사) 이름을 감싸는 손그림 타원
 *
 * 획은 pathLength=1 기준 dashoffset 으로 그려지며, prefers-reduced-motion 에서는 globals.css 가 즉시 완성 상태로 표시한다.
 */

function penStyle(delay: number): CSSProperties {
  return { '--pen-delay': `${delay}ms` } as CSSProperties;
}

export function PenIcon({ kind, delay = 0, size = 18 }: { kind: PenMarkKind; delay?: number; size?: number }) {
  const base = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2.1,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
    className: 'shrink-0 text-accent',
  };

  switch (kind) {
    case 'check':
      return (
        <svg {...base}>
          <path className="pen-stroke" pathLength={1} style={penStyle(delay)} d="M4 12.5 L9.5 18.2 L20 5.4" />
        </svg>
      );
    case 'cross':
      return (
        <svg {...base}>
          <path className="pen-stroke" pathLength={1} style={penStyle(delay)} d="M5 5 L19 19" />
          <path className="pen-stroke" pathLength={1} style={penStyle(delay + 110)} d="M19 5 L5 19" />
        </svg>
      );
    case 'caret':
      return (
        <svg {...base}>
          <path className="pen-stroke" pathLength={1} style={penStyle(delay)} d="M4 18 L12 6.2 L20 18" />
        </svg>
      );
    case 'strike':
      return (
        <svg {...base}>
          <path className="pen-stroke" pathLength={1} style={penStyle(delay)} d="M3 12.6 C 8 10.8 16 10 21 11" />
          <path className="pen-stroke" pathLength={1} style={penStyle(delay + 110)} d="M4.5 17 C 9 15.2 15 14.6 19.5 15.2" />
        </svg>
      );
    case 'underline':
      return (
        <svg {...base}>
          <path className="pen-stroke" pathLength={1} style={penStyle(delay)} d="M2.5 12 Q 6 8.4 9.5 12 T 16.5 12 T 21.5 12" />
        </svg>
      );
    case 'arrow':
      return (
        <svg {...base}>
          <path className="pen-stroke" pathLength={1} style={penStyle(delay)} d="M20.5 6.5 C 14 6 7 9 4 16.5" />
          <path className="pen-stroke" pathLength={1} style={penStyle(delay + 140)} d="M4 16.5 L10 15.2 M4 16.5 L5.4 10.2" />
        </svg>
      );
    case 'circle':
    default:
      return (
        <svg {...base}>
          <path
            className="pen-stroke"
            pathLength={1}
            style={penStyle(delay)}
            d="M12 3.4 C 6.6 3.6 3 7 2.8 12 C 2.6 17 7.4 20.6 12.4 20.5 C 17.6 20.4 21.2 17 20.6 11.8 C 20.1 6.8 15.8 3.8 10.6 4.3 C 9.4 4.4 8.4 4.7 7.6 5.2"
          />
        </svg>
      );
  }
}

/** 원문 속 이름을 감싸는 손그림 타원. 부모(.pen-circled)가 relative 여야 한다. */
export function PenCircleOverlay({ delay = 0 }: { delay?: number }) {
  return (
    <svg viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true">
      <path
        className="pen-stroke"
        pathLength={1}
        style={{ ...penStyle(delay), stroke: 'var(--pen-ink)', strokeWidth: 3, fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' }}
        d="M97 15 C 96 6, 74 2.6, 52 2.9 C 28 3.2, 5 7, 2.6 19 C 0.4 30, 24 37.5, 50 37.4 C 77 37.3, 99.4 30, 97 18 C 95.6 9.6, 78 4.6, 62 4.2"
      />
    </svg>
  );
}

/** 초안 문장의 [대괄호] 자리표시자를 빨간펜 밑줄로 표시한다. */
export function DraftText({ text }: { text: string }) {
  const parts = text.split(/(\[[^\]]+\])/g);
  return (
    <>
      {parts.map((part, i) =>
        /^\[[^\]]+\]$/.test(part) ? (
          <span key={i} className="font-semibold text-accent underline decoration-accent/60 decoration-dotted underline-offset-4">
            {part}
          </span>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </>
  );
}
