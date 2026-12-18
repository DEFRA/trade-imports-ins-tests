import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { describe, test } from 'node:test';
import { countErrorsAndWarnings, readRunLog, recordRunLogStart } from '@utils/zap/zap-log';

describe('countErrorsAndWarnings', () => {
  test('counts ERROR and WARN log lines and leaves out INFO lines and stack-trace lines', () => {
    const zapLog = [
      '2026-12-18 14:18:14,253 [main ] INFO  DaemonBootstrap - ZAP 2.17.0 started',
      '2026-12-18 14:20:01,001 [ZAP-ActiveScanner-1] ERROR AbstractPlugin - scan failed',
      'java.lang.IndexOutOfBoundsException: Index 2 out of bounds for length 2',
      '\tat java.base/java.util.ArrayList.get(ArrayList.java:427)',
      '2026-12-18 14:20:02,002 [ZAP-ActiveScanner-1] ERROR AbstractPlugin - scan failed',
      '2026-12-18 14:20:03,003 [ZAP-daemon] WARN  ExtensionLoader - add-on missing',
      '',
    ].join('\n');

    assert.deepEqual(countErrorsAndWarnings(zapLog), { errors: 2, warnings: 1 });
  });
});

describe('readRunLog', () => {
  async function reportDirWithLog(t: { after: (fn: () => Promise<void>) => void }, log: string): Promise<string> {
    const reportDir = await fs.mkdtemp(path.join(os.tmpdir(), 'zap-report-'));
    t.after(() => fs.rm(reportDir, { recursive: true, force: true }));
    await fs.writeFile(path.join(reportDir, 'zap.log'), log);
    return reportDir;
  }

  test('returns only what ZAP logged after the run start was recorded', async (t) => {
    const reportDir = await reportDirWithLog(t, 'previous run\n');
    await recordRunLogStart(reportDir);
    await fs.appendFile(path.join(reportDir, 'zap.log'), 'this run\n');

    assert.equal(await readRunLog(reportDir), 'this run\n');
  });

  test('returns the whole log when no run start was recorded', async (t) => {
    const reportDir = await reportDirWithLog(t, 'only run\n');

    assert.equal(await readRunLog(reportDir), 'only run\n');
  });

  test('returns the whole log when it has shrunk since the run start', async (t) => {
    const reportDir = await reportDirWithLog(t, 'a long previous run\n');
    await recordRunLogStart(reportDir);
    await fs.writeFile(path.join(reportDir, 'zap.log'), 'new\n');

    assert.equal(await readRunLog(reportDir), 'new\n');
  });
});
