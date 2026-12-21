/**
 * Prefetch the weekly snapshot used by the one-click demo buttons.
 *
 *   GENRANK_API_KEY=grk_… npm run prefetch:seed
 *
 * - Clears ./.cache/genrank and warms it through the same endpoint functions the app uses.
 * - Copies every cached response into data/seed/responses/<hash>.json (read-only seed layer).
 * - Rewrites data/seed/manifest.json with the demo brands/industries that were captured.
 *
 * The seed files contain only GenRank.com API responses — never the API key.
 */
import { promises as fs } from 'node:fs';
import path from 'node:path';
import manifestJson from '../data/seed/manifest.json';
import { getCategories, getMethodology, getRuns } from '../lib/genrank/api';
import { cacheDir, seedDir } from '../lib/genrank/cache';
import { buildNote } from '../lib/report/buildNote';
import { buildIndustry } from '../lib/report/buildIndustry';
import { weekLabel } from '../lib/report/format';

interface ManifestBrand {
  id: string;
  slug: string;
  name: string;
  categoryKey: string;
  categoryName: string;
  rank: number | null;
  score: number | null;
  blurb: string;
}

const repoRoot = process.cwd();
const manifestPath = path.join(repoRoot, 'data', 'seed', 'manifest.json');

async function main() {
  const apiKey = process.env.GENRANK_API_KEY;
  if (!apiKey) {
    console.error('GENRANK_API_KEY is required for prefetch:seed');
    process.exit(1);
  }

  // Fresh cache so the seed only carries what the demo actually needs.
  await fs.rm(cacheDir(), { recursive: true, force: true });

  const [categoriesRes, methodologyRes, runsRes] = await Promise.all([
    getCategories(),
    getMethodology(),
    getRuns({ weeks: 2 }),
  ]);
  const weekStart = runsRes.data.runs[0]?.week_start ?? methodologyRes.data.meta.week_start ?? '';
  const methodologyVersion = methodologyRes.data.current.version;
  console.log(`edition ${weekLabel(weekStart)} (${weekStart}) · methodology ${methodologyVersion} · categories ${categoriesRes.data.total}`);

  const brands: ManifestBrand[] = [];
  for (const brand of manifestJson.brands as ManifestBrand[]) {
    const note = await buildNote(brand.id);
    if (!note.category) throw new Error(`no leaf category for ${brand.name}`);
    if (note.warnings.length > 0) console.warn(`  warnings for ${brand.name}: ${note.warnings.join(' | ')}`);
    brands.push({
      id: note.entity.id,
      slug: note.entity.slug,
      name: note.entity.name,
      categoryKey: note.category.key,
      categoryName: note.category.name,
      rank: note.ourRank,
      score: note.ourScore === null ? null : Number(note.ourScore.toFixed(1)),
      blurb: note.ourRank !== null ? `${note.category.name} ${note.ourRank}위` : note.category.name,
    });
    console.log(
      `brand ${brand.name}: category=${note.category.key} rank=${note.ourRank} actions=[${note.actions.map((a) => a.id).join(', ')}] questions=${note.questionResults.length} citations=${note.citations ? 'ok' : 'no'} freshness=${note.freshness.kind}`,
    );
  }

  const industries: { key: string; name: string; blurb: string }[] = [];
  for (const industry of manifestJson.industries) {
    const report = await buildIndustry(industry.key);
    if (report.warnings.length > 0) console.warn(`  warnings for industry ${industry.name}: ${report.warnings.join(' | ')}`);
    industries.push({
      key: report.key,
      name: report.name,
      blurb: `브랜드 ${report.totalBrands.toLocaleString('ko-KR')}곳 · 질문 ${report.questionCount}개`,
    });
    console.log(`industry ${report.name} (${report.key}): brands=${report.totalBrands} questions=${report.questionCount} top=${report.topQuestionResult?.slug ?? 'none'}`);
  }

  // Copy every cached response into the seed layer.
  const seedResponses = seedDir();
  await fs.rm(seedResponses, { recursive: true, force: true });
  await fs.mkdir(seedResponses, { recursive: true });

  const files = (await fs.readdir(cacheDir())).filter((name) => name.endsWith('.json'));
  let bytes = 0;
  for (const file of files) {
    const raw = await fs.readFile(path.join(cacheDir(), file), 'utf8');
    if (raw.includes(apiKey)) throw new Error(`refusing to seed: ${file} contains the API key`);
    const record = JSON.parse(raw) as { storedAt?: number; source?: string };
    record.source = 'seed';
    const out = JSON.stringify(record);
    await fs.writeFile(path.join(seedResponses, file), out);
    bytes += Buffer.byteLength(out);
  }

  const manifest = {
    generatedAt: new Date().toISOString(),
    weekStart,
    methodologyVersion,
    brands,
    industries,
  };
  await fs.writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
  console.log(`seed written: ${files.length} responses, ${(bytes / 1024).toFixed(0)} KB -> data/seed/responses`);
  console.log('manifest updated: data/seed/manifest.json');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
