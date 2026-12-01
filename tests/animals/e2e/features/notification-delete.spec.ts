import { test, expect } from '@fixtures';
import { storedCommodityNames } from '@domain/animals/constants/commodity-names';
import { commodityLines } from '@domain/animals/constants/commodity-lines';
import { MANDATORY_COMMODITY_LINES } from '@domain/animals/constants/journey-commodity-line-answers';
import { countryCodes } from '@domain/animals/constants/country-codes';

test.describe('Notification delete', { tag: '@duplicated-in-frontend' }, () => {
  test('deletes a draft notification', { tag: ['@cross-browser', '@ios'] }, async ({ animalsJourney, animalsPages, journeyContext }) => {
    test.slow();
    await animalsJourney.startNotification();
    const { referenceNumber } = journeyContext;

    await animalsPages.deleteNotification.open(referenceNumber);
    await animalsPages.deleteNotification.heading.waitFor();
    await animalsPages.deleteNotification.confirmDelete.click();
    await expect(animalsPages.dashboard.deletedBanner).toBeVisible();
  });

  test(
    'deletes the notification and removes it from the dashboard',
    { tag: '@smoke' },
    async ({ animalsPages, animalsSeededJourney, animalsNotificationActions }) => {
      const referenceNumber = await animalsSeededJourney.createSubmittedNotification();

      await animalsNotificationActions.deleteNotification(referenceNumber);
      await animalsPages.dashboard.open();
      await animalsPages.dashboard.searchForReference(referenceNumber);
      await expect(animalsPages.dashboard.notificationCards).toHaveCount(0);
    },
  );

  test('the summary identifies the notification, and Back and No, cancel both leave it in place for Yes, delete to remove', async ({
    pages,
    animalsPages,
    animalsSeededJourney,
  }) => {
    const referenceNumber = await animalsSeededJourney.createSubmittedNotification();

    await animalsPages.deleteNotification.open(referenceNumber);

    await expect(animalsPages.deleteNotification.heading).toBeVisible();
    await expect(animalsPages.deleteNotification.summaryRow('Reference number')).toContainText(referenceNumber);
    await expect(animalsPages.deleteNotification.summaryRow('Commodity')).toContainText(
      `${storedCommodityNames[commodityLines.cattle.commodityCode]} (${commodityLines.cattle.latinName})`,
    );
    await expect(animalsPages.deleteNotification.summaryRow('Number')).toContainText(String(MANDATORY_COMMODITY_LINES.cattle.noOfAnimals));
    await expect(animalsPages.deleteNotification.summaryRow('Origin')).toContainText(countryCodes.eu.france.display);
    await expect(animalsPages.deleteNotification.sentence).toBeVisible();
    await expect(animalsPages.deleteNotification.warning).toBeVisible();
    await expect(animalsPages.deleteNotification.linkBack).toHaveAttribute(
      'href',
      animalsPages.notificationView.expectedUrl(referenceNumber),
    );

    await animalsPages.deleteNotification.cancelLink.click();

    await expect(pages.page).toHaveURL(animalsPages.notificationView.expectedUrlPattern(referenceNumber));
    await expect(animalsPages.notificationView.viewHeader.reference).toBeVisible();

    await animalsPages.deleteNotification.open(referenceNumber);
    await animalsPages.deleteNotification.confirmDelete.click();

    await expect(animalsPages.dashboard.deletedBanner).toBeVisible();
    await animalsPages.dashboard.searchForReference(referenceNumber);
    await expect(animalsPages.dashboard.notificationCards).toHaveCount(0);
  });
});
