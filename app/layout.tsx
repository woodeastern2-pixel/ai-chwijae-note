import type { Metadata, Viewport } from 'next';
import './globals.css';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';

const SITE_URL = 'https://ai-chwijae-note.amplify.app';
const SITE_TITLE = 'AI 취재노트 — AI 답변 빨간펜 첨삭기';
const SITE_DESCRIPTION =
  'AI 6인(ChatGPT·네이버 AI 브리핑·Claude·Gemini·구글 AI 개요·네이버 AI탭)의 실제 응답 원고를 펼쳐 원본 응답 → 빨간펜 첨삭 → 고친 후 초안까지 한 장에서 보는 AI 답변 빨간펜 첨삭기. AI가 언급한 브랜드와 인용 출처, 빠진 곳·1위가 엇갈린 질문·인용 집중(HHI)을 실제 GenRank.com 응답에서만 첨삭하고 홈페이지 FAQ 문장 초안을 복사·저장합니다. 출처: GenRank.com';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_TITLE,
    template: '%s · AI 취재노트',
  },
  description: SITE_DESCRIPTION,
  applicationName: 'AI 취재노트',
  keywords: ['AI 취재노트', 'AI 답변 빨간펜 첨삭기', 'AI 검색 노출', 'GEO', 'AEO', 'GenRank', 'AI 언급률', '교차취재', 'ChatGPT 추천', '네이버 AI 브리핑'],
  alternates: { canonical: '/' },
  openGraph: {
    title: SITE_TITLE,
    description: 'AI 6인의 실제 응답 원고에 빨간펜 첨삭 — 원본 응답 · 빨간펜 첨삭 · 고친 후 초안. 출처: GenRank.com',
    type: 'website',
    locale: 'ko_KR',
    siteName: 'AI 취재노트',
    url: '/',
    images: [{ url: '/opengraph-image', width: 1200, height: 630, alt: 'AI 취재노트 — AI 답변 빨간펜 첨삭기' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: SITE_TITLE,
    description: 'AI 6인의 실제 응답 원고에 빨간펜 첨삭 — 원본 응답 · 빨간펜 첨삭 · 고친 후 초안. 출처: GenRank.com',
    images: ['/opengraph-image'],
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f7f4ee' },
    { media: '(prefers-color-scheme: dark)', color: '#141311' },
  ],
  width: 'device-width',
  initialScale: 1,
};

/** JSON-LD 구조화 데이터 — v7: WebApplication + SoftwareApplication */
const JSON_LD = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebApplication',
      '@id': `${SITE_URL}/#webapp`,
      name: 'AI 취재노트',
      alternateName: 'AI 답변 빨간펜 첨삭기',
      url: `${SITE_URL}/`,
      description: SITE_DESCRIPTION,
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Web',
      inLanguage: 'ko',
      isAccessibleForFree: true,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'KRW' },
      creator: { '@type': 'Person', name: '한정환' },
      about: { '@type': 'Organization', name: 'GenRank.com', url: 'https://www.genrank.com/ko-kr' },
      sameAs: ['https://github.com/woodeastern2-pixel/ai-chwijae-note'],
    },
    {
      '@type': 'SoftwareApplication',
      '@id': `${SITE_URL}/#software`,
      name: 'AI 취재노트 — AI 답변 빨간펜 첨삭기',
      url: `${SITE_URL}/`,
      description: SITE_DESCRIPTION,
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Web',
      inLanguage: 'ko',
      softwareVersion: '7.0',
      isAccessibleForFree: true,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'KRW' },
      featureList: [
        'AI 6곳 실제 응답 원문 빨간펜 첨삭',
        '고친 초안 실시간 빨간펜 재첨삭(X→O)',
        'AI 일관성 지수·출처 쟁탈전·주간 변화폭 파생 지표',
        '실시간 URL AI 가독성 진단(/api/audit)',
        '주간 캘린더 리마인더(.ics)·교정 리포트(.md)·공유 URL',
      ],
    },
  ],
};

/** Applies the stored / system theme before first paint so there is no flash (FOUC). */
const THEME_INIT_SCRIPT = `(function(){try{var k='ai-chwijae-note-theme';var t=localStorage.getItem(k);if(t!=='light'&&t!=='dark'){t=window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';}var r=document.documentElement;r.setAttribute('data-theme',t);r.style.colorScheme=t;var m=document.querySelectorAll('meta[name="theme-color"]');for(var i=0;i<m.length;i++){m[i].setAttribute('content',t==='dark'?'#141311':'#f7f4ee');}}catch(e){document.documentElement.setAttribute('data-theme','light');}})();`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ko" suppressHydrationWarning>
      <head>
        <script
          type="application/ld+json"
          // JSON.stringify 결과만 넣는다 — 사용자 입력은 들어가지 않는다.
          dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }}
        />
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <link rel="preconnect" href="https://cdn.jsdelivr.net" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* Pretendard Variable — dynamic unicode-range subset (Korean body) */}
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
        {/* Noto Serif KR (headlines / article titles) + JetBrains Mono (issue numbers, figures, evidence ids) */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Noto+Serif+KR:wght@500;600;700;900&family=JetBrains+Mono:wght@400;500;600;700&display=swap"
        />
      </head>
      <body className="min-h-dvh bg-canvas text-fg antialiased">
        <div className="flex min-h-dvh flex-col">
          <SiteHeader />
          <main className="flex-1">{children}</main>
          <SiteFooter />
        </div>
      </body>
    </html>
  );
}
