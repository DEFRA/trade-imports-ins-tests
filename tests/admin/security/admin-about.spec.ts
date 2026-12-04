import { test, expect } from '@fixtures';

test.describe('Security scan (admin, about)', { tag: '@active' }, () => {
  test('routes the about page through the ZAP proxy', async ({ adminPages }) => {
    await adminPages.about.open();

    await expect(adminPages.about.heading).toBeVisible();
  });
});
