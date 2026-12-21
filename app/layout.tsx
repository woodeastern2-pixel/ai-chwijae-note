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
    '가게·브랜드 이름을 넣으면 AI 6곳이 우리를 언급한 답변에서 실제로 인용한 출처·페이지·유형을 해부해, 이번 주에 고칠 페이지 3장을 알려 주는 리포트. 출처: GenRank.com 데이터.',
  applicationName: 'AI 취재노트',
  openGraph: {
    title: 'AI 취재노트 — AI가 우리 가게를 부를 때, 어떤 페이지를 읽었을까',
    description: 'AI 추천의 근거(인용 출처)를 해부하는 소상공인용 주간 리포트 · 출처: GenRank.com',
    type: 'website',
    locale: 'ko_KR',
    siteName: 'AI 취재노트',
  },
};

export const viewport: Viewport = {
  themeColor: '#f7f2e7',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ko">
      <body className="min-h-dvh bg-paper text-ink antialiased">
        <div className="flex min-h-dvh flex-col">
          <SiteHeader />
          <main className="flex-1">{children}</main>
          <SiteFooter />
        </div>
      </body>
    </html>
  );
}
