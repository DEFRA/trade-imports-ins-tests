import { test, expect } from '@fixtures';
import { timeouts } from '@config/timeouts';

test.describe('Security scan (admin, operator actions)', { tag: '@active' }, () => {
  test('routes the outbox replay and notification delete through the ZAP proxy', async ({
    animalsSeededJourney,
    adminNavigation,
    adminPages,
  }) => {
    test.slow();
    const referenceNumber = await animalsSeededJourney.createAmendNotification();

    await adminNavigation.toOutboxEvents(referenceNumber);
    await expect.poll(() => adminPages.outboxEvents.tableRows.count(), { timeout: timeouts.short }).toBeGreaterThan(0);
    await adminPages.outboxEvents.btnReplay.click();
    await expect(adminPages.outboxEvents.successBanner).toBeVisible();

    await adminPages.notifications.open();
    await adminPages.notifications.inputReferenceNumber.fill(referenceNumber);
    await adminPages.notifications.deleteByReferenceNumber();
    await adminPages.notifications.btnConfirm.click();
    await expect(adminPages.notifications.successBanner).toBeVisible();
  });
});
