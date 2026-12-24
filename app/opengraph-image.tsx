import { ImageResponse } from 'next/og';
import { OG_FONT_FAMILY, ogSerifFontData } from '@/lib/og-font-data';

export const alt = 'AI 취재노트 — AI 답변 빨간펜 첨삭기';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

const PAPER = '#f7f4ee';
const INK = '#171614';
const SOFT = '#4b4842';
const MUTED = '#6d685f';
const RULE = '#d3cdc2';
const RED = '#b83227';
const TEAL = '#1f4e5f';

/** 1200×630 — 따뜻한 원고지 톤 + 「AI 답변 빨간펜 첨삭기」 + 손그림 빨간펜 동그라미. */
export default async function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          backgroundColor: PAPER,
          color: INK,
          padding: '44px 56px 40px',
          fontFamily: OG_FONT_FAMILY,
        }}
      >
        {/* masthead */}
        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', paddingBottom: 16 }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 16 }}>
            <div style={{ fontSize: 72, fontWeight: 900, lineHeight: 1, letterSpacing: -2 }}>AI 취재노트</div>
            <div style={{ fontSize: 24, color: SOFT }}>AI 답변 빨간펜 첨삭기</div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4, fontSize: 20, color: MUTED }}>
            <div>2026-52호</div>
            <div>GenRank.com 지수 기반</div>
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', width: '100%' }}>
          <div style={{ height: 3, backgroundColor: INK, width: '100%' }} />
          <div style={{ height: 5 }} />
          <div style={{ height: 1.5, backgroundColor: INK, width: '100%' }} />
        </div>

        {/* lead headline with a red-pen circle */}
        <div style={{ display: 'flex', flexDirection: 'column', flex: 1, justifyContent: 'center', gap: 20, paddingTop: 22 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ display: 'flex', backgroundColor: RED, color: PAPER, fontSize: 21, fontWeight: 700, padding: '5px 12px' }}>빨간펜 첨삭기</div>
            <div style={{ fontSize: 21, color: MUTED }}>실제 AI 응답 원문에서만 그어집니다 · 출처 GenRank.com</div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', fontSize: 76, fontWeight: 900, lineHeight: 1.15, letterSpacing: -1.5 }}>
            <span style={{ display: 'flex' }}>AI 답변에 </span>
            <span
              style={{
                display: 'flex',
                border: `5px solid ${RED}`,
                borderRadius: '50%',
                padding: '4px 20px 10px',
                margin: '0 6px',
                transform: 'rotate(-2deg)',
              }}
            >
              빨간펜
            </span>
            <span style={{ display: 'flex' }}>을 대다</span>
          </div>
          <div style={{ display: 'flex', fontSize: 34, fontWeight: 600, color: SOFT, lineHeight: 1.35 }}>
            AI 6곳의 실제 답변 → 빨간펜 첨삭 → 고친 후 초안
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, fontSize: 25, color: TEAL, fontWeight: 700 }}>
            <div style={{ display: 'flex', width: 46, height: 4, backgroundColor: TEAL }} />
            <div style={{ display: 'flex' }}>원본 응답 · 빨간펜 첨삭 · 고친 후 초안 · GenRank 원문</div>
          </div>
        </div>

        {/* bottom rule + url */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ height: 1.5, backgroundColor: RULE, width: '100%' }} />
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 22, color: MUTED }}>
            <div style={{ display: 'flex' }}>교차취재 · 1:1 대조 · 취재원 지도 · 교정지 · 현장검증</div>
            <div style={{ display: 'flex', color: INK }}>ai-chwijae-note.amplify.app</div>
          </div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: OG_FONT_FAMILY, data: ogSerifFontData(), style: 'normal', weight: 600 },
        { name: OG_FONT_FAMILY, data: ogSerifFontData(), style: 'normal', weight: 700 },
        { name: OG_FONT_FAMILY, data: ogSerifFontData(), style: 'normal', weight: 900 },
      ],
    },
  );
}
