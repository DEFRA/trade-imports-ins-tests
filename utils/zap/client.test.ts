import assert from 'node:assert/strict';
import { once } from 'node:events';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { setTimeout } from 'node:timers/promises';
import { describe, test } from 'node:test';
import { createZapClient } from '@utils/zap/client';

async function listen(server: http.Server, port: number): Promise<string> {
  server.listen(port, '127.0.0.1');
  await once(server, 'listening');
  return String((server.address() as AddressInfo).port);
}

async function close(server: http.Server): Promise<void> {
  server.closeAllConnections();
  server.close();
  await once(server, 'close');
}

describe('createZapClient', () => {
  test('fails a call ZAP never answers once its request timeout has passed, rather than hanging', async (t) => {
    const unansweringZap = http.createServer();
    const port = await listen(unansweringZap, 0);
    t.after(() => close(unansweringZap));
    const started = Date.now();

    await assert.rejects(createZapClient({ port, requestTimeoutMs: 200 }).core.numberOfMessages({}), { name: 'AbortError' });
    const elapsedMs = Date.now() - started;

    assert.ok(elapsedMs >= 200 && elapsedMs < 5_000, `failed after ${elapsedMs}ms`);
  });

  test('retries a refused connection until ZAP is listening', async () => {
    const lateZap = http.createServer((_request, response) => response.end(JSON.stringify({ numberOfMessages: '3' })));
    const port = await listen(lateZap, 0);
    await close(lateZap);
    const listenAfterOneSecond = async () => {
      await setTimeout(1_000);
      await listen(lateZap, Number(port));
    };

    const [messages] = await Promise.allSettled([createZapClient({ port }).core.numberOfMessages({}), listenAfterOneSecond()]);
    await close(lateZap);

    assert.deepEqual(messages, { status: 'fulfilled', value: { numberOfMessages: '3' } });
  });
});
