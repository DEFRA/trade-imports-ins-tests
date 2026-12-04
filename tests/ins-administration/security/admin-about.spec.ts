import { test, expect } from '@fixtures';

test.describe('Security scan (admin, about)', { tag: '@active' }, () => {
  test('routes the about page through the ZAP proxy', async ({ insAdministrationPages }) => {
    await insAdministrationPages.about.open();

    await expect(insAdministrationPages.about.heading).toBeVisible();
  });
});
