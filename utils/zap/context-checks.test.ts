import assert from 'node:assert/strict';
import { once } from 'node:events';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { after, describe, test } from 'node:test';

interface ZapState {
  includeRegexs: Record<string, string[]>;
  messageCounts: Record<string, number>;
  scannedHostsByScan: string[][];
  recordsToScan?: string;
}

let zapState: ZapState;

function zapAnswer(url: URL): unknown {
  const contextName = url.searchParams.get('contextName') ?? '';
  const baseUrl = url.searchParams.get('baseurl');
  switch (url.pathname) {
    case '/JSON/context/view/context/':
      return contextName in zapState.includeRegexs
        ? { context: { includeRegexs: JSON.stringify(zapState.includeRegexs[contextName]) } }
        : undefined;
    case '/JSON/core/view/numberOfMessages/': {
      const allMessages = Object.values(zapState.messageCounts).reduce((total, count) => total + count, 0);
      return { numberOfMessages: String(baseUrl === null ? allMessages : (zapState.messageCounts[baseUrl] ?? 0)) };
    }
    case '/JSON/pscan/view/recordsToScan/':
      return zapState.recordsToScan === undefined ? undefined : { recordsToScan: zapState.recordsToScan };
    case '/JSON/ascan/view/scans/':
      return { scans: zapState.scannedHostsByScan.map((_hosts, id) => ({ id: String(id) })) };
    case '/JSON/ascan/view/scanProgress/':
      return {
        scanProgress: zapState.scannedHostsByScan[Number(url.searchParams.get('scanId'))].flatMap((host) => [host, { HostProcess: [] }]),
      };
    default:
      return undefined;
  }
}

const fakeZap = http.createServer((request, response) => {
  const answer = zapAnswer(new URL(request.url ?? '/', 'http://127.0.0.1'));
  response.statusCode = answer === undefined ? 400 : 200;
  response.end(JSON.stringify(answer ?? { code: 'does_not_exist' }));
});
fakeZap.listen(0, '127.0.0.1');
await once(fakeZap, 'listening');
process.env.ZAP_PORT = String((fakeZap.address() as AddressInfo).port);
after(() => {
  fakeZap.closeAllConnections();
  fakeZap.close();
});

const { createZapClient } = await import('@utils/zap/client');
const { findContextsWithNoTraffic, findUnfinishedPassiveScan, findUnscannedContexts } = await import('@utils/zap/context-checks');

describe('findUnscannedContexts', () => {
  test('passes a context that recorded traffic and that an active scan reached', async () => {
    zapState = {
      includeRegexs: { admin: ['http://localhost:3005.*'] },
      messageCounts: { 'http://localhost:3005': 12 },
      scannedHostsByScan: [[], ['http://localhost:3005']],
    };

    assert.deepEqual(await findUnscannedContexts(createZapClient(), ['admin']), []);
  });

  test('fails a context that recorded no traffic and passes one that was scanned', async () => {
    zapState = {
      includeRegexs: { admin: ['http://localhost:3005.*'], ins: ['http://localhost:3002.*'] },
      messageCounts: { 'http://localhost:3002': 40 },
      scannedHostsByScan: [['http://localhost:3002']],
    };

    assert.deepEqual(await findUnscannedContexts(createZapClient(), ['admin', 'ins']), [
      { check: 'no traffic', detail: 'admin (http://localhost:3005) recorded no traffic, so ZAP had nothing to scan' },
    ]);
  });

  test('fails a context that recorded traffic but that no active scan reached', async () => {
    zapState = {
      includeRegexs: { admin: ['http://localhost:3005.*'] },
      messageCounts: { 'http://localhost:3005': 12 },
      scannedHostsByScan: [[]],
    };

    assert.deepEqual(await findUnscannedContexts(createZapClient(), ['admin']), [
      { check: '0 nodes', detail: 'admin (http://localhost:3005) recorded traffic, but its activeScan job scanned 0 nodes' },
    ]);
  });

  test("refuses a context with an empty URL rather than counting every site's messages", async () => {
    zapState = {
      includeRegexs: { admin: ['.*'] },
      messageCounts: { 'http://localhost:3002': 40 },
      scannedHostsByScan: [['http://localhost:3002']],
    };

    assert.deepEqual(await findUnscannedContexts(createZapClient(), ['admin']), [
      { check: 'no URL', detail: "admin has an empty URL, which would count every site's messages as its own" },
    ]);
  });

  test('returns a ZAP API error as a failure rather than throwing', async () => {
    zapState = { includeRegexs: {}, messageCounts: {}, scannedHostsByScan: [] };

    const [failure, ...otherFailures] = await findUnscannedContexts(createZapClient(), ['admin']);

    assert.deepEqual(otherFailures, []);
    assert.equal(failure.check, 'error');
    assert.match(
      failure.detail,
      /^checking the actively scanned contexts: Error: ZAP API \/JSON\/context\/view\/context\/ returned 400: \{"code":"does_not_exist"\}\n {4}at /,
    );
  });
});

describe('findContextsWithNoTraffic', () => {
  test('fails a context that recorded no traffic and passes one that did', async () => {
    zapState = {
      includeRegexs: { 'address-book': ['http://localhost:8089.*'], 'plants-backend': ['http://localhost:8088.*'] },
      messageCounts: { 'http://localhost:8089': 5 },
      scannedHostsByScan: [],
    };

    assert.deepEqual(await findContextsWithNoTraffic(createZapClient(), ['address-book', 'plants-backend']), [
      { check: 'no traffic', detail: 'plants-backend (http://localhost:8088) recorded no traffic, so ZAP had nothing to scan' },
    ]);
  });

  test("refuses a context with an empty URL rather than counting every site's messages", async () => {
    zapState = { includeRegexs: { admin: ['.*'] }, messageCounts: { 'http://localhost:3002': 40 }, scannedHostsByScan: [] };

    assert.deepEqual(await findContextsWithNoTraffic(createZapClient(), ['admin']), [
      { check: 'no URL', detail: "admin has an empty URL, which would count every site's messages as its own" },
    ]);
  });
});

describe('findUnfinishedPassiveScan', () => {
  test('passes when the passive scanner has no records left to scan', async () => {
    zapState = { includeRegexs: {}, messageCounts: {}, scannedHostsByScan: [], recordsToScan: '0' };

    assert.deepEqual(await findUnfinishedPassiveScan(createZapClient()), []);
  });

  test('fails when the passive scanner still has records to scan', async () => {
    zapState = { includeRegexs: {}, messageCounts: {}, scannedHostsByScan: [], recordsToScan: '12' };

    assert.deepEqual(await findUnfinishedPassiveScan(createZapClient()), [
      { check: 'passive scan unfinished', detail: "ZAP's passive scanner still had 12 records to scan" },
    ]);
  });
});
