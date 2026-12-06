import type { Locator } from '@playwright/test';
import { test as base, expect } from '@fixtures';

export const test = base.extend<{ skipOffLinux: void }>({
  skipOffLinux: [
    // eslint-disable-next-line no-empty-pattern
    async ({}, use, testInfo) => {
      testInfo.skip(process.platform !== 'linux', 'Visual baselines are Linux-only. Update them with npm run test:visual:update:linux.');
      await use();
    },
    { auto: true },
  ],
});

export { expect };

export async function pinText(locator: Locator, text: string): Promise<void> {
  await locator.evaluate((element, pinned) => {
    element.textContent = pinned;
  }, text);
}

export async function pinDateText(locator: Locator): Promise<void> {
  await pinText(locator, '1 November 2026');
}
