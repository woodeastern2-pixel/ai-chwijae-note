import type { CSSProperties } from 'react';
import type { PenMarkKind } from '@/lib/report/redpen';

/**
 * 손으로 그린 듯한 SVG 교정 빨간펜 마크. (v6.3 — 손맛 리파인)
 * - PenIcon : 여백 메모 옆의 작은 교정 부호(동그라미 · V · X · ^ · 밑줄 · 화살표 · 취소선)
 * - PenTextMark : 원문 속 이름을 감싸는 손그림 타원 / 아래를 긋는 밑줄 / 지우는 취소선
 * - PenMissingBar : 누락된 답변 왼쪽에 세로로 긋는 빨간 선(누락 바)
 *
 * v6.3 에서 바꾼 손맛
 * - 동그라미: 오른쪽 위에서 시작해 기계적으로 닫히던 타원 → **왼쪽 위에서 반시계로 한 번에 감고**,
 *   시작점을 살짝 지나쳐 아래로 꺾여 내려오는 마무리 꼬리(overshoot). 왼쪽은 조금 팽팽하고
 *   오른쪽은 살짝 불룩한 비대칭 곡률이라 완벽한 타원으로 보이지 않는다.
 * - 취소선: 자로 그은 직선 → 왼쪽 아래에서 오른쪽 위로 살짝 기울며 중간이 미세하게 처지는 한 획.
 * - 밑줄: 시작과 끝이 살짝 떠오르며 높낮이가 조금씩 흔들리는 한 획.
 * - 획마다 --pen-tilt(±1.6°)를 받아 카드마다 손이 놓인 각도가 조금씩 다르다.
 *
 * 획은 pathLength=1 기준 dashoffset 으로 그려지며, 획마다 --pen-dur(0.34~0.56s)와
 * --pen-delay(ms)를 받는다. prefers-reduced-motion 에서는 globals.css 가 즉시 완성 상태로 표시한다.
 */

function penStyle(delay: number, dur?: number, tilt?: number): CSSProperties {
  const style: Record<string, string> = { '--pen-delay': `${delay}ms` };
  if (dur !== undefined) style['--pen-dur'] = `${dur}s`;
  if (tilt !== undefined) style['--pen-tilt'] = `${tilt}deg`;
  return style as CSSProperties;
}

const STROKE = {
  stroke: 'var(--pen-ink)',
  fill: 'none',
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
};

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
          <path className="pen-stroke" pathLength={1} style={penStyle(delay, 0.36)} d="M4 12.5 L9.5 18.2 L20 5.4" />
        </svg>
      );
    case 'cross':
      return (
        <svg {...base}>
          <path className="pen-stroke" pathLength={1} style={penStyle(delay, 0.34)} d="M5 5.4 L19 18.6" />
          <path className="pen-stroke" pathLength={1} style={penStyle(delay + 100, 0.34)} d="M18.6 5 L5.4 19" />
        </svg>
      );
    case 'caret':
      return (
        <svg {...base}>
          <path className="pen-stroke" pathLength={1} style={penStyle(delay, 0.36)} d="M4 18 L12 6.2 L20 18" />
        </svg>
      );
    case 'strike':
      return (
        <svg {...base}>
          <path className="pen-stroke" pathLength={1} style={penStyle(delay, 0.38)} d="M3 12.9 C 8 11.2 16 10.4 21 11.2" />
          <path className="pen-stroke" pathLength={1} style={penStyle(delay + 100, 0.34)} d="M4.6 17.1 C 9 15.4 15 14.8 19.4 15.2" />
        </svg>
      );
    case 'underline':
      return (
        <svg {...base}>
          <path className="pen-stroke" pathLength={1} style={penStyle(delay, 0.38)} d="M2.5 12.2 Q 6 8.4 9.5 12 T 16.5 12 T 21.5 12" />
        </svg>
      );
    case 'arrow':
      return (
        <svg {...base}>
          <path className="pen-stroke" pathLength={1} style={penStyle(delay, 0.4)} d="M20.5 6.5 C 14 6 7 9 4 16.5" />
          <path className="pen-stroke" pathLength={1} style={penStyle(delay + 120, 0.34)} d="M4 16.5 L10 15.2 M4 16.5 L5.4 10.2" />
        </svg>
      );
    case 'circle':
    default:
      return (
        <svg {...base}>
          <path
            className="pen-stroke"
            pathLength={1}
            style={penStyle(delay, 0.46)}
            d="M9.5 4.6 C 5.4 6.6 3 10.4 3.4 14.2 C 4 18.6 8.6 20.8 13 20.4 C 17.8 20 21 16.8 20.4 12.4 C 19.8 8 16.6 4.8 12.4 4.4 C 11.4 4.4 10.4 4.6 9.6 5"
          />
        </svg>
      );
  }
}

export type PenTextMarkKind = 'circle' | 'underline' | 'strike';

/**
 * 원문 속 이름을 감싸는 타원 · 아래 밑줄 · 가로지르는 취소선.
 * 부모(.pen-marked)가 relative 여야 한다. tilt(deg)로 손이 놓인 각도를 조금씩 흔든다.
 */
export function PenTextMark({ kind, delay = 0, tilt = 0 }: { kind: PenTextMarkKind; delay?: number; tilt?: number }) {
  if (kind === 'underline') {
    return (
      <svg viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true" style={penStyle(delay, 0.36, tilt)}>
        <path
          className="pen-stroke"
          pathLength={1}
          vectorEffect="non-scaling-stroke"
          style={{ ...STROKE, strokeWidth: 2.5 }}
          d="M1.6 6.6 C 17 4, 35 7.8, 54 5.9 C 71 4.2, 86 6.9, 98.4 4.1"
        />
      </svg>
    );
  }
  if (kind === 'strike') {
    return (
      <svg viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true" style={penStyle(delay, 0.38, tilt)}>
        <path
          className="pen-stroke"
          pathLength={1}
          vectorEffect="non-scaling-stroke"
          style={{ ...STROKE, strokeWidth: 2.5 }}
          d="M1.2 7.1 C 22 6.9, 48 5.5, 72 4.7 C 84 4.3, 93 3.7, 98.8 2.7"
        />
      </svg>
    );
  }
  // 동그라미 — 왼쪽 위(9.8, 12.4)에서 시작해 반시계(왼쪽 → 아래 → 오른쪽 → 위)로 한 번에 감고,
  // 시작점을 살짝 지나쳐 아래로 꺾여 내려오며 끝난다.
  return (
    <svg viewBox="0 0 100 44" preserveAspectRatio="none" aria-hidden="true" style={penStyle(delay, 0.56, tilt)}>
      <path
        className="pen-stroke"
        pathLength={1}
        vectorEffect="non-scaling-stroke"
        style={{ ...STROKE, strokeWidth: 2.6 }}
        d="M9.8 12.4 C 5 16.8, 2.7 25.2, 6.3 32 C 11.4 40.6, 33 43.5, 52 42.5 C 74.5 41.3, 95.4 36.2, 97.4 25.4 C 99.4 14.6, 79 4.4, 51 3.7 C 33.5 3.3, 17.2 5.9, 9.6 13.2 C 7.8 15.4, 6.8 18.2, 7.5 21.2"
      />
    </svg>
  );
}

/** 누락된 답변 왼쪽에 위→아래로 긋는 빨간 세로선(누락 바). 부모 li 가 relative 여야 한다. */
export function PenMissingBar({ delay = 0 }: { delay?: number }) {
  return (
    <svg className="pen-bar" viewBox="0 0 8 100" preserveAspectRatio="none" aria-hidden="true">
      <path
        className="pen-stroke"
        pathLength={1}
        vectorEffect="non-scaling-stroke"
        style={{ ...penStyle(delay, 0.48), ...STROKE, strokeWidth: 2.3 }}
        d="M4.4 1.2 C 2.8 28, 5.8 63, 3.4 98.8"
      />
    </svg>
  );
}

/**
 * v7 — 고친 초안 충족 표시: 손그림 빨간 동그라미 안에 체크 한 획.
 * 같은 좌표계(24×24)에서 왼쪽 위 반시계 동그라미(0.44s) → 0.22s 뒤 체크(0.32s)가 그어지며 O 로 바뀐다.
 */
export function PenCircleCheck({ delay = 0, size = 20, tilt = 0 }: { delay?: number; size?: number; tilt?: number }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      aria-hidden="true"
      className="shrink-0 overflow-visible"
      style={{ rotate: `${tilt}deg` }}
    >
      <path
        className="pen-stroke"
        pathLength={1}
        style={{ ...STROKE, ...penStyle(delay, 0.44), strokeWidth: 2 }}
        d="M9.6 3.9 C 5.3 6 2.9 10.2 3.4 14.2 C 4.1 18.9 8.9 21.1 13.4 20.6 C 18.1 20.1 21.4 16.7 20.8 12.2 C 20.1 7.7 16.7 4.4 12.4 4.1 C 11.4 4.1 10.4 4.3 9.6 4.8"
      />
      <path
        className="pen-stroke"
        pathLength={1}
        style={{ ...STROKE, ...penStyle(delay + 220, 0.32), strokeWidth: 2.3 }}
        d="M7.4 12.3 L10.7 15.6 L16.9 8.5"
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
