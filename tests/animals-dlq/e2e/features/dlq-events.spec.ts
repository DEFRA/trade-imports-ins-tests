import { test, expect } from '@fixtures';
import type { InsAdministrationPages, SharedPages } from '@page-objects';
import { SqsClient } from '@adapters/queue/sqs-client';
import { emptyDlq, seedDlqMessage } from '@flows/ins-administration/seed-dlq-message';
import { timeouts } from '@config/timeouts';

async function reloadUntilSeededRowListed(
  pages: SharedPages,
  insAdministrationPages: InsAdministrationPages,
  eventId: string,
): Promise<void> {
  await expect(async () => {
    await pages.page.reload();
    await expect(insAdministrationPages.dlqEvents.rowContainingMessageId(eventId)).toBeVisible({ timeout: timeouts.short });
  }).toPass({ timeout: timeouts.medium });
}

test.describe('DLQ operator actions', { tag: '@compose' }, () => {
  test.describe.configure({ mode: 'serial' });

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

  test('starts a replay of all DLQ messages from the admin UI', async ({ insAdministrationNavigation, pages, insAdministrationPages }) => {
    const eventId = await seedDlqMessage(sqs);

    await insAdministrationNavigation.toDlqEvents();
    await reloadUntilSeededRowListed(pages, insAdministrationPages, eventId);

    await insAdministrationPages.dlqEvents.btnReplayAll.click();

    await expect(insAdministrationPages.dlqEvents.successBanner).toContainText('Replay-all started');
  });

  test('starts a delete of all DLQ messages from the admin UI', async ({ insAdministrationNavigation, pages, insAdministrationPages }) => {
    const eventId = await seedDlqMessage(sqs);

    await insAdministrationNavigation.toDlqEvents();
    await reloadUntilSeededRowListed(pages, insAdministrationPages, eventId);

    await insAdministrationPages.dlqEvents.btnDeleteAll.click();
    await expect(insAdministrationPages.dlqEvents.deleteAllDialog).toBeVisible();
    await insAdministrationPages.dlqEvents.btnConfirmDeleteAll.click();

    await expect(insAdministrationPages.dlqEvents.successBanner).toContainText('Delete-all started');
  });
});
