import type { Metadata, Viewport } from 'next';
import './globals.css';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';

export const metadata: Metadata = {
  title: {
    default: 'AI 취재노트 — AI가 우리 가게를 부를 때, 어떤 페이지를 읽었을까',
    template: '%s · AI 취재노트',
  },
  description:
    '가게·브랜드 이름을 넣으면 AI 6곳이 우리를 언급한 답변에서 실제로 인용한 출처·페이지·유형을 해부하고, 1위·경쟁사와 질문별 1:1 승패와 역전 후보 Top 3를 보여 주는 AI 가시성 대시보드. 실제 페이지 URL을 불러와 AI 가독성(메타·JSON-LD·미언급 질문 커버리지)을 실시간 진단하고, 맞춤 JSON-LD+FAQ 보강 Before→After와 바로 쓸 수 있는 AX 초안까지 만듭니다. 출처: GenRank.com 데이터.',
  applicationName: 'AI 취재노트',
  openGraph: {
    title: 'AI 취재노트 — AI가 우리 가게를 부를 때, 어떤 페이지를 읽었을까',
    description: 'AI 추천의 근거(인용 출처)를 해부하는 소상공인용 AI 가시성 대시보드 · 출처: GenRank.com',
    type: 'website',
    locale: 'ko_KR',
    siteName: 'AI 취재노트',
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f8fafc' },
    { media: '(prefers-color-scheme: dark)', color: '#07080c' },
  ],
  width: 'device-width',
  initialScale: 1,
};

/** Applies the stored / system theme before first paint so there is no flash (FOUC). */
const THEME_INIT_SCRIPT = `(function(){try{var k='ai-chwijae-note-theme';var t=localStorage.getItem(k);if(t!=='light'&&t!=='dark'){t=window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';}var r=document.documentElement;r.setAttribute('data-theme',t);r.style.colorScheme=t;var m=document.querySelectorAll('meta[name="theme-color"]');for(var i=0;i<m.length;i++){m[i].setAttribute('content',t==='dark'?'#07080c':'#f8fafc');}}catch(e){document.documentElement.setAttribute('data-theme','light');}})();`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ko" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <link rel="preconnect" href="https://cdn.jsdelivr.net" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* Pretendard Variable — dynamic unicode-range subset (Korean UI/body) */}
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
        {/* Plus Jakarta Sans (Latin display / numerals) + JetBrains Mono (code, mono labels) */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@500;600;700;800&family=JetBrains+Mono:wght@400;500;600;700&display=swap"
        />
      </head>
      <body className="min-h-dvh bg-canvas text-fg antialiased">
        <div className="pointer-events-none fixed inset-0 -z-10 bg-aurora" aria-hidden="true" />
        <div className="pointer-events-none fixed inset-0 -z-10 grid-bg opacity-70 [mask-image:radial-gradient(85%_60%_at_50%_0%,#000_35%,transparent_100%)]" aria-hidden="true" />
        <div className="flex min-h-dvh flex-col">
          <SiteHeader />
          <main className="flex-1">{children}</main>
          <SiteFooter />
        </div>
      </body>
    </html>
  );
}
