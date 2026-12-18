import fs from 'node:fs/promises';
import path from 'node:path';

export interface ZapLogCounts {
  errors: number;
  warnings: number;
}

export function countErrorsAndWarnings(zapLog: string): ZapLogCounts {
  const levels = zapLog.split('\n').map((line) => /^\S+ \S+ \[[^\]]*\] (ERROR|WARN) /.exec(line)?.[1]);
  return {
    errors: levels.filter((level) => level === 'ERROR').length,
    warnings: levels.filter((level) => level === 'WARN').length,
  };
}

const ZAP_LOG_FILE = 'zap.log';
const RUN_START_FILE = 'zap-log-run-start';

function isMissingFile(error: unknown): boolean {
  return (error as NodeJS.ErrnoException).code === 'ENOENT';
}

async function fileSize(filePath: string): Promise<number> {
  try {
    return (await fs.stat(filePath)).size;
  } catch (error) {
    if (!isMissingFile(error)) throw error;
    return 0;
  }
}

/** Records how long reportDir's zap.log is now, so readRunLog returns only what ZAP logs after it. */
export async function recordRunLogStart(reportDir: string): Promise<void> {
  const logSize = await fileSize(path.join(reportDir, ZAP_LOG_FILE));
  await fs.writeFile(path.join(reportDir, RUN_START_FILE), String(logSize), 'utf8');
}

async function readRunStart(reportDir: string, logSize: number): Promise<number> {
  try {
    const runStart = Number(await fs.readFile(path.join(reportDir, RUN_START_FILE), 'utf8'));
    return Number.isInteger(runStart) && runStart <= logSize ? runStart : 0;
  } catch (error) {
    if (!isMissingFile(error)) throw error;
    console.info('no recorded zap.log run start, so reading the whole log');
    return 0;
  }
}

/**
 * The part of reportDir's zap.log written since recordRunLogStart: the whole
 * log when no start is recorded, or when the log has shrunk since.
 */
export async function readRunLog(reportDir: string): Promise<string> {
  const log = await fs.readFile(path.join(reportDir, ZAP_LOG_FILE));
  return log.subarray(await readRunStart(reportDir, log.length)).toString('utf8');
}
