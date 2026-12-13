import { test, expect } from '@fixtures';

test.describe('Germinal products notification list', () => {
  test('its start button opens germinal products origin', async ({ germinalProductsJourney, germinalProductsPages }) => {
    await germinalProductsJourney.toNotificationList();

    await germinalProductsPages.dashboard.btnCreateNewNotification.click();

    await expect(germinalProductsPages.originOfImport.heading).toBeVisible();
  });

  test('each list shows its own set notification and not the other set notification started in the same session', async ({
    animalsJourney,
    animalsPages,
    germinalProductsJourney,
    germinalProductsPages,
  }) => {
    const liveReference = await animalsJourney.createNotificationAtOrigin();
    const germinalReference = await germinalProductsJourney.toOriginFromList();

    await germinalProductsPages.dashboard.openAndSearchFor(germinalReference);
    await expect(germinalProductsPages.dashboard.resultsLabel).toHaveText('Showing 1 Result');
    await expect(germinalProductsPages.dashboard.notificationCard(germinalReference)).toHaveCount(1);

    await germinalProductsPages.dashboard.openAndSearchFor(liveReference);
    await expect(germinalProductsPages.dashboard.resultsLabel).toHaveText('No notifications found');

    await animalsPages.dashboard.openAndSearchFor(liveReference);
    await expect(animalsPages.dashboard.resultsLabel).toHaveText('Showing 1 Result');
    await expect(animalsPages.dashboard.notificationCard(liveReference)).toHaveCount(1);

    await animalsPages.dashboard.openAndSearchFor(germinalReference);
    await expect(animalsPages.dashboard.resultsLabel).toHaveText('No notifications found');
  });
});
