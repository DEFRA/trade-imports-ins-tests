import { test, expect } from '@fixtures';
import { SqsClient } from '@adapters/queue/sqs-client';
import { NOTIFICATION_DLQ_LOCK, emptyDlq, seedDlqMessage } from '@flows/ins-administration/seed-dlq-message';

test.describe('Security scan (admin, DLQ actions)', { tag: '@active' }, () => {
  test.describe.configure({ lock: NOTIFICATION_DLQ_LOCK });

  let sqs: SqsClient;

  test.beforeAll(() => {
    sqs = new SqsClient();
  });

  test.afterAll(() => {
    sqs.destroy();
  });

  test('routes the DLQ delete all through the ZAP proxy', async ({ insAdministrationNavigation, insAdministrationPages }) => {
    const { dlqEvents } = insAdministrationPages;
    await emptyDlq(sqs);
    const eventId = await seedDlqMessage(sqs);

    await insAdministrationNavigation.toDlqEventsListing(eventId);
    await expect(dlqEvents.rowContainingMessageId(eventId)).toBeVisible();

    await dlqEvents.btnDeleteAll.click();
    await dlqEvents.btnConfirmDeleteAll.click();

    await expect(dlqEvents.successBanner).toBeVisible();
  });
});
