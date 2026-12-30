import { test, expect } from '@fixtures';
import { countryCodes } from '@domain/animals/constants/country-codes';
import { ALL_ANSWERS_WITHOUT_DOCUMENT } from '@domain/animals/constants/journey-options';
import { yesNoValues } from '@domain/shared/constants/yes-no-values';

const EDITED_REFERENCE = 'EditedDuringCopy1';

test.describe('Notification copy', () => {
  test('keeps the country of origin, certified-for answer and means of transport of the submitted version, and clears the internal reference, region of origin, unweaned animals and CPH answers', async ({
    animalsSeededJourney,
    animalsNotificationActions,
    animalsPages,
    journeyContext,
  }) => {
    test.slow();
    const COMPLETE_ROWS = ['What are you importing?', 'Main import reason'];
    const TO_DO_ROWS = [
      'Where is this consignment coming from?',
      'Commodity details',
      'Identification details',
      'Additional details',
      'Consignment addresses',
      'Arrival details',
      'Transit countries',
      'Transport details',
      'Upload documents',
    ];
    const sourceReferenceNumber = await animalsSeededJourney.createSubmittedNotification(ALL_ANSWERS_WITHOUT_DOCUMENT);

    await animalsNotificationActions.copyFromNotificationView(sourceReferenceNumber);
    const copiedReferenceNumber = journeyContext.referenceNumber;

    for (const task of COMPLETE_ROWS) {
      await expect(animalsPages.overview.taskStatus(task)).toHaveText('Complete');
    }
    for (const task of TO_DO_ROWS) {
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
    await expect(animalsPages.originOfImport.country.field).toHaveValue(ALL_ANSWERS_WITHOUT_DOCUMENT.countryCode.display);
    await expect(animalsPages.originOfImport.internalReference).toHaveValue('');
    for (const answer of [yesNoValues.yes, yesNoValues.no]) {
      await expect(animalsPages.originOfImport.radioRequiresOriginCode(answer)).not.toBeChecked();
    }

    await animalsPages.additionalDetails.open(copiedReferenceNumber);
    await expect(animalsPages.additionalDetails.certifiedFor('Slaughter')).toBeChecked();
    for (const answer of [yesNoValues.yes, yesNoValues.no]) {
      await expect(animalsPages.additionalDetails.containsUnweanedAnimals(answer)).not.toBeChecked();
    }

    await animalsPages.arrivalDetails.open(copiedReferenceNumber);
    await expect(animalsPages.arrivalDetails.meansOfTransport).toHaveValue(ALL_ANSWERS_WITHOUT_DOCUMENT.meansOfTransport.value);

    await animalsPages.addresses.open(copiedReferenceNumber);
    await expect(animalsPages.addresses.addCph).toBeVisible();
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
    await animalsNotificationActions.changeCountryOfOrigin(countryCodes.eu.belgium.display);

    await animalsNotificationActions.copyNotification(sourceReferenceNumber);
    const copiedReferenceNumber = journeyContext.referenceNumber;

    await animalsPages.originOfImport.open(copiedReferenceNumber);
    await expect(animalsPages.originOfImport.country.field).toHaveValue(ALL_ANSWERS_WITHOUT_DOCUMENT.countryCode.display);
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
