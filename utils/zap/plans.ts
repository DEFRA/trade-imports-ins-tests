import fs from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

const pathFromHere = (relativePath: string): string => fileURLToPath(new URL(relativePath, import.meta.url));

export const CONTEXT_PLAN_FILE = 'automation-context.yaml';
export const ACTIVE_PLAN_FILE = 'automation-active.yaml';
export const PLAN_FILES = [CONTEXT_PLAN_FILE, 'automation-passive.yaml', ACTIVE_PLAN_FILE];

export interface PlanContext {
  name: string;
  urls: string[];
  structure?: { dataDrivenNodes?: Array<{ name: string; regex: string }> };
}

export interface PlanJob {
  type: string;
  parameters?: { context?: string; maxScanDurationInMins?: number };
}

interface ZapPlan {
  env?: { contexts?: PlanContext[] };
  jobs?: PlanJob[];
}

async function loadPlan(fileName: string): Promise<ZapPlan> {
  return parse(await fs.readFile(pathFromHere(`../../zap/${fileName}`), 'utf8')) as ZapPlan;
}

export async function planContexts(fileName: string): Promise<PlanContext[]> {
  return (await loadPlan(fileName)).env?.contexts ?? [];
}

export async function planJobs(fileName: string): Promise<PlanJob[]> {
  return (await loadPlan(fileName)).jobs ?? [];
}

/** The cap every activeScan job in the active plan shares; throws when the jobs set no cap, or different ones. */
export async function activeScanCapMins(): Promise<number> {
  const activeScanJobs = (await planJobs(ACTIVE_PLAN_FILE)).filter((job) => job.type === 'activeScan');
  const caps = new Set(activeScanJobs.map((job) => job.parameters?.maxScanDurationInMins));
  const [capMins] = caps;
  if (caps.size !== 1 || typeof capMins !== 'number') {
    throw new Error(`${ACTIVE_PLAN_FILE}'s activeScan jobs must share one numeric maxScanDurationInMins, not ${[...caps].join(', ')}`);
  }
  return capMins;
}
