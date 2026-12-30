export interface ZapAlert {
  pluginid: string;
  riskcode: string;
  // ZAP's own occurrence count for this alert type — how many pages/
  // requests it was found on, not how many distinct alert types exist.
  count?: string;
}

export interface SiteAlerts {
  siteName: string;
  alerts: ZapAlert[];
}

const RUN_CHECKS = ['no URL', 'no traffic', '0 nodes', 'time cap', 'passive scan unfinished', 'error'] as const;

export type GateCheck = (typeof RUN_CHECKS)[number];

export interface GateFailure {
  check: GateCheck;
  detail: string;
}

export function isFailingAlert(alert: ZapAlert): boolean {
  return Number(alert.riskcode) === 3;
}

function riskLabelOf(alert: ZapAlert): string {
  const riskLabels: Record<string, string> = { '3': 'High', '2': 'Medium', '1': 'Low', '0': 'Informational' };
  return riskLabels[alert.riskcode] ?? 'Informational';
}

export interface SiteSummary {
  siteName: string;
  counts: Record<string, number>;
  failCount: number;
  messageCount: number;
}

export function summariseSite(site: SiteAlerts, messageCount: number): SiteSummary {
  const counts: Record<string, number> = { High: 0, Medium: 0, Low: 0, Informational: 0 };
  let failCount = 0;
  for (const alert of site.alerts) {
    const label = riskLabelOf(alert);
    counts[label] += Number(alert.count ?? 1);
    // One failure per alert type, however many instances it has.
    if (isFailingAlert(alert)) failCount += 1;
  }
  return { siteName: site.siteName, counts, failCount, messageCount };
}

export function failureFromError(step: string, error: unknown): GateFailure {
  return { check: 'error', detail: `${step}: ${error instanceof Error ? (error.stack ?? error.message) : JSON.stringify(error)}` };
}

export async function runOrRecordFailure<T>(failures: GateFailure[], step: string, run: () => Promise<T>): Promise<T | undefined> {
  try {
    return await run();
  } catch (error) {
    failures.push(failureFromError(step, error));
    return undefined;
  }
}

/**
 * Counts alert types by risk and the gate's other failures by check, naming
 * no alert, site or context, so it is safe for a public log.
 */
export function describeGateCounts(sites: SiteAlerts[], failures: GateFailure[]): string {
  const riskLabelsBySeverity = ['High', 'Medium', 'Low', 'Informational'];
  const alerts = sites.flatMap((site) => site.alerts);
  const alertCounts = riskLabelsBySeverity.map((label) => `${label}: ${alerts.filter((alert) => riskLabelOf(alert) === label).length}`);
  const checkCounts = RUN_CHECKS.map((check) => `${check}: ${failures.filter((failure) => failure.check === check).length}`);
  return [...alertCounts, ...checkCounts].join(', ');
}

export function findTruncatedActiveScans(info: string[], capMins: number): string[] {
  const truncationToleranceMins = 0.5;
  const pattern = /^Job activeScan finished, time taken: (\d+):(\d+):(\d+)$/;
  return info.filter((line) => {
    const match = pattern.exec(line);
    if (!match) return false;
    const [, hours, minutes, seconds] = match;
    const totalMins = Number(hours) * 60 + Number(minutes) + Number(seconds) / 60;
    return totalMins >= capMins - truncationToleranceMins;
  });
}
