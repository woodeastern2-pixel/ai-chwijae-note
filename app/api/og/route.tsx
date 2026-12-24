import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { ImageResponse } from 'next/og';
import { DEMO_MANIFEST } from '@/lib/demo';
import { buildNote } from '@/lib/report/buildNote';
import { dotDate, formatScore, pct, weekLabel } from '@/lib/report/format';
import { OG_FONT_FAMILY, ogSerifFontData } from '@/lib/og-font-data';

/**
 * GET /api/og?brand=<브랜드 id 또는 slug>&q=<질문 slug>
 *
 * v7 — 브랜드별 동적 og:image (1200×630).
 * 저장된 2026-52주 스냅샷에서 그 브랜드의 실제 수치(업종 순위·GenRank 점수·4주 언급률·언급한 AI 수)를 읽어
 * 브랜드 이름이 빨간펜 동그라미 안에 들어간 교정지 카드를 그린다. 스냅샷에 없는 브랜드는 일반 카드로 폴백한다.
 *
 * 글꼴: KS X 1001 한글 2,350자 + 라틴·기호를 담은 Noto Serif KR 서브셋(assets/fonts/NotoSerifKR-og-wide.ttf)을
 * 런타임에 읽는다(작업 폴더 기준 · next.config outputFileTracingIncludes 에 포함).
 * 스냅샷 조회는 메모리에 캐시해 같은 카드를 두 번 그리지 않는다.
 */

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const PAPER = '#f7f4ee';
const INK = '#171614';
const SOFT = '#4b4842';
const MUTED = '#6d685f';
const RULE = '#d3cdc2';
const RED = '#b83227';
const TEAL = '#1f4e5f';

const FONT_FAMILY = 'Noto Serif KR OG';

interface BrandCard {
  name: string;
  categoryName: string;
  rank: number | null;
  totalBrands: number | null;
  score: number | null;
  mentions4w: number;
  trials4w: number;
  inclusionRate: number;
  called: number;
  surfaces: number;
  weekStart: string;
  methodologyVersion: string;
  questionText: string | null;
}

let wideFontPromise: Promise<ArrayBuffer | null> | null = null;
const cardCache = new Map<string, BrandCard | null>();

async function loadWideFont(): Promise<ArrayBuffer | null> {
  if (!wideFontPromise) {
    wideFontPromise = readFile(path.join(process.cwd(), 'assets', 'fonts', 'NotoSerifKR-og-wide.ttf'))
      .then((buf) => buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer)
      .catch(() => null);
  }
  return wideFontPromise;
}

async function loadBrandCard(brandKey: string, questionSlug: string | null): Promise<BrandCard | null> {
  const cacheKey = `${brandKey}|${questionSlug ?? ''}`;
  if (cardCache.has(cacheKey)) return cardCache.get(cacheKey) ?? null;

  const demo = DEMO_MANIFEST.brands.find((b) => b.id === brandKey || b.slug === brandKey || b.name === brandKey) ?? null;
  if (!demo) {
    cardCache.set(cacheKey, null);
    return null;
  }
  try {
    const report = await buildNote(demo.id, { preferSeed: true });
    const called = report.ourCells.filter((c) => c.mentions > 0).length;
    const question = questionSlug ? report.questions.find((q) => q.slug === questionSlug)?.text ?? null : null;
    const card: BrandCard = {
      name: report.entity.name,
      categoryName: report.category?.name ?? demo.categoryName,
      rank: report.ourRank,
      totalBrands: report.totalBrands,
      score: report.ourScore,
      mentions4w: report.scoreSummary.mentions_4w ?? 0,
      trials4w: report.scoreSummary.trials_4w ?? 0,
      inclusionRate: report.scoreSummary.inclusion_rate_4w ?? pct(report.scoreSummary.mentions_4w ?? 0, report.scoreSummary.trials_4w ?? 0) / 100,
      called,
      surfaces: report.surfaces.length || 6,
      weekStart: report.weekStart || DEMO_MANIFEST.weekStart,
      methodologyVersion: report.methodologyVersion || DEMO_MANIFEST.methodologyVersion,
      questionText: question,
    };
    cardCache.set(cacheKey, card);
    return card;
  } catch {
    cardCache.set(cacheKey, null);
    return null;
  }
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>
      <div style={{ display: 'flex', fontSize: 17, color: MUTED }}>{label}</div>
      <div style={{ display: 'flex', fontSize: 30, fontWeight: 700, color: INK, lineHeight: 1.1 }}>{value}</div>
    </div>
  );
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const brandKey = (url.searchParams.get('brand') ?? '').trim().slice(0, 120);
  const questionSlug = (url.searchParams.get('q') ?? '').trim().slice(0, 120) || null;
  const card = brandKey ? await loadBrandCard(brandKey, questionSlug) : null;

  const wideFont = await loadWideFont();
  const fonts = wideFont
    ? [
        { name: FONT_FAMILY, data: wideFont, style: 'normal' as const, weight: 600 as const },
        { name: FONT_FAMILY, data: wideFont, style: 'normal' as const, weight: 700 as const },
        { name: FONT_FAMILY, data: wideFont, style: 'normal' as const, weight: 900 as const },
      ]
    : [
        { name: OG_FONT_FAMILY, data: ogSerifFontData(), style: 'normal' as const, weight: 600 as const },
        { name: OG_FONT_FAMILY, data: ogSerifFontData(), style: 'normal' as const, weight: 700 as const },
        { name: OG_FONT_FAMILY, data: ogSerifFontData(), style: 'normal' as const, weight: 900 as const },
      ];
  const family = wideFont ? FONT_FAMILY : OG_FONT_FAMILY;

  const weekStart = card?.weekStart ?? DEMO_MANIFEST.weekStart;
  const methodology = card?.methodologyVersion ?? DEMO_MANIFEST.methodologyVersion;
  const label = weekLabel(weekStart);
  const methodologyLine = `Methodology ${methodology}`;
  const categoryLine = card
    ? `${card.categoryName} ${card.rank ?? '—'}위${card.totalBrands ? ` / ${card.totalBrands}곳` : ''} · 출처: GenRank.com`
    : '';
  const questionLine = card?.questionText
    ? `“${card.questionText.length > 40 ? `${card.questionText.slice(0, 39)}…` : card.questionText}”`
    : null;
  const footerLine = `출처: GenRank.com · ${label} (${dotDate(weekStart)}) · 관찰=API 응답 사실, 초안=가설`;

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
          fontFamily: family,
        }}
      >
        {/* masthead */}
        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', paddingBottom: 16 }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 16 }}>
            <div style={{ fontSize: 64, fontWeight: 900, lineHeight: 1, letterSpacing: -2 }}>AI 취재노트</div>
            <div style={{ fontSize: 23, color: SOFT }}>AI 답변 빨간펜 첨삭기</div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4, fontSize: 20, color: MUTED }}>
            <div>{label}</div>
            <div>{methodologyLine}</div>
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', width: '100%' }}>
          <div style={{ height: 3, backgroundColor: INK, width: '100%' }} />
          <div style={{ height: 5 }} />
          <div style={{ height: 1.5, backgroundColor: INK, width: '100%' }} />
        </div>

        {card ? (
          <div style={{ display: 'flex', flexDirection: 'column', flex: 1, justifyContent: 'center', gap: 16, paddingTop: 18 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ display: 'flex', backgroundColor: RED, color: PAPER, fontSize: 20, fontWeight: 700, padding: '5px 12px' }}>빨간펜 첨삭 리포트</div>
              <div style={{ fontSize: 20, color: MUTED }}>{categoryLine}</div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', fontSize: 72, fontWeight: 900, lineHeight: 1.15, letterSpacing: -1.5 }}>
              <span
                style={{
                  display: 'flex',
                  border: `5px solid ${RED}`,
                  borderRadius: '50%',
                  padding: '4px 22px 10px',
                  marginRight: 12,
                  transform: 'rotate(-1.5deg)',
                }}
              >
                {card.name}
              </span>
              <span style={{ display: 'flex' }}>의 AI 답변</span>
            </div>
            {questionLine ? (
              <div style={{ display: 'flex', fontSize: 30, fontWeight: 600, color: SOFT, lineHeight: 1.3 }}>{questionLine}</div>
            ) : null}
            <div
              style={{
                display: 'flex',
                gap: 36,
                marginTop: 8,
                paddingTop: 18,
                borderTop: `1.5px solid ${RULE}`,
              }}
            >
              <Stat label="GenRank 점수" value={card.score !== null ? formatScore(card.score) : '—'} />
              <Stat
                label="4주 언급률"
                value={`${(card.inclusionRate * 100).toFixed(1)}%`}
              />
              <Stat label="4주 언급" value={`${card.mentions4w}/${card.trials4w}회`} />
              <Stat label="언급한 AI" value={`${card.surfaces}곳 중 ${card.called}곳`} />
            </div>
          </div>
        ) : (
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
              AI 6곳의 실제 답변 → 빨간펜 첨삭 → 고친 초안 → 내 페이지 진단
            </div>
          </div>
        )}

        {/* bottom rule + url */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ height: 1.5, backgroundColor: RULE, width: '100%' }} />
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 21, color: MUTED }}>
            <div style={{ display: 'flex' }}>{footerLine}</div>
            <div style={{ display: 'flex', color: INK }}>ai-chwijae-note.amplify.app</div>
          </div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      fonts,
      headers: { 'Cache-Control': 'public, max-age=3600, s-maxage=86400' },
    },
  );
}
