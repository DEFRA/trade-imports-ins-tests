import fs from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { createZapClient, runAutomationPlan } from '@utils/zap/client';
import { recordRunLogStart } from '@utils/zap/zap-log';
import { zapContextPlan } from '@config/zap';

const REPORT_DIR = fileURLToPath(new URL('../../zap-report', import.meta.url));

async function main(): Promise<void> {
  await fs.mkdir(REPORT_DIR, { recursive: true });
  await recordRunLogStart(REPORT_DIR);
  const client = createZapClient();
  await client.core.newSession();
  await runAutomationPlan(client, zapContextPlan);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
