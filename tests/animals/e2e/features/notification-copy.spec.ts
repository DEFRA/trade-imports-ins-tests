import { test, expect } from '@fixtures';
import { ALL_ANSWERS_WITHOUT_DOCUMENT } from '@domain/animals/constants/journey-options';

const EDITED_REFERENCE = 'EditedDuringCopy1';

test.describe('Notification copy', () => {
  test('carries the trade answers and clears the shipment answers from the submitted version', async ({
    animalsSeededJourney,
    animalsNotificationActions,
    animalsPages,
    journeyContext,
  }) => {
    test.slow();
    const TRADE_ROWS = [
      'Where is this consignment coming from?',
      'What are you importing?',
      'Main import reason',
      'Additional details',
      'Consignment addresses',
    ];
    const SHIPMENT_ROWS = ['Commodity details', 'Identification details', 'Arrival details', 'Transport details', 'Upload documents'];
    const sourceReferenceNumber = await animalsSeededJourney.createSubmittedNotification(ALL_ANSWERS_WITHOUT_DOCUMENT);

    await animalsNotificationActions.copyFromNotificationView(sourceReferenceNumber);
    const copiedReferenceNumber = journeyContext.referenceNumber;

    for (const task of TRADE_ROWS) {
      await expect(animalsPages.overview.taskStatus(task)).toHaveText('Complete');
    }
    for (const task of SHIPMENT_ROWS) {
      await expect(animalsPages.overview.taskStatus(task)).toHaveText('To do');
    }
    await expect(animalsPages.overview.animalsTotalRegion.locator('> *')).toHaveText([
      '0',
      'Animals',
      'Total number of animals in this consignment',
    ]);
    await expect(animalsPages.overview.packagesTotalRegion.locator('> *')).toHaveText([
      '0',
      'Packages/boxes',
      'Total number of packages in this consignment',
    ]);

    await animalsPages.originOfImport.open(copiedReferenceNumber);
    await expect(animalsPages.originOfImport.internalReference).toHaveValue(ALL_ANSWERS_WITHOUT_DOCUMENT.internalReference);

    await animalsPages.additionalDetails.open(copiedReferenceNumber);
    await expect(animalsPages.additionalDetails.certifiedFor('Slaughter')).toBeChecked();
    await expect(animalsPages.additionalDetails.containsUnweanedAnimals('No')).toBeChecked();
  });

  test('copies the submitted version when an amendment in progress has not been resubmitted', async ({
    animalsSeededJourney,
    animalsNotificationActions,
    animalsPages,
    journeyContext,
  }) => {
    test.slow();
    const sourceReferenceNumber = await animalsSeededJourney.createSubmittedNotification(ALL_ANSWERS_WITHOUT_DOCUMENT);
    await animalsNotificationActions.amendNotification(sourceReferenceNumber);
    await animalsNotificationActions.changeInternalReferenceOnAmendment(sourceReferenceNumber, 'ChangedRef1');

    await animalsNotificationActions.copyNotification(sourceReferenceNumber);
    const copiedReferenceNumber = journeyContext.referenceNumber;

    await animalsPages.originOfImport.open(copiedReferenceNumber);
    await expect(animalsPages.originOfImport.internalReference).toHaveValue(ALL_ANSWERS_WITHOUT_DOCUMENT.internalReference);
  });

  test('refuses a copy pressed on the notification view after the notification changed in another tab, returning to that view with the updated-notification banner', async ({
    animalsSeededJourney,
    animalsNotificationActions,
    pages,
    animalsPages,
  }) => {
    const referenceNumber = await animalsSeededJourney.createDraftAtReviewInUi(animalsPages);

    await animalsSeededJourney.changeOriginToFranceWithInternalReference(referenceNumber, EDITED_REFERENCE);

    await animalsNotificationActions.copyRefusedFromOpenNotificationView();

    await expect(pages.page).toHaveURL(/\/notification-view\?staleAction=1$/);
    await expect(animalsPages.notificationView.staleActionBanner).toBeVisible();
    await expect(pages.page.getByText(EDITED_REFERENCE)).toBeVisible();
    await animalsPages.dashboard.open();
    await animalsPages.dashboard.searchForReference(referenceNumber);
    await expect(animalsPages.dashboard.notificationCards).toHaveCount(1);
  });

  test(
    'refuses a copy pressed on a notification list card after the notification changed in another tab, returning to the list with the updated-notification banner and exactly one card for it',
    { tag: '@compose', lock: '-exclusive-' },
    async ({ animalsSeededJourney, animalsNotificationActions, animalsPages }) => {
      const referenceNumber = await animalsSeededJourney.createDraftNotification();
      await animalsPages.dashboard.open();
      const totalBefore = (await animalsPages.dashboard.getResultsRange())?.total;
      await animalsPages.dashboard.searchForReference(referenceNumber);

      await animalsSeededJourney.changeOriginToFranceWithInternalReference(referenceNumber, EDITED_REFERENCE);

      await animalsNotificationActions.copyRefusedFromListedCard(referenceNumber);

      await expect(animalsPages.dashboard.staleActionBanner).toBeVisible();
      expect((await animalsPages.dashboard.getResultsRange())?.total).toBe(totalBefore);
      await animalsPages.dashboard.searchForReference(referenceNumber);
      await expect(animalsPages.dashboard.notificationCards).toHaveCount(1);
      await expect(animalsPages.dashboard.cardStatusTag(referenceNumber)).toHaveText('Draft');
    },
  );
});
