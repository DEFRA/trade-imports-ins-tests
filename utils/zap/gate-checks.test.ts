import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  describeGateCounts,
  findTruncatedActiveScans,
  runOrRecordFailure,
  summariseSite,
  type GateFailure,
  type ZapAlert,
} from '@utils/zap/gate-checks';

const highAlert: ZapAlert = { pluginid: '90001', riskcode: '3', count: '4' };
const mediumAlert: ZapAlert = { pluginid: '90002', riskcode: '2', count: '7' };

describe('summariseSite', () => {
  test('counts instances by risk and fails once per High alert type', () => {
    const summary = summariseSite({ siteName: 'http://localhost:3000', alerts: [highAlert, mediumAlert] }, 12);

    assert.deepEqual(summary, {
      siteName: 'http://localhost:3000',
      counts: { High: 4, Medium: 7, Low: 0, Informational: 0 },
      failCount: 1,
      messageCount: 12,
    });
  });
});

describe('describeGateCounts', () => {
  test('counts alert types by risk and every other check, naming no alert, site or context', () => {
    const counts = describeGateCounts(
      [
        { siteName: 'http://localhost:3000', alerts: [highAlert, mediumAlert] },
        { siteName: 'http://localhost:3002', alerts: [highAlert] },
      ],
      [{ check: 'no traffic', detail: 'admin (http://localhost:3005) recorded no traffic' }],
    );

    assert.equal(
      counts,
      'High: 2, Medium: 1, Low: 0, Informational: 0, no URL: 0, no traffic: 1, 0 nodes: 0, time cap: 0, passive scan unfinished: 0, error: 0',
    );
  });
});

describe('runOrRecordFailure', () => {
  test("returns the step's result and records nothing when the step succeeds", async () => {
    const failures: GateFailure[] = [];

    assert.equal(await runOrRecordFailure(failures, 'reading the JSON report', () => Promise.resolve('report')), 'report');
    assert.deepEqual(failures, []);
  });

  test('records a throw inside the step as an error failure and returns nothing', async () => {
    const failures: GateFailure[] = [];
    const error = new Error('report missing');

    const result = await runOrRecordFailure(failures, 'reading the JSON report', () => {
      throw error;
    });

    assert.equal(result, undefined);
    assert.deepEqual(failures, [{ check: 'error', detail: `reading the JSON report: ${error.stack}` }]);
  });
});

describe('findTruncatedActiveScans', () => {
  test('flags each activeScan job that finished within 30 seconds of the 60-minute cap or later, and no other job', () => {
    const info = [
      'Job activeScan finished, time taken: 00:59:30',
      'Job activeScan finished, time taken: 01:00:00',
      'Job activeScan finished, time taken: 00:59:29',
      'Job passiveScan-wait finished, time taken: 01:00:00',
    ];

    assert.deepEqual(findTruncatedActiveScans(info, 60), [
      'Job activeScan finished, time taken: 00:59:30',
      'Job activeScan finished, time taken: 01:00:00',
    ]);
  });
});
