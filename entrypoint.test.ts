import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, test } from 'node:test';

const ENTRYPOINT = fileURLToPath(new URL('./entrypoint.sh', import.meta.url));

const STUBS: Record<string, string> = {
  npm: `#!/bin/sh
echo "$*" >> "$STUB_LOG"
case "$*" in
  "run test:security"*)
    exit "$STUB_SPECS_EXIT" ;;
  "run _zap_run_and_gate")
    echo "gate PLAYWRIGHT_OUTCOME=$PLAYWRIGHT_OUTCOME" >> "$STUB_LOG"
    echo "gate read zap.log: $(cat zap-report/zap.log)" >> "$STUB_LOG"
    echo '<!doctype html>' > zap-report/index.html
    exit 1 ;;
esac
`,
  'zap.sh': `#!/bin/sh
echo "zap.sh $*" >> "$STUB_LOG"
echo "ZAP started" >> "$HOME/.ZAP/zap.log"
exec sleep 30
`,
  curl: '#!/bin/sh\nexit 0\n',
};

async function writeExecutable(filePath: string, content: string): Promise<void> {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, content, { mode: 0o755 });
}

async function runEntrypoint(env: Record<string, string>): Promise<{ status: number | null; log: string[] }> {
  const workDir = await fs.mkdtemp(path.join(os.tmpdir(), 'entrypoint-'));
  const stubDir = path.join(workDir, 'stubs');
  const stubLog = path.join(workDir, 'stub.log');
  await Promise.all(Object.entries(STUBS).map(([name, content]) => writeExecutable(path.join(stubDir, name), content)));
  await writeExecutable(path.join(workDir, 'bin', 'publish-tests.sh'), '#!/bin/sh\nexit 0\n');
  await fs.writeFile(stubLog, '');

  const { status } = spawnSync('sh', [ENTRYPOINT], {
    cwd: workDir,
    env: {
      PATH: `${stubDir}:${process.env.PATH}`,
      HOME: path.join(workDir, 'home'),
      STUB_LOG: stubLog,
      STUB_SPECS_EXIT: '0',
      ...env,
    },
    encoding: 'utf8',
  });
  const log = (await fs.readFile(stubLog, 'utf8')).split('\n').filter(Boolean);
  await fs.rm(workDir, { recursive: true, force: true });
  return { status, log };
}

describe('entrypoint.sh security profile', () => {
  test("runs the gate after a failing spec run, with PLAYWRIGHT_OUTCOME=failure and ZAP's log in zap-report/zap.log, and exits non-zero", async () => {
    const { status, log } = await runEntrypoint({ PROFILE: 'security', ENVIRONMENT: 'dev', STUB_SPECS_EXIT: '1' });

    assert.ok(log.includes('run test:security'), log.join('\n'));
    assert.ok(log.includes('gate PLAYWRIGHT_OUTCOME=failure'), log.join('\n'));
    assert.ok(log.includes('gate read zap.log: ZAP started'), log.join('\n'));
    assert.notEqual(status, 0);
  });

  test('refuses prod before ZAP, Playwright and the gate start', async () => {
    const { status, log } = await runEntrypoint({ PROFILE: 'security', ENVIRONMENT: 'prod' });

    assert.deepEqual(log, []);
    assert.notEqual(status, 0);
  });
});
