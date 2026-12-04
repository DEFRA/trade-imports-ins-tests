import { test, expect } from '@fixtures';
import { SqsClient } from '@adapters/queue/sqs-client';
import { NOTIFICATION_DLQ_LOCK, emptyDlq, seedDlqMessage } from '@flows/ins-administration/seed-dlq-message';
import { timeouts } from '@config/timeouts';

test.describe('DLQ operator actions', { tag: '@compose' }, () => {
  test.describe.configure({ lock: NOTIFICATION_DLQ_LOCK });

  let sqs: SqsClient;

  test.beforeAll(() => {
    sqs = new SqsClient();
  });

  test.beforeEach(async () => {
    await emptyDlq(sqs);
  });

  test.afterAll(() => {
    sqs.destroy();
  });

  test('replay all asks the gateway to replay every listed message and says the replay has started', async ({
    insAdministrationNavigation,
    insAdministrationPages,
  }) => {
    const { dlqEvents } = insAdministrationPages;
    const eventId = await seedDlqMessage(sqs);

    await insAdministrationNavigation.toDlqEventsListing(eventId);
    await expect(dlqEvents.rowContainingMessageId(eventId)).toBeVisible();

    await dlqEvents.btnReplayAll.click();

    await expect(dlqEvents.successBanner).toContainText('Replay-all started');
  });

  test('delete all, once confirmed, starts a delete that empties the dead-letter queue', async ({
    insAdministrationNavigation,
    insAdministrationPages,
  }) => {
    const { dlqEvents } = insAdministrationPages;
    const eventId = await seedDlqMessage(sqs);

    await insAdministrationNavigation.toDlqEventsListing(eventId);
    await expect(dlqEvents.rowContainingMessageId(eventId)).toBeVisible();

    await dlqEvents.btnDeleteAll.click();
    await expect(dlqEvents.deleteAllDialog).toBeVisible();
    await dlqEvents.btnConfirmDeleteAll.click();

    await expect(dlqEvents.successBanner).toContainText('Delete-all started');
    await expect(async () => {
      await dlqEvents.reload();
      await expect(dlqEvents.emptyQueueMessage).toBeVisible({ timeout: timeouts.short });
    }).toPass({ timeout: timeouts.medium });
  });
});
