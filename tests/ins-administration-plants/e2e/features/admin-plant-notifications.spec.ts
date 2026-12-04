import { test, expect } from '@fixtures';
import { timeouts } from '@config/timeouts';
import { skipIfCdpEnvironment } from '@utils/playwright/environment';
import {
  expectCancelKeepsEveryNotification,
  expectConfirmDeletesEveryNotification,
  expectConfirmNeedsTheExactWord,
} from '@page-objects/shared/delete-all-checks';

const DELETE_SUCCESS_MESSAGE = 'Notifications deleted successfully. Redirecting in 3 seconds...';
const DELETE_FAILURE_MESSAGE = 'There was a problem deleting the notifications. Please try again.';

test.describe('Plant notification delete all (admin)', () => {
  test(
    'delete all needs the typed word, keeps every plant notification when cancelled, and clears them all when confirmed',
    { tag: '@compose', lock: '-exclusive-' },
    async ({ plantsNotificationApi, insAdministrationNavigation, insAdministrationPages }) => {
      skipIfCdpEnvironment('Compose/local only: destructive (deletes every plant notification).');
      test.slow();
      await plantsNotificationApi.createNotification();
      await plantsNotificationApi.createNotification();
      const { plantNotifications } = insAdministrationPages;

      await insAdministrationNavigation.toPlantNotifications();
      const { deleteAll, successBanner } = plantNotifications;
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

test.describe('Plant notifications (admin)', () => {
  test.describe.configure({ mode: 'default' });

  test('reaches the plant notifications area from the dashboard', async ({ insAdministrationNavigation, insAdministrationPages }) => {
    await insAdministrationNavigation.toPlantNotifications();

    await expect(insAdministrationPages.plantNotifications.heading).toBeVisible();
  });

  test('lists a seeded plant notification by its reference number', async ({
    plantsNotificationApi,
    insAdministrationNavigation,
    insAdministrationPages,
  }) => {
    test.slow();
    const draft = await plantsNotificationApi.createNotification();

    await insAdministrationNavigation.toPlantNotifications();
    await insAdministrationPages.plantNotifications.openPageShowingNotification(draft.referenceNumber);

    await expect(insAdministrationPages.plantNotifications.tableRowByReference(draft.referenceNumber)).toBeVisible();
  });

  test('deletes a plant notification by checkbox, and it leaves the list', async ({
    plantsNotificationApi,
    insAdministrationNavigation,
    insAdministrationPages,
  }) => {
    test.slow();
    const draft = await plantsNotificationApi.createNotification();

    await insAdministrationNavigation.toPlantNotifications();
    await insAdministrationPages.plantNotifications.openPageShowingNotification(draft.referenceNumber);
    await insAdministrationPages.plantNotifications.checkboxNotificationByReference(draft.referenceNumber).check();
    await insAdministrationPages.plantNotifications.btnDelete.click();
    await insAdministrationPages.plantNotifications.btnConfirm.click();

    await expect(insAdministrationPages.plantNotifications.successBanner).toContainText(DELETE_SUCCESS_MESSAGE);
    await expect
      .poll(async () => insAdministrationPages.plantNotifications.tableRowByReference(draft.referenceNumber).isVisible(), {
        timeout: timeouts.medium,
      })
      .toBe(false);
  });

  test('cancelling the confirmation keeps the plant notification in place', async ({
    plantsNotificationApi,
    insAdministrationNavigation,
    insAdministrationPages,
  }) => {
    test.slow();
    const draft = await plantsNotificationApi.createNotification();

    await insAdministrationNavigation.toPlantNotifications();
    await insAdministrationPages.plantNotifications.openPageShowingNotification(draft.referenceNumber);
    await insAdministrationPages.plantNotifications.checkboxNotificationByReference(draft.referenceNumber).check();
    await insAdministrationPages.plantNotifications.btnDelete.click();
    await expect(insAdministrationPages.plantNotifications.deleteDialog).toBeVisible();
    await insAdministrationPages.plantNotifications.btnCancel.click();

    await expect(insAdministrationPages.plantNotifications.deleteDialog).toBeHidden();
    await insAdministrationPages.plantNotifications.openPageShowingNotification(draft.referenceNumber);
    await expect(insAdministrationPages.plantNotifications.tableRowByReference(draft.referenceNumber)).toBeVisible();
  });

  test('refuses a delete of a plant reference number that does not exist', async ({
    insAdministrationNavigation,
    insAdministrationPages,
  }) => {
    test.slow();

    await insAdministrationNavigation.toPlantNotifications();
    await insAdministrationPages.plantNotifications.inputReferenceNumber.fill('GBN-HRP-26-ZZZZZZ');
    await insAdministrationPages.plantNotifications.deleteByReferenceNumber();
    await insAdministrationPages.plantNotifications.btnConfirm.click();

    await expect(insAdministrationPages.plantNotifications.importantBanner).toContainText(DELETE_FAILURE_MESSAGE);
  });
});
