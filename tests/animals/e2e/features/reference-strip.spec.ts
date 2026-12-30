import { REFERENCE_NUMBER_PATTERN } from '@domain/animals/constants/reference-number-patterns';
import { test, expect } from '@fixtures';

test.describe('Reference strip', { tag: '@duplicated-in-frontend' }, () => {
  test('the Draft tag and GBN-AG reference show from the entry page onwards, and not on the dashboard', async ({
    animalsJourney,
    animalsPages,
  }) => {
    const strip = animalsPages.overview.journeyStrip;

    await animalsPages.dashboard.open();
    await expect(animalsPages.dashboard.heading).toBeVisible();
    await expect(strip).toHaveCount(0);

    await animalsPages.dashboard.btnCreateNewNotification.click();
    await expect(animalsPages.originOfImport.heading).toBeVisible();
    const referenceNumber = animalsPages.originOfImport.referenceNumberFromUrl();
    await expect(strip).toBeVisible();
    await expect(strip.locator('.govuk-tag')).toHaveText('Draft');
    await expect(strip).toContainText(REFERENCE_NUMBER_PATTERN);
    await expect(strip).toContainText(referenceNumber);
    await expect(animalsPages.originOfImport.stripCancelAmend).toHaveCount(0);

    await animalsPages.originOfImport.country.choose('France');
    await animalsPages.originOfImport.radioRequiresOriginCode('No').check();
    await animalsPages.originOfImport.saveAndContinue.click();

    await animalsPages.overview.open(referenceNumber);
    await expect(strip).toBeVisible();
    await expect(strip.locator('.govuk-tag')).toHaveText('Draft');
    await expect(strip).toContainText(REFERENCE_NUMBER_PATTERN);
    await expect(animalsPages.overview.stripCancelAmend).toHaveCount(0);

    await animalsJourney.openOriginFromOverview();
    await expect(strip).toBeVisible();
    await expect(strip).toContainText(REFERENCE_NUMBER_PATTERN);

    await animalsPages.overview.open(referenceNumber);
    await animalsPages.overview.task('What are you importing?').click();
    await expect(animalsPages.commoditySelection.searchBox).toBeVisible();
    await expect(strip).toBeVisible();
    await expect(strip.locator('.govuk-tag')).toHaveText('Draft');
    await expect(strip).toContainText(REFERENCE_NUMBER_PATTERN);
  });
});
