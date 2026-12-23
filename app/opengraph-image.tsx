import { ImageResponse } from 'next/og';
import { OG_FONT_FAMILY, ogSerifFontData } from '@/lib/og-font-data';

export const alt = 'AI 취재노트 — AI 6인의 교차취재 편집국';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

const PAPER = '#f7f4ee';
const INK = '#171614';
const SOFT = '#4b4842';
const MUTED = '#6d685f';
const RULE = '#d3cdc2';
const RED = '#b83227';
const TEAL = '#1f4e5f';

/** 1200×630 신문 1면 머리 — 따뜻한 신문 용지 톤 + AI 취재노트 제호 + 「AI 6인의 교차취재 편집국」. */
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
            <div style={{ fontSize: 76, fontWeight: 900, lineHeight: 1, letterSpacing: -2 }}>AI 취재노트</div>
            <div style={{ fontSize: 22, color: SOFT }}>AI 6인의 편집국 데스크</div>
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

        {/* lead headline */}
        <div style={{ display: 'flex', flexDirection: 'column', flex: 1, justifyContent: 'center', gap: 18, paddingTop: 22 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ display: 'flex', backgroundColor: RED, color: PAPER, fontSize: 20, fontWeight: 700, padding: '5px 12px' }}>1면 · 교차취재</div>
            <div style={{ fontSize: 21, color: MUTED }}>매주 일요일 새 에디션 · 출처 GenRank.com</div>
          </div>
          <div style={{ display: 'flex', fontSize: 72, fontWeight: 900, lineHeight: 1.18, letterSpacing: -1.5 }}>AI 6인의 교차취재 편집국</div>
          <div style={{ display: 'flex', fontSize: 34, fontWeight: 600, color: SOFT, lineHeight: 1.35 }}>AI가 우리 가게를 부를 때, 어떤 페이지를 읽었을까?</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, fontSize: 25, color: TEAL, fontWeight: 700 }}>
            <div style={{ display: 'flex', width: 46, height: 4, backgroundColor: TEAL }} />
            <div style={{ display: 'flex' }}>단독 보도 · 진술 불일치 · 취재원 집중 경보 · 주간 마감표</div>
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
