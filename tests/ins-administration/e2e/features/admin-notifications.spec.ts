import { test, expect } from '@fixtures';
import { timeouts } from '@config/timeouts';
import { defaultUser } from '@config/users';
import { MongoDbClient } from '@adapters/db/mongodb-client';
import { ObjectId } from 'mongodb';
import { isComposeEnvironment } from '@utils/playwright/environment';

const DELETE_SUCCESS_MESSAGE = 'Notifications deleted successfully. Redirecting in 3 seconds...';
const DELETE_FAILURE_MESSAGE = 'There was a problem deleting the notifications. Please try again.';
const AUDIT_DATABASE = 'trade-imports-animals-backend';
const AUDIT_COLLECTION = 'audit';
const COMPOSE_ONLY_SKIP_REASON = 'persistence checked only in the docker compose stack';
const OBJECT_ID_PATTERN = /^[a-f0-9]{24}$/i;
const AUDIT_TIMESTAMP_PATTERN = /\b\d{2}\s\d{4}\s\d{2}:\d{2}:\d{2}\b/;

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

      const client = new MongoDbClient();

      try {
        await client.connect();
        const auditCollection = client.collection(AUDIT_DATABASE, AUDIT_COLLECTION);
        const auditRecords = await auditCollection.find({ notificationReferenceNumbers: referenceNumber }).toArray();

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
      } finally {
        await client.close();
      }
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

      const client = new MongoDbClient();

      try {
        await client.connect();
        const auditCollection = client.collection(AUDIT_DATABASE, AUDIT_COLLECTION);
        const auditRecords = await auditCollection.find({ notificationReferenceNumbers: invalidReference }).toArray();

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
      } finally {
        await client.close();
      }
    });
  });
});
