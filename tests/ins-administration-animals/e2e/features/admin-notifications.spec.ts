import { test, expect } from '@fixtures';
import { timeouts } from '@config/timeouts';
import { defaultUser } from '@config/users';
import { MongoDbClient } from '@adapters/db/mongodb-client';
import { ObjectId } from 'mongodb';
import { isComposeEnvironment, skipIfCdpEnvironment } from '@utils/playwright/environment';
import {
  expectCancelKeepsEveryNotification,
  expectConfirmDeletesEveryNotification,
  expectConfirmNeedsTheExactWord,
} from '@page-objects/shared/delete-all-checks';

const DELETE_SUCCESS_MESSAGE = 'Notifications deleted successfully. Redirecting in 3 seconds...';
const DELETE_FAILURE_MESSAGE = 'There was a problem deleting the notifications. Please try again.';
const AUDIT_DATABASE = 'trade-imports-animals-backend';
const AUDIT_COLLECTION = 'audit';
const COMPOSE_ONLY_SKIP_REASON = 'persistence checked only in the docker compose stack';
const OBJECT_ID_PATTERN = /^[a-f0-9]{24}$/i;
const AUDIT_TIMESTAMP_PATTERN = /\b\d{2}\s\d{4}\s\d{2}:\d{2}:\d{2}\b/;

const findAuditRecords = async (filter: Record<string, unknown>) => {
  const client = new MongoDbClient();

  try {
    await client.connect();
    return await client.collection(AUDIT_DATABASE, AUDIT_COLLECTION).find(filter).toArray();
  } finally {
    await client.close();
  }
};

test.describe('Notification selection (admin)', () => {
  test(
    'select all ticks every row, shows partly selected when one row is ticked, and unticking it clears every row',
    { tag: '@compose', lock: '-exclusive-' },
    async ({ animalsSeededJourney, insAdministrationNavigation, insAdministrationPages }) => {
      test.slow();
      await animalsSeededJourney.createDraftNotification();
      await animalsSeededJourney.createDraftNotification();
      const { checkBoxSelectAll, rowCheckboxes, tickedRowCheckboxes } = insAdministrationPages.notifications;

      await insAdministrationNavigation.toAnimalNotifications();
      await expect(rowCheckboxes.nth(1)).toBeVisible();
      const rowCount = await rowCheckboxes.count();

      await test.step('ticking select all ticks every row', async () => {
        await checkBoxSelectAll.check();
        await expect(tickedRowCheckboxes).toHaveCount(rowCount);
      });

      await test.step('unticking select all clears every row', async () => {
        await checkBoxSelectAll.uncheck();
        await expect(tickedRowCheckboxes).toHaveCount(0);
      });

      await test.step('ticking one row shows select all as partly selected', async () => {
        await rowCheckboxes.first().check();
        await expect(checkBoxSelectAll).toBeChecked({ indeterminate: true });
      });
    },
  );

  test(
    'deletes the selected notifications by select all and audits them in one record',
    { tag: ['@compose', '@mongodb'], lock: '-exclusive-' },
    async ({ animalsSeededJourney, insAdministrationNavigation, insAdministrationPages }) => {
      skipIfCdpEnvironment('Compose/local only: destructive (deletes the current page of notifications).');
      test.slow();
      await animalsSeededJourney.createDraftNotification('unlocked');
      await animalsSeededJourney.createDraftNotification('unlocked');
      await animalsSeededJourney.createDraftNotification('unlocked');
      await animalsSeededJourney.createDraftNotification('unlocked');
      const { notifications } = insAdministrationPages;

      await insAdministrationNavigation.toAnimalNotifications();
      await expect(notifications.rowCheckboxes.nth(3)).toBeVisible();
      const selectedReferences = await notifications.currentPageReferences();

      await test.step('select all, delete and confirm removes every selected notification', async () => {
        await notifications.checkBoxSelectAll.check();
        await notifications.btnDelete.click();
        await notifications.btnConfirm.click();
        await expect(notifications.successBanner).toContainText(DELETE_SUCCESS_MESSAGE);
        await expect
          .poll(async () => (await notifications.currentPageReferences()).filter((reference) => selectedReferences.includes(reference)), {
            timeout: timeouts.medium,
          })
          .toEqual([]);
      });

      await test.step('writes one successful delete audit record naming every selected notification', async () => {
        const auditRecords = await findAuditRecords({
          action: 'DELETE_NOTIFICATIONS',
          notificationReferenceNumbers: selectedReferences[0],
        });

        expect(auditRecords).toHaveLength(1);
        const [auditRecord] = auditRecords;
        expect(String(auditRecord._id)).toMatch(OBJECT_ID_PATTERN);
        expect(auditRecord.result).toBe('SUCCESS');
        expect(String(auditRecord.timestamp)).toMatch(AUDIT_TIMESTAMP_PATTERN);
        expect(auditRecord.numberOfNotifications).toBe(selectedReferences.length);
        expect(auditRecord.notificationReferenceNumbers).toHaveLength(selectedReferences.length);
        expect(auditRecord.notificationReferenceNumbers).toEqual(expect.arrayContaining(selectedReferences));
        expect(auditRecord.traceId).toBe('test-trace-id');
        expect(auditRecord.userId).toBe(defaultUser.crn);
      });
    },
  );
});

test.describe('Notification delete all (admin)', () => {
  test(
    'delete all needs the typed word, keeps every animal notification when cancelled, and clears them all when confirmed',
    { tag: '@compose', lock: '-exclusive-' },
    async ({ animalsSeededJourney, insAdministrationNavigation, insAdministrationPages }) => {
      skipIfCdpEnvironment('Compose/local only: destructive (deletes every animal notification).');
      test.slow();
      await animalsSeededJourney.createDraftNotification();
      await animalsSeededJourney.createDraftNotification();
      const { notifications } = insAdministrationPages;

      await insAdministrationNavigation.toAnimalNotifications();
      const { deleteAll, successBanner } = notifications;
      const listedCount = await deleteAll.resultsCountText();

      await test.step('confirm is refused until the confirmation word is typed exactly', async () => {
        await deleteAll.openDialog();
        await expectConfirmNeedsTheExactWord(deleteAll);
      });

      await test.step('cancelling leaves every notification listed', async () => {
        await expectCancelKeepsEveryNotification(deleteAll, listedCount);
      });

      await test.step('confirming deletes every notification and says how many', async () => {
        await deleteAll.openDialog();
        await expectConfirmDeletesEveryNotification(deleteAll, successBanner, listedCount);
      });
    },
  );
});

test.describe('Notifications (admin)', { tag: '@mongodb' }, () => {
  test.describe.configure({ mode: 'default' });

  test(
    'finds and deletes a submitted notification by reference number',
    { tag: '@smoke' },
    async ({ animalsSeededJourney, insAdministrationNavigation, insAdministrationPages }) => {
      test.slow();
      const referenceNumber = await animalsSeededJourney.createSubmittedNotification();

      await insAdministrationNavigation.toAnimalNotifications();
      await insAdministrationPages.notifications.openPageShowingNotification(referenceNumber);
      await expect(insAdministrationPages.notifications.tableRowByReference(referenceNumber)).toBeVisible();

      await insAdministrationPages.notifications.inputReferenceNumber.fill(referenceNumber);
      await insAdministrationPages.notifications.deleteByReferenceNumber();
      await insAdministrationPages.notifications.btnConfirm.click();
      await expect(insAdministrationPages.notifications.successBanner).toContainText(DELETE_SUCCESS_MESSAGE);

      await expect
        .poll(async () => insAdministrationPages.notifications.tableRowByReference(referenceNumber).isVisible(), {
          timeout: timeouts.medium,
        })
        .toBe(false);
    },
  );

  test('cancelling checkbox deletion keeps the notification visible', async ({
    animalsSeededJourney,
    insAdministrationNavigation,
    insAdministrationPages,
  }) => {
    test.slow();
    const referenceNumber = await animalsSeededJourney.createSubmittedNotification();

    await insAdministrationNavigation.toAnimalNotifications();
    await insAdministrationPages.notifications.openPageShowingNotification(referenceNumber);
    await insAdministrationPages.notifications.checkboxNotificationByReference(referenceNumber).check();
    await insAdministrationPages.notifications.btnDelete.click();
    await expect(insAdministrationPages.notifications.deleteDialog).toBeVisible();
    await insAdministrationPages.notifications.btnCancel.click();
    await expect(insAdministrationPages.notifications.deleteDialog).toBeHidden();
    await expect(insAdministrationPages.notifications.successBanner).toHaveCount(0);

    await insAdministrationPages.notifications.openPageShowingNotification(referenceNumber);
    await expect(insAdministrationPages.notifications.tableRowByReference(referenceNumber)).toBeVisible();
  });

  test('deletes a notification by checkbox', async ({ animalsSeededJourney, insAdministrationNavigation, insAdministrationPages }) => {
    test.slow();
    const referenceNumber = await animalsSeededJourney.createSubmittedNotification();

    await insAdministrationNavigation.toAnimalNotifications();

    await test.step('delete notification by checkbox', async () => {
      await insAdministrationPages.notifications.openPageShowingNotification(referenceNumber);
      await insAdministrationPages.notifications.checkboxNotificationByReference(referenceNumber).check();
      await insAdministrationPages.notifications.btnDelete.click();
      await insAdministrationPages.notifications.btnConfirm.click();
      await expect(insAdministrationPages.notifications.successBanner).toContainText(DELETE_SUCCESS_MESSAGE);
      await expect
        .poll(async () => insAdministrationPages.notifications.tableRowByReference(referenceNumber).isVisible(), {
          timeout: timeouts.medium,
        })
        .toBe(false);
    });

    await test.step('writes a successful delete audit record for one notification delete', async (step) => {
      step.skip(!isComposeEnvironment(), COMPOSE_ONLY_SKIP_REASON);

      const auditRecords = await findAuditRecords({ notificationReferenceNumbers: referenceNumber });

      expect(auditRecords).toHaveLength(1);
      const [auditRecord] = auditRecords;
      expect(String(auditRecord._id)).toMatch(OBJECT_ID_PATTERN);
      expect(auditRecord.action).toBe('DELETE_NOTIFICATIONS');
      expect(auditRecord.result).toBe('SUCCESS');
      expect(String(auditRecord.timestamp)).toMatch(AUDIT_TIMESTAMP_PATTERN);
      expect(auditRecord.numberOfNotifications).toBe(1);
      expect(auditRecord.notificationReferenceNumbers).toEqual([referenceNumber]);
      expect(auditRecord.traceId).toBe('test-trace-id');
      expect(auditRecord.userId).toBe(defaultUser.crn);
    });
  });

  test('does not allow deleting a notification by invalid reference number', async ({
    insAdministrationNavigation,
    insAdministrationPages,
  }) => {
    test.slow();
    const randomId = new ObjectId().toString();
    const invalidReference = `EXIST.NON.2026.${randomId}`;

    await insAdministrationNavigation.toAnimalNotifications();

    await test.step('attempt delete by invalid reference number shows an error', async () => {
      await insAdministrationPages.notifications.inputReferenceNumber.fill(invalidReference);
      await insAdministrationPages.notifications.deleteByReferenceNumber();
      await insAdministrationPages.notifications.btnConfirm.click();
      await expect(insAdministrationPages.notifications.importantBanner).toContainText(DELETE_FAILURE_MESSAGE);
    });

    await test.step('writes a failed delete audit record for one notification delete', async (step) => {
      step.skip(!isComposeEnvironment(), COMPOSE_ONLY_SKIP_REASON);

      const auditRecords = await findAuditRecords({ notificationReferenceNumbers: invalidReference });

      expect(auditRecords).toHaveLength(1);
      const [auditRecord] = auditRecords;
      expect(String(auditRecord._id)).toMatch(OBJECT_ID_PATTERN);
      expect(auditRecord.action).toBe('DELETE_NOTIFICATIONS');
      expect(auditRecord.result).toBe('FAILURE');
      expect(String(auditRecord.timestamp)).toMatch(AUDIT_TIMESTAMP_PATTERN);
      expect(auditRecord.numberOfNotifications).toBe(1);
      expect(auditRecord.notificationReferenceNumbers).toEqual([invalidReference]);
      expect(auditRecord.traceId).toBe('test-trace-id');
      expect(auditRecord.userId).toBe(defaultUser.crn);
    });
  });
});
