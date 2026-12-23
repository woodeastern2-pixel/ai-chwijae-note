import type { Metadata, Viewport } from 'next';
import './globals.css';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';

const SITE_URL = 'https://ai-chwijae-note.amplify.app';
const SITE_TITLE = 'AI 취재노트 — AI 6인의 편집국 데스크';
const SITE_DESCRIPTION =
  'AI 6인(ChatGPT·네이버 AI 브리핑·Claude·Gemini·구글 AI 개요·네이버 AI탭)의 답변을 교차취재해, 누가 우리 브랜드를 불렀고 무엇을 근거로 읽었는지, 어디서 진술이 엇갈리는지를 사건 파일로 정리하는 주간 탐사보도 편집국. 단독 보도 질문, 취재원 1곳 집중 경보, 공동 출연, 질문별 1:1 대조, 주간 마감표, 실시간 페이지 AI 가독성 진단까지. 출처: GenRank.com';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_TITLE,
    template: '%s · AI 취재노트',
  },
  description: SITE_DESCRIPTION,
  applicationName: 'AI 취재노트',
  keywords: ['AI 취재노트', 'AI 검색 노출', 'GEO', 'AEO', 'GenRank', 'AI 언급률', '교차취재', 'ChatGPT 추천', '네이버 AI 브리핑'],
  alternates: { canonical: '/' },
  openGraph: {
    title: SITE_TITLE,
    description: 'AI 6인의 교차취재 편집국 — 단독 보도 · 진술 불일치 · 취재원 집중 경보 · 주간 마감표. 출처: GenRank.com',
    type: 'website',
    locale: 'ko_KR',
    siteName: 'AI 취재노트',
    url: '/',
    images: [{ url: '/opengraph-image', width: 1200, height: 630, alt: 'AI 취재노트 — AI 6인의 교차취재 편집국' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: SITE_TITLE,
    description: 'AI 6인의 교차취재 편집국 — 단독 보도 · 진술 불일치 · 취재원 집중 경보 · 주간 마감표. 출처: GenRank.com',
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

/** Applies the stored / system theme before first paint so there is no flash (FOUC). */
const THEME_INIT_SCRIPT = `(function(){try{var k='ai-chwijae-note-theme';var t=localStorage.getItem(k);if(t!=='light'&&t!=='dark'){t=window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';}var r=document.documentElement;r.setAttribute('data-theme',t);r.style.colorScheme=t;var m=document.querySelectorAll('meta[name="theme-color"]');for(var i=0;i<m.length;i++){m[i].setAttribute('content',t==='dark'?'#141311':'#f7f4ee');}}catch(e){document.documentElement.setAttribute('data-theme','light');}})();`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ko" suppressHydrationWarning>
      <head>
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
