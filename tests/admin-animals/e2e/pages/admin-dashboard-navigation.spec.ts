import { test, expect } from '@fixtures';

test.describe('Admin service', () => {
  test.beforeEach(async ({ adminNavigation }) => {
    await adminNavigation.toAdminDashboard();
  });

  test('allows navigating to notifications area', async ({ pages, adminPages }) => {
    await adminPages.dashboard.btnAnimalNotifications.click();
    await expect(pages.page).toHaveURL(adminPages.notifications.expectedUrl);
    await expect(adminPages.notifications.heading).toBeVisible();
  });
});
