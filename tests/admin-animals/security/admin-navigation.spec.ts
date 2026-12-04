import { test, expect } from '@fixtures';

test.describe('Security scan (admin)', { tag: '@active' }, () => {
  test('routes admin navigation through the ZAP proxy', async ({ animalsSeededJourney, adminNavigation, adminPages }) => {
    test.slow();
    const referenceNumber = await animalsSeededJourney.createSubmittedNotification();

    await adminNavigation.toAdminDashboard();
    await expect(adminPages.dashboard.heading).toBeVisible();

    await adminNavigation.toAnimalNotifications();
    await expect(adminPages.notifications.heading).toBeVisible();

    await adminNavigation.toOutboxEvents(referenceNumber);
    await expect(adminPages.outboxEvents.heading).toBeVisible();
  });
});
