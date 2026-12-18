import type { ZapClient } from '@utils/zap/client';
import { failureFromError, type GateFailure } from '@utils/zap/gate-checks';

async function loadContextBaseUrls(client: ZapClient, contextName: string): Promise<string[]> {
  const { context } = await client.context.context({ contextName });
  const includeRegexs = JSON.parse(context.includeRegexs) as string[];
  return includeRegexs.map((includeRegex) => includeRegex.replace(/\.\*$/, ''));
}

export async function countMessages(client: ZapClient, baseUrl: string): Promise<number> {
  const { numberOfMessages } = await client.core.numberOfMessages({ baseurl: baseUrl });
  return Number(numberOfMessages);
}

async function loadActivelyScannedOrigins(client: ZapClient): Promise<string[]> {
  const { scans } = await client.ascan.scans();
  const progresses = await Promise.all(scans.map(({ id }) => client.ascan.scanProgress({ scanId: id })));
  return progresses.flatMap(({ scanProgress }) =>
    scanProgress.filter((entry) => typeof entry === 'string').map((host) => new URL(host).origin),
  );
}

async function checkContextTraffic(client: ZapClient, contextName: string, baseUrls: string[]): Promise<GateFailure[]> {
  if (baseUrls.includes('')) {
    return [{ check: 'no URL', detail: `${contextName} has an empty URL, which would count every site's messages as its own` }];
  }

  const messageCounts = await Promise.all(baseUrls.map((baseUrl) => countMessages(client, baseUrl)));
  if (messageCounts.every((count) => count === 0)) {
    return [{ check: 'no traffic', detail: `${contextName} (${baseUrls.join(', ')}) recorded no traffic, so ZAP had nothing to scan` }];
  }

  return [];
}

async function checkActivelyScannedContext(client: ZapClient, contextName: string, scannedOrigins: string[]): Promise<GateFailure[]> {
  const baseUrls = await loadContextBaseUrls(client, contextName);
  const trafficFailures = await checkContextTraffic(client, contextName, baseUrls);
  if (trafficFailures.length > 0) return trafficFailures;

  if (!baseUrls.some((baseUrl) => scannedOrigins.includes(new URL(baseUrl).origin))) {
    return [
      { check: '0 nodes', detail: `${contextName} (${baseUrls.join(', ')}) recorded traffic, but its activeScan job scanned 0 nodes` },
    ];
  }

  return [];
}

/**
 * Fails each context that recorded no traffic, reading the context's URLs
 * from ZAP itself. Returns a ZAP API error as a failure too, rather than
 * throwing.
 */
export async function findContextsWithNoTraffic(client: ZapClient, contextNames: readonly string[]): Promise<GateFailure[]> {
  try {
    const failures = await Promise.all(
      contextNames.map(async (contextName) => checkContextTraffic(client, contextName, await loadContextBaseUrls(client, contextName))),
    );
    return failures.flat();
  } catch (error) {
    return [failureFromError('checking the contexts recorded traffic', error)];
  }
}

/**
 * Fails each context that recorded no traffic or that its activeScan job did
 * not reach, reading the context's URLs from ZAP itself. Returns a ZAP API
 * error as a failure too, rather than throwing.
 */
export async function findUnscannedContexts(client: ZapClient, contextNames: readonly string[]): Promise<GateFailure[]> {
  try {
    const scannedOrigins = await loadActivelyScannedOrigins(client);
    const failures = await Promise.all(contextNames.map((contextName) => checkActivelyScannedContext(client, contextName, scannedOrigins)));
    return failures.flat();
  } catch (error) {
    return [failureFromError('checking the actively scanned contexts', error)];
  }
}

/**
 * Fails when ZAP's passive scanner still has records to scan. Returns a ZAP
 * API error as a failure too, rather than throwing.
 */
export async function findUnfinishedPassiveScan(client: ZapClient): Promise<GateFailure[]> {
  try {
    const { recordsToScan } = await client.pscan.recordsToScan();
    return recordsToScan === '0'
      ? []
      : [{ check: 'passive scan unfinished', detail: `ZAP's passive scanner still had ${recordsToScan} records to scan` }];
  } catch (error) {
    return [failureFromError("reading the passive scanner's queue", error)];
  }
}
