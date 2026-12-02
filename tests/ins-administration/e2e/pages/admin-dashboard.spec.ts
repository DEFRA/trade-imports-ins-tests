import { test, expect } from '@fixtures';

test.describe('Admin service', () => {
  test.beforeEach(async ({ insAdministrationNavigation }) => {
    await insAdministrationNavigation.toAdminDashboard();
  });

  test('lands on the admin dashboard', { tag: '@smoke' }, async ({ pages, insAdministrationPages }) => {
    await expect(pages.page).toHaveURL(insAdministrationPages.dashboard.expectedUrl);
    await expect(insAdministrationPages.dashboard.heading).toBeVisible();
  });

  test('allows navigating to notifications area', async ({ pages, insAdministrationPages }) => {
    await insAdministrationPages.dashboard.btnAnimalNotifications.click();
    await expect(pages.page).toHaveURL(insAdministrationPages.notifications.expectedUrl);
    await expect(insAdministrationPages.notifications.heading).toBeVisible();
  });
});
