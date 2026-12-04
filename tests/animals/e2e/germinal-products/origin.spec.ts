import { type Page } from '@playwright/test';
import { test, expect } from '@fixtures';
import { countryCodes } from '@domain/animals/constants/country-codes';
import { DEFAULT_REGION_CODE } from '@domain/animals/constants/origin-page';
import { ORIGIN_TASK } from '@domain/animals/constants/overview-tasks';
import { SET_BASES } from '@page-objects/shared/sets';
import type { AnimalsOriginOfImportPage } from '@page-objects/animals/origin-of-import-page';
import type { GerminalProductsOriginOfImportPage } from '@page-objects/germinal-products/origin-of-import-page';

const FRANCE = countryCodes.eu.france;
const OVER_LENGTH_REGION_CODE = 'ABCDEF';
const OVER_LENGTH_INTERNAL_REFERENCE = 'A'.repeat(59);

type OriginQuestions = {
  headings: string[];
  labels: string[];
  hints: string[];
  countryOptions: string[];
  radioLabels: string[];
};

async function questionsOn(page: Page, origin: AnimalsOriginOfImportPage | GerminalProductsOriginOfImportPage): Promise<OriginQuestions> {
  const main = page.getByRole('main');
  return {
    headings: await main.getByRole('heading').allTextContents(),
    labels: await main.locator('label.govuk-label, legend').allTextContents(),
    hints: await main.locator('.govuk-hint').allTextContents(),
    countryOptions: await origin.country.select.locator('option').allTextContents(),
    radioLabels: await main.locator('.govuk-radios__label').allTextContents(),
  };
}

async function errorsRaisedBy(origin: AnimalsOriginOfImportPage | GerminalProductsOriginOfImportPage): Promise<string[][]> {
  const raised: string[][] = [];
  const submitAndRead = async () => {
    await origin.saveAndContinue.click();
    await origin.errorSummary.waitFor();
    raised.push(await origin.errorSummaryLinks.allTextContents());
  };

  await submitAndRead();

  await origin.country.choose(FRANCE.display);
  await origin.radioRequiresOriginCode('Yes').check();
  await submitAndRead();

  await origin.removeRegionCodeMaxlength();
  await origin.regionCode.fill(OVER_LENGTH_REGION_CODE);
  await submitAndRead();

  await origin.radioRequiresOriginCode('No').check();
  await origin.internalReference.fill(OVER_LENGTH_INTERNAL_REFERENCE);
  await submitAndRead();

  return raised;
}

test.describe('Germinal products origin of the import', () => {
  test('asks the questions the live animals origin page asks, with the same hints, options and error messages', async ({
    animalsJourney,
    animalsPages,
    germinalProductsJourney,
    germinalProductsPages,
    pages,
  }) => {
    await animalsJourney.createNotificationAtOrigin();
    const liveQuestions = await questionsOn(pages.page, animalsPages.originOfImport);
    const liveErrors = await errorsRaisedBy(animalsPages.originOfImport);

    await germinalProductsJourney.toOriginFromList();
    const germinalQuestions = await questionsOn(pages.page, germinalProductsPages.originOfImport);
    const germinalErrors = await errorsRaisedBy(germinalProductsPages.originOfImport);

    expect(germinalQuestions).toEqual(liveQuestions);
    expect(germinalQuestions.countryOptions.length).toBeGreaterThan(1);
    expect(germinalErrors).toEqual(liveErrors);
    expect(germinalErrors).toHaveLength(4);
  });

  test('shows the caption the live animals origin page shows', async ({
    animalsJourney,
    animalsPages,
    germinalProductsJourney,
    germinalProductsPages,
  }) => {
    await animalsJourney.createNotificationAtOrigin();
    const liveCaption = await animalsPages.originOfImport.caption.textContent();

    await germinalProductsJourney.toOriginFromList();

    expect(liveCaption).toBeTruthy();
    await expect(germinalProductsPages.originOfImport.caption).toHaveText(liveCaption ?? '');
  });

  test('saves all four answers against the notification and shows them again on reopening, with the overview marking the task complete', async ({
    germinalProductsJourney,
    germinalProductsPages,
  }) => {
    const referenceNumber = await germinalProductsJourney.toOriginFromList();

    await germinalProductsJourney.answerOrigin({
      countryCode: FRANCE,
      requiresRegionCode: 'Yes',
      regionCode: DEFAULT_REGION_CODE,
      internalReference: 'GERMINAL-REF-1',
    });
    await germinalProductsPages.originOfImport.heading.waitFor({ state: 'hidden' });
    await germinalProductsPages.originOfImport.open(referenceNumber);

    await expect(germinalProductsPages.originOfImport.country.field).toHaveValue(FRANCE.display);
    await expect(germinalProductsPages.originOfImport.radioRequiresOriginCode('Yes')).toBeChecked();
    await expect(germinalProductsPages.originOfImport.regionCode).toHaveValue(DEFAULT_REGION_CODE);
    await expect(germinalProductsPages.originOfImport.internalReference).toHaveValue('GERMINAL-REF-1');

    await germinalProductsPages.overview.open(referenceNumber);
    await expect(germinalProductsPages.overview.taskStatus(ORIGIN_TASK)).toHaveText('Complete');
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
