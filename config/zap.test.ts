import assert from 'node:assert/strict';
import { beforeEach, describe, test } from 'node:test';
import { resolveZapScope } from '@config/zap';

describe('resolveZapScope', () => {
  beforeEach(() => {
    delete process.env.ZAP_SCOPE;
  });

  test('returns no scope when ZAP_SCOPE is unset', () => {
    assert.equal(resolveZapScope(), undefined);
  });

  test('refuses an unknown domain', () => {
    process.env.ZAP_SCOPE = 'not-a-domain';

    assert.throws(() => resolveZapScope(), { message: /^Unknown ZAP_SCOPE 'not-a-domain'/ });
  });
});
