import { getMethodology, getRuns } from '../genrank/api';
import type { MethodologyResponse, Run } from '../genrank/types';
import { weekLabel } from './format';

export interface EditionInfo {
  weekStart: string | null;
  weekText: string | null;
  methodologyVersion: string | null;
  methodologyEffectiveFrom: string | null;
  next: MethodologyResponse['next'] | null;
  latestRun: Run | null;
  /** True when the numbers came from the bundled weekly snapshot. */
  fromSnapshot: boolean;
}

/** Latest edition + methodology info for headers and the landing page. Never throws. */
export async function getEditionInfo(options: { preferSeed?: boolean } = {}): Promise<EditionInfo> {
  const common = { preferSeed: options.preferSeed };
  const [methodologyRes, runsRes] = await Promise.allSettled([
    getMethodology(common),
    getRuns({ ...common, weeks: 2 }),
  ]);

  const methodology = methodologyRes.status === 'fulfilled' ? methodologyRes.value.data : null;
  const runs = runsRes.status === 'fulfilled' ? runsRes.value.data.runs : [];
  const latestRun = runs[0] ?? null;
  const fromSnapshot =
    (methodologyRes.status === 'fulfilled' && methodologyRes.value.cache.status === 'seed') ||
    (runsRes.status === 'fulfilled' && runsRes.value.cache.status === 'seed');

  const weekStart = latestRun?.week_start ?? methodology?.meta.week_start ?? null;
  return {
    weekStart,
    weekText: weekStart ? weekLabel(weekStart) : null,
    methodologyVersion: methodology?.current.version ?? methodology?.meta.methodology_version ?? null,
    methodologyEffectiveFrom: methodology?.current.effective_from ?? null,
    next: methodology?.next ?? null,
    latestRun,
    fromSnapshot,
  };
}
