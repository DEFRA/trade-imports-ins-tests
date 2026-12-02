import { test, expect } from '@fixtures';

test.describe('Security scan (admin)', { tag: '@active' }, () => {
  test('routes admin navigation through the ZAP proxy', async ({
    animalsSeededJourney,
    insAdministrationNavigation,
    insAdministrationPages,
  }) => {
    test.slow();
    const referenceNumber = await animalsSeededJourney.createSubmittedNotification();

    await insAdministrationNavigation.toAdminDashboard();
    await expect(insAdministrationPages.dashboard.heading).toBeVisible();

    await insAdministrationNavigation.toAnimalNotifications();
    await expect(insAdministrationPages.notifications.heading).toBeVisible();

    await insAdministrationNavigation.toOutboxEvents(referenceNumber);
    await expect(insAdministrationPages.outboxEvents.heading).toBeVisible();
  });
});
