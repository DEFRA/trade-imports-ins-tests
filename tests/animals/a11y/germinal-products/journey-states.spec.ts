import { test, WCAG_STANDARD } from '@fixtures/a11y';
import { govukConditionalRevealRadioOnOrigin } from '@utils/a11y-exclusions';

test.describe(`Germinal products accessibility ${WCAG_STANDARD.name}`, { tag: '@a11y' }, () => {
  test('the list, origin on first load, filled and with errors, the overview, the consignment addresses page and a party picker have no accessibility violations', async ({
    germinalProductsJourney,
    germinalProductsPages,
    runA11yScan,
  }) => {
    await test.step('Notification list', async () => {
      await germinalProductsJourney.toNotificationList();
      await runA11yScan();
    });

    await test.step('Origin of the import on first load', async () => {
      await germinalProductsJourney.toOriginFromList();
      await runA11yScan({ exclude: govukConditionalRevealRadioOnOrigin });
    });

    await test.step('Origin of the import with errors', async () => {
      await germinalProductsPages.originOfImport.saveAndContinue.click();
      await germinalProductsPages.originOfImport.errorSummary.waitFor();
      await runA11yScan({ exclude: govukConditionalRevealRadioOnOrigin });
    });

    await test.step('Origin of the import with answers filled', async () => {
      await germinalProductsJourney.fillOriginOfImport();
      await runA11yScan({ exclude: govukConditionalRevealRadioOnOrigin });
    });

    await test.step('Overview', async () => {
      await germinalProductsJourney.saveOriginOfImport();
      await germinalProductsPages.originOfImport.heading.waitFor({ state: 'hidden' });
      await germinalProductsPages.overview.open(germinalProductsPages.originOfImport.referenceNumberFromUrl());
      await germinalProductsPages.overview.heading.waitFor();
      await runA11yScan();
    });

    await test.step('Consignment addresses', async () => {
      await germinalProductsJourney.openConsignmentAddressesFromOverview();
      await runA11yScan();
    });

    await test.step('Consignor picker', async () => {
      await germinalProductsJourney.openPartyPicker('Consignor');
      await runA11yScan();
    });
  });
});
