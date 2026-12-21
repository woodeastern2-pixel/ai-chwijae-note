import manifestJson from '@/data/seed/manifest.json';

export interface DemoBrand {
  id: string;
  slug: string;
  name: string;
  categoryKey: string;
  categoryName: string;
  rank: number | null;
  score: number | null;
  blurb: string;
}

export interface DemoIndustry {
  key: string;
  name: string;
  blurb: string;
}

export interface DemoManifest {
  generatedAt: string;
  weekStart: string;
  methodologyVersion: string;
  brands: DemoBrand[];
  industries: DemoIndustry[];
}

export const DEMO_MANIFEST = manifestJson as DemoManifest;

export function matchingDemoBrands(query: string): DemoBrand[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return DEMO_MANIFEST.brands.filter(
    (b) => b.name.toLowerCase().includes(q) || b.slug.toLowerCase().includes(q),
  );
}
