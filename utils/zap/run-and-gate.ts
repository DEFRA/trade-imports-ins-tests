import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createZapClient, runAutomationPlan, type ZapClient } from '@utils/zap/client';
import { activeScanCapMins } from '@utils/zap/plans';
import { countMessages, findContextsWithNoTraffic, findUnfinishedPassiveScan, findUnscannedContexts } from '@utils/zap/context-checks';
import {
  describeGateCounts,
  findTruncatedActiveScans,
  runOrRecordFailure,
  summariseSite,
  type GateFailure,
  type SiteAlerts,
  type SiteSummary,
  type ZapAlert,
} from '@utils/zap/gate-checks';
import { escapeHtml, renderFailuresSection } from '@utils/zap/index-html';
import { countErrorsAndWarnings, readRunLog, type ZapLogCounts } from '@utils/zap/zap-log';
import { activelyScannedContexts, resolveZapScope, zapAutomationPlan, zapContexts, zapProfile, type ZapScope } from '@config/zap';

const pathFromHere = (relativePath: string): string => fileURLToPath(new URL(relativePath, import.meta.url));

const REPORT_DIR = pathFromHere('../../zap-report');
const PLAYWRIGHT_REPORT_DIR = pathFromHere('../../playwright-report');
const REPORT_NAME = 'security-scan';
const ZAP_LOG_ARTEFACT = 'zap-log.html';
const JSON_REPORT_ARTEFACT = `${REPORT_NAME}-json.html`;
const GATE_COUNTS_FILE = 'gate-counts.txt';

interface ZapReport {
  site?: Array<{ '@name'?: string; alerts?: ZapAlert[] }>;
}

// ZAP's report can hold several site entries for one host, so each host's
// alerts are grouped by name and kept once per pluginid.
async function loadReportSites(): Promise<SiteAlerts[]> {
  const reportPath = path.join(REPORT_DIR, `${REPORT_NAME}.json`);
  const content = await fs.readFile(reportPath, 'utf8');
  const report = JSON.parse(content) as ZapReport;

  const groups = new Map<string, Map<string, ZapAlert>>();
  for (const site of report.site ?? []) {
    const siteName = site['@name'] ?? 'unknown';
    const group = groups.get(siteName) ?? new Map<string, ZapAlert>();
    groups.set(siteName, group);
    for (const alert of site.alerts ?? []) {
      if (!group.has(alert.pluginid)) group.set(alert.pluginid, alert);
    }
  }

  return [...groups.entries()]
    .map(([siteName, alertMap]) => ({ siteName, alerts: [...alertMap.values()] }))
    .sort((a, b) => a.siteName.localeCompare(b.siteName));
}

async function summariseSites(client: ZapClient, sites: SiteAlerts[]): Promise<SiteSummary[]> {
  return Promise.all(sites.map(async (site) => summariseSite(site, await countMessages(client, site.siteName))));
}

async function wrapAsHtml(title: string, readContent: () => Promise<string>, targetName: string): Promise<void> {
  try {
    const content = await readContent();
    await fs.writeFile(
      path.join(REPORT_DIR, targetName),
      `<!doctype html><meta charset="utf-8"><title>${title}</title><pre>${escapeHtml(content)}</pre>`,
      'utf8',
    );
  } catch (error) {
    console.error(`could not wrap ${title} as HTML`, error);
  }
}

async function readZapLogCounts(): Promise<ZapLogCounts | undefined> {
  try {
    return countErrorsAndWarnings(await readRunLog(REPORT_DIR));
  } catch (error) {
    console.error('could not read zap.log to count its errors and warnings', error);
    return undefined;
  }
}

async function writeIndexHtml(
  summaries: SiteSummary[],
  failures: GateFailure[],
  failed: boolean,
  started: string,
  finished: string,
  specsOutcome: string | undefined,
  scope: ZapScope | undefined,
): Promise<void> {
  const rows = summaries
    .map(
      (s) => `
        <tr>
          <td>${s.siteName}</td>
          <td class="${s.failCount > 0 ? 'fail' : 'pass'}">${s.failCount > 0 ? 'FAIL' : 'pass'}</td>
          <td>${s.messageCount}</td>
          <td>${s.counts.High}</td>
          <td>${s.counts.Medium}</td>
          <td>${s.counts.Low}</td>
          <td>${s.counts.Informational}</td>
        </tr>`,
    )
    .join('');

  const totals = summaries.reduce(
    (acc, s) => ({
      Messages: acc.Messages + s.messageCount,
      High: acc.High + s.counts.High,
      Medium: acc.Medium + s.counts.Medium,
      Low: acc.Low + s.counts.Low,
      Informational: acc.Informational + s.counts.Informational,
    }),
    { Messages: 0, High: 0, Medium: 0, Low: 0, Informational: 0 },
  );

  const failuresSection = renderFailuresSection(failures);

  const partialRunSection =
    specsOutcome && specsOutcome !== 'success'
      ? `<div class="callout fail"><h2 class="fail">Partial run</h2><p>The traffic-generation specs did not all succeed (outcome: ${specsOutcome}) — the findings below reflect whatever traffic ran before that, not full corpus coverage.</p></div>`
      : '';

  const scopedSection = scope
    ? `<div class="callout warn"><h2 class="warn">Scoped scan</h2><p>Scan limited to domain <code>${scope.domain}</code> (ZAP contexts: ${scope.contexts.join(', ')}). Other declared contexts were not driven and were not gated for traffic — not a full-corpus scan.</p></div>`
    : '';

  await wrapAsHtml('zap.log', () => readRunLog(REPORT_DIR), ZAP_LOG_ARTEFACT);
  await wrapAsHtml(`${REPORT_NAME}.json`, () => fs.readFile(path.join(REPORT_DIR, `${REPORT_NAME}.json`), 'utf8'), JSON_REPORT_ARTEFACT);
  const zapLogCounts = await readZapLogCounts();
  const zapLogSummary = zapLogCounts ? `${zapLogCounts.errors} errors, ${zapLogCounts.warnings} warnings` : 'not available';

  try {
    await fs.cp(PLAYWRIGHT_REPORT_DIR, path.join(REPORT_DIR, 'playwright-report'), { recursive: true });
  } catch (error) {
    console.error(`could not copy Playwright's own report from ${PLAYWRIGHT_REPORT_DIR}`, error);
  }

  const profileLabel = scope ? `${zapProfile} (scoped: ${scope.domain})` : zapProfile;

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="color-scheme" content="light dark" />
<title>ZAP security scan — ${failed ? 'FAILED' : 'passed'}</title>
<style>
:root {
  --bg: #ffffff;
  --text: #1a1a1a;
  --border: #ccc;
  --th-bg: #f0f0f0;
  --fail: #b30000;
  --fail-bg: #fdecea;
  --warn: #9a6700;
  --warn-bg: #fff8e5;
  --pass: #007a3d;
}
@media (prefers-color-scheme: dark) {
  :root {
    --bg: #1a1a1a;
    --text: #e0e0e0;
    --border: #444;
    --th-bg: #2a2a2a;
    --fail: #ff6b6b;
    --fail-bg: #3a1f1f;
    --warn: #f0c14b;
    --warn-bg: #3a3018;
    --pass: #4caf80;
  }
}
body {
  font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
  margin: 2rem;
  background: var(--bg);
  color: var(--text);
}
h2 { font-size: 1rem; margin: 2rem 0 0.5rem; }
table { border-collapse: collapse; width: 100%; }
th, td { border: 1px solid var(--border); padding: 0.5rem; text-align: left; }
th { background: var(--th-bg); }
tfoot td { font-weight: bold; border-top: 2px solid var(--border); }
.fail { color: var(--fail); }
.warn { color: var(--warn); }
.pass { color: var(--pass); }
.callout { border: 1px solid var(--fail); background: var(--fail-bg); border-radius: 4px; padding: 0.75rem 1rem; margin: 1rem 0; color: var(--text); }
.callout.warn { border-color: var(--warn); background: var(--warn-bg); }
.callout h2 { margin: 0 0 0.5rem; }
.callout p, .callout ul { margin: 0; }
.callout li { white-space: pre-wrap; }
</style>
</head>
<body>
<h1>ZAP security scan — <span class="${failed ? 'fail' : 'pass'}">${failed ? 'FAILED' : 'passed'}</span></h1>
<p>profile: ${profileLabel}</p>
<p>started: ${started}</p>
<p>finished: ${finished}</p>
<p>zap.log: ${zapLogSummary}</p>
${failuresSection}
${partialRunSection}
${scopedSection}
<h2>Sites</h2>
<table>
<thead>
<tr>
  <th rowspan="2">Site</th>
  <th rowspan="2">Result</th>
  <th>Traffic</th>
  <th colspan="4">Alerts</th>
</tr>
<tr>
  <th>Messages</th>
  <th>High</th>
  <th>Medium</th>
  <th>Low</th>
  <th>Informational</th>
</tr>
</thead>
<tbody>${rows}</tbody>
<tfoot>
<tr>
  <td>Total</td>
  <td>—</td>
  <td>${totals.Messages}</td>
  <td>${totals.High}</td>
  <td>${totals.Medium}</td>
  <td>${totals.Low}</td>
  <td>${totals.Informational}</td>
</tr>
</tfoot>
</table>
<h2>Artefacts</h2>
<table>
<thead><tr><th>File</th><th>Description</th></tr></thead>
<tbody>
<tr><td><a href="${REPORT_NAME}.html">${REPORT_NAME}.html</a></td><td>Full alert detail for every site above, human-readable</td></tr>
<tr><td><a href="${JSON_REPORT_ARTEFACT}">${REPORT_NAME}.json</a></td><td>The same alert detail, machine-readable</td></tr>
<tr><td><a href="playwright-report/index.html">playwright-report</a></td><td>The Playwright run itself — specs, steps, and any screenshots/traces</td></tr>
<tr><td><a href="${ZAP_LOG_ARTEFACT}">zap.log</a></td><td>ZAP's own internal diagnostics, not the alert reports above</td></tr>
</tbody>
</table>
</body>
</html>
`;

  await fs.writeFile(path.join(REPORT_DIR, 'index.html'), html, 'utf8');
}

function contextsInScope(contextNames: readonly string[], scope: ZapScope | undefined): readonly string[] {
  return scope ? contextNames.filter((contextName) => scope.contexts.includes(contextName)) : contextNames;
}

async function main(): Promise<void> {
  const client = createZapClient();
  const scope = resolveZapScope();
  const failures: GateFailure[] = [];

  const progress = await runOrRecordFailure(failures, 'running the scan plan', () => runAutomationPlan(client, zapAutomationPlan));

  const capMins =
    zapProfile === 'active' ? await runOrRecordFailure(failures, 'reading the active scan cap', activeScanCapMins) : undefined;
  const truncatedScans = capMins === undefined ? [] : findTruncatedActiveScans(progress?.info ?? [], capMins);
  if (truncatedScans.length > 0) {
    failures.push({
      check: 'time cap',
      detail: `Active scan hit its ${capMins}-minute cap and was likely cut short before covering everything — raise maxScanDurationInMins on every activeScan job in automation-active.yaml, don't treat this as a clean scan: ${truncatedScans.join('; ')}`,
    });
  }

  if (zapProfile === 'active') {
    failures.push(...(await findUnscannedContexts(client, contextsInScope(activelyScannedContexts, scope))));
  } else {
    failures.push(...(await findContextsWithNoTraffic(client, contextsInScope(zapContexts, scope))));
    failures.push(...(await findUnfinishedPassiveScan(client)));
  }

  const sites = (await runOrRecordFailure(failures, 'reading the JSON report', loadReportSites)) ?? [];
  const summaries = (await runOrRecordFailure(failures, "counting each site's messages", () => summariseSites(client, sites))) ?? [];
  const failingAlertCount = summaries.reduce((total, summary) => total + summary.failCount, 0);
  const failed = failures.length > 0 || failingAlertCount > 0;
  const gateCounts = describeGateCounts(sites, failures);
  await fs.writeFile(path.join(REPORT_DIR, GATE_COUNTS_FILE), `${gateCounts}\n`, 'utf8');

  await writeIndexHtml(
    summaries,
    failures,
    failed,
    progress?.started ?? 'unknown',
    progress?.finished ?? 'unknown',
    process.env.PLAYWRIGHT_OUTCOME,
    scope,
  );

  if (failed) {
    throw new Error(`ZAP security scan failed, see index.html: ${gateCounts}`);
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
