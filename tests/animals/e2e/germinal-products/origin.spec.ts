import { test, expect } from '@fixtures';
import { countryCodes } from '@domain/germinal-products/constants/country-codes';
import { GERMINAL_ORIGIN, GERMINAL_OVERVIEW, germinalAnswers } from '@domain/germinal-products/constants/germinal-products-pages';
import { SET_BASES } from '@page-objects/shared/sets';
import { countryAndSubdivisionNamesWithCountry } from '@resources/reference-data/reference-data';
import { skipUnlessComposeEnvironment } from '@utils/playwright/environment';

const FRANCE = countryCodes.eu.france;

test.describe('Germinal products origin of the import', () => {
  test('asks for the country, whether there is a region of origin code, the code and an internal reference, each with its hint and options', async ({
    germinalProductsJourney,
    germinalProductsPages,
  }) => {
    await germinalProductsJourney.toOriginFromList();
    const origin = germinalProductsPages.originOfImport;

    await expect(origin.mainHeadings).toHaveText([GERMINAL_ORIGIN.heading]);
    await expect(origin.labelsAndLegends).toHaveText([
      GERMINAL_ORIGIN.countryLabel,
      GERMINAL_ORIGIN.regionRequirementLegend,
      'Yes',
      GERMINAL_ORIGIN.regionCodeLabel,
      'No',
      GERMINAL_ORIGIN.internalReferenceLabel,
    ]);
    await expect(origin.hints).toHaveText([
      GERMINAL_ORIGIN.regionRequirementHint,
      GERMINAL_ORIGIN.regionCodeHint,
      GERMINAL_ORIGIN.internalReferenceHint,
    ]);
    await expect(origin.country.field).toHaveAccessibleName(GERMINAL_ORIGIN.countryLabel);
    await expect(origin.country.options.first()).toHaveText(GERMINAL_ORIGIN.countrySelectText);
    await expect(origin.regionRequirementGroup).toHaveAccessibleDescription(GERMINAL_ORIGIN.regionRequirementHint);
    await expect(origin.regionRequirementGroup.getByRole('radio')).toHaveCount(GERMINAL_ORIGIN.regionRequirementOptions.length);
    for (const option of GERMINAL_ORIGIN.regionRequirementOptions) {
      await expect(origin.radioRequiresOriginCode(option)).toBeVisible();
    }
    await expect(origin.internalReference).toHaveAccessibleName(GERMINAL_ORIGIN.internalReferenceLabel);
    await expect(origin.internalReference).toHaveAccessibleDescription(GERMINAL_ORIGIN.internalReferenceHint);

    await origin.radioRequiresOriginCode('Yes').check();

    await expect(origin.regionCode).toHaveAccessibleName(GERMINAL_ORIGIN.regionCodeLabel);
    await expect(origin.regionCode).toHaveAccessibleDescription(GERMINAL_ORIGIN.regionCodeHint);
  });

  test('offers every captured origin country and territory, each territory named with its country', async ({
    germinalProductsJourney,
    germinalProductsPages,
  }) => {
    skipUnlessComposeEnvironment("the list is the stub's MDM fixture, which only the compose stack is sure to serve");
    await germinalProductsJourney.toOriginFromList();

    await expect(germinalProductsPages.originOfImport.country.options).toHaveText([
      GERMINAL_ORIGIN.countrySelectText,
      ...countryAndSubdivisionNamesWithCountry(),
    ]);
  });

  test('refuses a missing country, a missing region of origin code, an over-length region code and an over-length internal reference, naming each in the error summary', async ({
    germinalProductsJourney,
    germinalProductsPages,
  }) => {
    await germinalProductsJourney.toOriginFromList();
    const origin = germinalProductsPages.originOfImport;
    const { errors } = GERMINAL_ORIGIN;

    await origin.saveAndContinue.click();
    await expect(origin.errorSummaryLinks).toHaveText([errors.countryRequired]);

    await origin.country.choose(FRANCE.display);
    await origin.radioRequiresOriginCode('Yes').check();
    await origin.saveAndContinue.click();
    await expect(origin.errorSummaryLinks).toHaveText([errors.regionCodeRequired]);

    await origin.removeRegionCodeMaxlength();
    await origin.regionCode.fill('ABCDEF');
    await origin.saveAndContinue.click();
    await expect(origin.errorSummaryLinks).toHaveText([errors.regionCodeMaxLength]);

    await origin.radioRequiresOriginCode('No').check();
    await origin.internalReference.fill('A'.repeat(59));
    await origin.saveAndContinue.click();
    await expect(origin.errorSummaryLinks).toHaveText([errors.regionCodeMaxLength, errors.internalReferenceMaxLength]);
  });

  test('shows the About the consignment caption', async ({ germinalProductsJourney, germinalProductsPages }) => {
    await germinalProductsJourney.toOriginFromList();

    await expect(germinalProductsPages.originOfImport.caption).toHaveText(GERMINAL_ORIGIN.caption);
  });

  test('saves all four answers against the notification and shows them again on reopening, with the overview marking the task complete', async ({
    germinalProductsJourney,
    germinalProductsPages,
  }) => {
    const referenceNumber = await germinalProductsJourney.toOriginFromList();

    await germinalProductsJourney.answerOrigin({
      countryCode: FRANCE,
      requiresRegionCode: 'Yes',
      regionCode: germinalAnswers.regionCode,
      internalReference: 'GERMINAL-REF-1',
    });
    await germinalProductsPages.originOfImport.heading.waitFor({ state: 'hidden' });
    await germinalProductsPages.originOfImport.open(referenceNumber);

    await expect(germinalProductsPages.originOfImport.country.field).toHaveValue(FRANCE.display);
    await expect(germinalProductsPages.originOfImport.radioRequiresOriginCode('Yes')).toBeChecked();
    await expect(germinalProductsPages.originOfImport.regionCode).toHaveValue(germinalAnswers.regionCode);
    await expect(germinalProductsPages.originOfImport.internalReference).toHaveValue('GERMINAL-REF-1');

    await germinalProductsPages.overview.open(referenceNumber);
    await expect(germinalProductsPages.overview.taskStatus(GERMINAL_OVERVIEW.originTask)).toHaveText('Complete');
  });

  test('Back goes to the germinal list when the notification was started from the list', async ({
    germinalProductsJourney,
    germinalProductsPages,
    pages,
  }) => {
    await germinalProductsJourney.toOriginFromList();

    await germinalProductsPages.originOfImport.linkBack.click();

    await expect(pages.page).toHaveURL(new RegExp(`${SET_BASES.germinalProducts}$`));
    await expect(germinalProductsPages.dashboard.heading).toBeVisible();
  });

  test('Back goes to the INS type question carrying this notification when the notification was started from the start address', async ({
    germinalProductsJourney,
    germinalProductsPages,
    insPages,
    pages,
  }) => {
    const referenceNumber = await germinalProductsJourney.toOriginFromStart();

    await germinalProductsPages.originOfImport.followBackToInsTypeQuestion();

    await expect(insPages.notificationType.heading).toBeVisible();
    const backUrl = new URL(pages.page.url());
    expect(backUrl.searchParams.get('notification-id')).toBe(referenceNumber);
    expect(backUrl.searchParams.get('current-notification-type')).toBe('germinal-products');
  });

  test('Back goes to the overview when origin was opened from the overview, and the saved answers are as they were', async ({
    germinalProductsJourney,
    germinalProductsPages,
  }) => {
    await germinalProductsJourney.toOverview({ countryCode: FRANCE, requiresRegionCode: 'No' });
    await germinalProductsJourney.openOriginFromOverview();

    await germinalProductsPages.originOfImport.linkBack.click();

    await expect(germinalProductsPages.overview.heading).toBeVisible();
    await germinalProductsJourney.openOriginFromOverview();
    await expect(germinalProductsPages.originOfImport.country.field).toHaveValue(FRANCE.display);
  });
});
