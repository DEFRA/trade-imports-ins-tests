import { test, expect } from '@fixtures';
import { timeouts } from '@config/timeouts';

test.describe('Security scan (admin, operator actions)', { tag: '@active' }, () => {
  test('routes the outbox replay and notification delete through the ZAP proxy', async ({
    animalsSeededJourney,
    insAdministrationNavigation,
    insAdministrationPages,
  }) => {
    test.slow();
    const referenceNumber = await animalsSeededJourney.createAmendNotification();

    await insAdministrationNavigation.toOutboxEvents(referenceNumber);
    await expect.poll(() => insAdministrationPages.outboxEvents.tableRows.count(), { timeout: timeouts.short }).toBeGreaterThan(0);
    await insAdministrationPages.outboxEvents.btnReplay.click();
    await expect(insAdministrationPages.outboxEvents.successBanner).toBeVisible();

    await insAdministrationPages.notifications.open();
    await insAdministrationPages.notifications.inputReferenceNumber.fill(referenceNumber);
    await insAdministrationPages.notifications.deleteByReferenceNumber();
    await insAdministrationPages.notifications.btnConfirm.click();
    await expect(insAdministrationPages.notifications.successBanner).toBeVisible();
  });
});
