import { test, expect } from '@fixtures';
import { SqsClient } from '@adapters/queue/sqs-client';
import { emptyDlq, seedDlqMessage } from '@flows/ins-administration/seed-dlq-message';
import { timeouts } from '@config/timeouts';

test.describe('Security scan (admin, operator actions)', { tag: '@active' }, () => {
  test.describe.configure({ mode: 'serial' });

  let sqs: SqsClient;

  test.beforeAll(() => {
    sqs = new SqsClient();
  });

  test.afterAll(() => {
    sqs.destroy();
  });

  test('routes the admin write actions and the about page through the ZAP proxy', async ({
    animalsSeededJourney,
    insAdministrationNavigation,
    pages,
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

    await emptyDlq(sqs);
    const eventId = await seedDlqMessage(sqs);
    await insAdministrationNavigation.toDlqEvents();
    const seededDlqRow = insAdministrationPages.dlqEvents.rowContainingMessageId(eventId);
    await expect(async () => {
      if (!(await seededDlqRow.isVisible())) {
        await pages.page.reload();
      }
      await expect(seededDlqRow).toBeVisible({ timeout: timeouts.short });
    }).toPass({ timeout: timeouts.medium });

    await insAdministrationPages.dlqEvents.btnDeleteAll.click();
    await insAdministrationPages.dlqEvents.btnConfirmDeleteAll.click();
    await expect(insAdministrationPages.dlqEvents.successBanner).toBeVisible();

    await insAdministrationPages.about.open();
  });
});
