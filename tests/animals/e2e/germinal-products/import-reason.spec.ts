import { test, expect } from '@fixtures';
import { countryCodes } from '@domain/animals/constants/country-codes';
import { importReasons } from '@domain/animals/constants/import-reasons';
import { internalMarketPurposes } from '@domain/animals/constants/internal-market-purposes';
import { IMPORT_REASON_TASK } from '@domain/animals/constants/import-reason-page';
import {
  GERMINAL_DESTINATION_COUNTRY_ERROR,
  GERMINAL_PORT_OF_EXIT_ERROR,
  GERMINAL_PURPOSE_ERROR,
  germinalPurposes,
  germinalReasonHints,
} from '@domain/animals/constants/germinal-products-pages';

test.describe('Germinal products Main import reason', () => {
  test.beforeEach(async ({ germinalProductsJourney }) => {
    await germinalProductsJourney.toImportReason();
  });

  test('is headed Main import reason with its legend, a Back link to What are you importing? and the three save controls', async ({
    germinalProductsPages,
  }) => {
    const reason = germinalProductsPages.importReason;
    await expect(reason.heading).toBeVisible();
    await expect(reason.questionGroup).toBeVisible();
    await expect(reason.saveAndContinue).toBeVisible();
    await expect(reason.saveAndReturnToOverview).toBeVisible();
    await expect(reason.cancelAndReturnToOverview).toBeVisible();

    await reason.linkBack.click();

    await expect(germinalProductsPages.commoditySelection.heading).toBeVisible();
  });

  test('offers Internal market then Transit, each with its hint for consignments', async ({ germinalProductsPages, pages }) => {
    const reason = germinalProductsPages.importReason;

    await expect(pages.page.getByRole('radio')).toHaveCount(2);
    await expect(reason.reason(importReasons.internalMarket.display)).toHaveAccessibleDescription(germinalReasonHints.internalMarket);
    await expect(reason.reason(importReasons.transit.display)).toHaveAccessibleDescription(germinalReasonHints.transit);
  });

  test('reveals exactly the four purposes in order with their hints under Internal market', async ({ germinalProductsPages, pages }) => {
    const reason = germinalProductsPages.importReason;

    await reason.reason(importReasons.internalMarket.display).check();

    const purposes = pages.page.getByRole('group', { name: 'Purpose in the internal market' }).getByRole('radio');
    await expect(purposes).toHaveCount(germinalPurposes.length);
    for (const [index, purpose] of germinalPurposes.entries()) {
      await expect(purposes.nth(index)).toHaveAccessibleName(purpose.display);
      await expect(purposes.nth(index)).toHaveAccessibleDescription(purpose.hint);
    }
  });

  test('refuses Internal market with no purpose and shows the error in the summary and by the purposes', async ({
    germinalProductsPages,
    pages,
  }) => {
    const reason = germinalProductsPages.importReason;
    await reason.reason(importReasons.internalMarket.display).check();

    await reason.saveAndContinue.click();

    await expect(reason.errorSummaryLinks).toHaveText([GERMINAL_PURPOSE_ERROR]);
    await expect(pages.page.getByRole('group', { name: 'Purpose in the internal market' }).getByText(GERMINAL_PURPOSE_ERROR)).toBeVisible();
  });

  test('reveals the port of exit then the destination country under Transit and refuses both left unanswered in that order', async ({
    germinalProductsPages,
  }) => {
    const reason = germinalProductsPages.importReason;
    await reason.reason(importReasons.transit.display).check();
    await expect(reason.transitPortOfExit.options.first()).toHaveText('Select one');
    await expect(reason.transitDestinationCountry.options.first()).toHaveText('Select one');

    await reason.saveAndContinue.click();

    await expect(reason.errorSummaryLinks).toHaveText([GERMINAL_PORT_OF_EXIT_ERROR, GERMINAL_DESTINATION_COUNTRY_ERROR]);
    await expect(reason.transitPortOfExit.error).toContainText(GERMINAL_PORT_OF_EXIT_ERROR);
    await expect(reason.transitDestinationCountry.error).toContainText(GERMINAL_DESTINATION_COUNTRY_ERROR);
  });

  test('saves Transit with a port of exit and a destination country and opens the consignment addresses page', async ({
    germinalProductsPages,
  }) => {
    const reason = germinalProductsPages.importReason;
    await reason.reason(importReasons.transit.display).check();
    await reason.selectTransitPortOfExit('GB HLY');
    await reason.selectTransitDestinationCountry(countryCodes.eu.ireland.value);

    await reason.saveAndContinue.click();

    await expect(germinalProductsPages.addresses.heading).toBeVisible();
  });

  test('saves no reason when a reason outside the two offered is posted, and shows none checked on reopening', async ({
    germinalProductsPages,
    journeyContext,
    pages,
  }) => {
    const reason = germinalProductsPages.importReason;
    await reason.reason(importReasons.internalMarket.display).evaluate((radio: HTMLInputElement) => {
      radio.value = 'reEntry';
      radio.checked = true;
    });

    await reason.saveAndContinue.click();
    await reason.open(journeyContext.referenceNumber ?? '');

    await expect(reason.heading).toBeVisible();
    await expect(pages.page.getByRole('radio', { checked: true })).toHaveCount(0);
  });

  test('saves Internal market with Breeding, opens the consignment addresses page and marks the task Complete', async ({
    germinalProductsJourney,
    germinalProductsPages,
    journeyContext,
  }) => {
    await germinalProductsJourney.answerImportReason();

    await expect(germinalProductsPages.addresses.heading).toBeVisible();
    await germinalProductsPages.overview.open(journeyContext.referenceNumber ?? '');
    await expect(germinalProductsPages.overview.taskStatus(IMPORT_REASON_TASK)).toHaveText('Complete');
    await germinalProductsPages.importReason.open(journeyContext.referenceNumber ?? '');
    await expect(germinalProductsPages.importReason.reason(importReasons.internalMarket.display)).toBeChecked();
    await expect(germinalProductsPages.importReason.purpose(internalMarketPurposes.breeding.display)).toBeChecked();
  });
});
