import { test, expect } from '@fixtures';

test.describe('Admin service', () => {
  test.beforeEach(async ({ adminNavigation }) => {
    await adminNavigation.toAdminDashboard();
  });

  test('lands on the admin dashboard', { tag: '@smoke' }, async ({ pages, adminPages }) => {
    await expect(pages.page).toHaveURL(adminPages.dashboard.expectedUrl);
    await expect(adminPages.dashboard.heading).toBeVisible();
  });
});
