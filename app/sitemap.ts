import type { MetadataRoute } from 'next';
import { DEMO_MANIFEST } from '@/lib/demo';

const SITE_URL = 'https://ai-chwijae-note.amplify.app';

/** 사이트맵 — 홈 1면, 업종 취재지도 3곳, 주간 취재노트(데모 브랜드 4곳). */
export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date(DEMO_MANIFEST.generatedAt);
  const entries: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, lastModified, changeFrequency: 'weekly', priority: 1 },
    ...DEMO_MANIFEST.industries.map((industry) => ({
      url: `${SITE_URL}/industry/${encodeURIComponent(industry.key)}`,
      lastModified,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    })),
    ...DEMO_MANIFEST.brands.map((brand) => ({
      url: `${SITE_URL}/note/${encodeURIComponent(brand.id)}`,
      lastModified,
      changeFrequency: 'weekly' as const,
      priority: 0.7,
    })),
  ];
  return entries;
}
