import http from 'node:http';
import { zapApiKey, zapPort } from '@config/zap';

// `finished` is empty while the plan runs, and a timestamp once it has finished.
export interface ZapPlanProgress {
  planId: number;
  started: string;
  finished: string;
  error: string[];
  warn: string[];
  info: string[];
}

export type ZapClient = {
  automation: {
    runPlan(args: { filepath: string }): Promise<{ planId: string }>;
    planProgress(args: { planid: string }): Promise<ZapPlanProgress>;
  };
  core: {
    // ZAP's API returns counts as strings.
    numberOfMessages(args: { baseurl?: string }): Promise<{ numberOfMessages: string }>;
    newSession(): Promise<{ Result: string }>;
  };
  context: {
    // includeRegexs is a JSON array of regexes, held in a string.
    context(args: { contextName: string }): Promise<{ context: { includeRegexs: string } }>;
  };
  ascan: {
    scans(): Promise<{ scans: Array<{ id: string }> }>;
    // Each host the scan covered, followed by its per-rule progress.
    scanProgress(args: { scanId: string }): Promise<{ scanProgress: Array<string | object> }>;
  };
  pscan: {
    recordsToScan(): Promise<{ recordsToScan: string }>;
  };
};

// Dedicated agent with no proxyEnv so CDP's HTTP_PROXY / --use-env-proxy
// cannot redirect these loopback API calls.
const zapAgent = new http.Agent();

async function zapRequest<T>(port: string, timeoutMs: number, path: string, params: Record<string, string> = {}): Promise<T> {
  const url = new URL(`http://127.0.0.1:${port}/JSON${path}`);
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, value);
  }

  const connectionAttempts = 15;
  const connectionRetryDelayMs = 2_000;
  for (let attempt = 1; ; attempt++) {
    try {
      return await zapGet<T>(url, timeoutMs);
    } catch (err) {
      if (!isConnectionRefused(err) || attempt === connectionAttempts) throw err;
      console.warn(`ZAP API ${url.pathname} refused the connection (attempt ${attempt} of ${connectionAttempts}), retrying`, err);
      await new Promise((resolve) => setTimeout(resolve, connectionRetryDelayMs));
    }
  }
}

function isConnectionRefused(err: unknown): boolean {
  return (err as NodeJS.ErrnoException).code === 'ECONNREFUSED';
}

function zapGet<T>(url: URL, timeoutMs: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const req = http.get(
      url,
      {
        headers: { 'X-ZAP-API-Key': zapApiKey },
        agent: zapAgent,
        signal: AbortSignal.timeout(timeoutMs),
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on('data', (chunk: Buffer) => chunks.push(chunk));
        res.on('end', () => {
          const body = Buffer.concat(chunks).toString('utf8');
          if (res.statusCode !== undefined && res.statusCode >= 400) {
            reject(new Error(`ZAP API ${url.pathname} returned ${res.statusCode}: ${body}`));
            return;
          }
          try {
            resolve(JSON.parse(body) as T);
          } catch (err) {
            reject(err instanceof Error ? err : new Error(String(err)));
          }
        });
      },
    );
    req.on('error', reject);
  });
}

export function createZapClient({
  port = zapPort,
  requestTimeoutMs = 30_000,
}: { port?: string; requestTimeoutMs?: number } = {}): ZapClient {
  const messageCountTimeoutMs = 5 * 60 * 1000;
  const request = <T>(path: string, params?: Record<string, string>, timeoutMs = requestTimeoutMs) =>
    zapRequest<T>(port, timeoutMs, path, params);
  return {
    automation: {
      runPlan: ({ filepath }) => request('/automation/action/runPlan/', { filePath: filepath }),
      planProgress: ({ planid }) => request('/automation/view/planProgress/', { planId: planid }),
    },
    core: {
      numberOfMessages: ({ baseurl } = {}) => request('/core/view/numberOfMessages/', baseurl ? { baseurl } : {}, messageCountTimeoutMs),
      newSession: () => request('/core/action/newSession/'),
    },
    context: {
      context: ({ contextName }) => request('/context/view/context/', { contextName }),
    },
    ascan: {
      scans: () => request('/ascan/view/scans/'),
      scanProgress: ({ scanId }) => request('/ascan/view/scanProgress/', { scanId }),
    },
    pscan: {
      recordsToScan: () => request('/pscan/view/recordsToScan/'),
    },
  };
}

const PLAN_POLL_INTERVAL_MS = 2_000;
// A ceiling on the whole plan, above the sum of every activeScan job's cap.
const PLAN_TIMEOUT_MS = 5 * 60 * 60 * 1000;

/**
 * Runs an Automation Framework plan on the running daemon, so it sees the
 * traffic already recorded, and returns the plan's final progress.
 */
export async function runAutomationPlan(client: ZapClient, planFilePath: string): Promise<ZapPlanProgress> {
  const { planId } = await client.automation.runPlan({ filepath: planFilePath });

  const start = Date.now();
  while (Date.now() - start < PLAN_TIMEOUT_MS) {
    const progress = await client.automation.planProgress({ planid: String(planId) });
    if (progress.finished !== '') {
      if (progress.error.length > 0) {
        throw new Error(`ZAP automation plan finished with errors: ${progress.error.join('; ')}`);
      }
      return progress;
    }
    await new Promise((resolve) => setTimeout(resolve, PLAN_POLL_INTERVAL_MS));
  }
  throw new Error(`ZAP automation plan did not finish within ${PLAN_TIMEOUT_MS}ms`);
}
