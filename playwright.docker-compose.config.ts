import { defineConfig } from '@playwright/test';
import sharedConfig from './utils/playwright/shared-config';
import { withContainerHostResolver } from './utils/playwright/with-container-host-resolver';
import { applyDomainBaseUrls } from './utils/playwright/domain-base-urls';
import { applyServiceBaseUrls } from './utils/playwright/apply-service-base-urls';
import { withZapProxy } from './utils/playwright/with-zap-proxy';

applyDomainBaseUrls(
  {
    animals: 'http://localhost:3000',
    admin: 'http://localhost:3005',
    'admin-animals': 'http://localhost:3005',
    'admin-animals-dlq': 'http://localhost:3005',
    'admin-plants': 'http://localhost:3005',
    ins: 'http://localhost:3002',
    plants: 'http://localhost:3003',
  },
  'docker-compose',
);

applyServiceBaseUrls({
  MONGODB_URI: process.env.MONGODB_URI ?? 'mongodb://localhost:27017',
  TRADE_IMPORTS_ANIMALS_BACKEND_URL: process.env.TRADE_IMPORTS_ANIMALS_BACKEND_URL ?? 'http://localhost:8085',
  TRADE_IMPORTS_PLANTS_BACKEND_URL: process.env.TRADE_IMPORTS_PLANTS_BACKEND_URL ?? 'http://localhost:8091',
  TRADE_IMPORTS_ADDRESS_BOOK_URL: process.env.TRADE_IMPORTS_ADDRESS_BOOK_URL ?? 'http://localhost:8089',
  TRADE_IMPORTS_REFERENCE_DATA_URL: process.env.TRADE_IMPORTS_REFERENCE_DATA_URL ?? 'http://localhost:8086',
  TRADE_IMPORTS_INS_BACKEND_URL: process.env.TRADE_IMPORTS_INS_BACKEND_URL ?? 'http://localhost:8090',
  TRADE_IMPORTS_ROUTING_PROXY_URL: process.env.TRADE_IMPORTS_ROUTING_PROXY_URL ?? 'http://localhost:3004',
  AWS_SQS_ENDPOINT: process.env.AWS_SQS_ENDPOINT ?? 'http://localhost:4566',
  NOTIFICATION_SQS_DLQ_URL:
    process.env.NOTIFICATION_SQS_DLQ_URL ??
    'http://localhost:4566/000000000000/trade_imports_animals_eu_notifications_gateway-deadletter.fifo',
});

const optInTags = ['@a11y', '@active', '@dynamics', '@idm'];
const leftOutTags = process.env.PROFILE === 'security' ? [...optInTags, '@visual'] : optInTags;

const dockerComposeConfig = {
  ...sharedConfig,
  globalSetup: ['./utils/playwright/stack-owner-guard.ts', sharedConfig.globalSetup].flat(),
  ...(process.env.LEAVE_OUT_OPT_IN_TAGS === 'true' && { grepInvert: new RegExp(leftOutTags.join('|')) }),
};

/**
 * e2e against the workspace docker-compose stack (local dev, CI, and containerised runs).
 * Stops before any test when another workspace clone owns the stack (stack-owner-guard); ALLOW_FOREIGN_STACK=1 skips that check.
 * In-container runs (PLAYWRIGHT_IN_CONTAINER=1) add a Chromium host-resolver rule for OIDC localhost redirects.
 * PROFILE=security or security:active routes traffic through ZAP's proxy.
 * LEAVE_OUT_OPT_IN_TAGS=true leaves out every spec tagged with an opt-in tag, and @visual too under PROFILE=security.
 * See https://playwright.dev/docs/test-configuration.
 */
export default defineConfig(
  withZapProxy(process.env.PLAYWRIGHT_IN_CONTAINER === '1' ? withContainerHostResolver(dockerComposeConfig) : dockerComposeConfig),
);
