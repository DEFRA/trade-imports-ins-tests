import { test, WCAG_STANDARD } from '@fixtures/a11y';
import { meansOfTransport } from '@domain/germinal-products/constants/means-of-transport';
import { importReasons } from '@domain/germinal-products/constants/import-reasons';
import { germinalCattleLine, germinalCommodityAnswers } from '@domain/germinal-products/constants/germinal-products-pages';
import {
  govukConditionalRevealRadioOnOrigin,
  govukConditionalRevealRadiosOnReason,
  govukFileUploadButtonOnDocuments,
} from '@page-objects/germinal-products/a11y-exclusions';

test.describe(`Germinal products accessibility ${WCAG_STANDARD.name}`, { tag: '@a11y' }, () => {
  test('the list, origin on first load, filled and with errors, What are you importing? on first load and with its error, Main import reason on first load, with its error and with each reveal open, Commodity details on first load and with its errors, Identification details on first load, the overview with quantities and packages entered, the consignment addresses page and a party picker have no accessibility violations', async ({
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

    await test.step('What are you importing? on first load', async () => {
      await germinalProductsJourney.saveOriginOfImport();
      await germinalProductsPages.commoditySelection.heading.waitFor();
      await runA11yScan();
    });

    await test.step('What are you importing? with its error', async () => {
      await germinalProductsPages.commoditySelection.saveAndContinue.click();
      await germinalProductsPages.commoditySelection.errorSummary.waitFor();
      await runA11yScan();
    });

    await test.step('Main import reason on first load', async () => {
      await germinalProductsJourney.answerCommodities();
      await runA11yScan({ exclude: govukConditionalRevealRadiosOnReason });
    });

    await test.step('Main import reason with the Internal market reveal open', async () => {
      await germinalProductsPages.importReason.reason(importReasons.internalMarket.display).check();
      await runA11yScan({ exclude: govukConditionalRevealRadiosOnReason });
    });

    await test.step('Main import reason with its error', async () => {
      await germinalProductsPages.importReason.saveAndContinue.click();
      await germinalProductsPages.importReason.errorSummary.waitFor();
      await runA11yScan({ exclude: govukConditionalRevealRadiosOnReason });
    });

    await test.step('Main import reason with the Transit reveal open', async () => {
      await germinalProductsPages.importReason.reason(importReasons.transit.display).check();
      await runA11yScan({ exclude: govukConditionalRevealRadiosOnReason });
    });

    await test.step('Commodity details on first load', async () => {
      await germinalProductsJourney.answerImportReason();
      await runA11yScan();
    });

    await test.step('Commodity details with its errors', async () => {
      await germinalProductsPages.consignmentDetails.saveAndContinue.click();
      await germinalProductsPages.consignmentDetails.errorSummary.waitFor();
      await runA11yScan();
    });

    await test.step('Identification details on first load', async () => {
      await germinalProductsPages.consignmentDetails.fillPackagesFor(germinalCattleLine, germinalCommodityAnswers.packages);
      await germinalProductsJourney.answerQuantities();
      await runA11yScan();
    });

    await test.step('Overview with quantities and packages entered', async () => {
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

  test('the overview with the totals at zero, the review, the declaration and the confirmation have no accessibility violations', async ({
    germinalProductsJourney,
    runA11yScan,
  }) => {
    test.slow();
    await test.step('Overview with the totals at zero', async () => {
      await germinalProductsJourney.toOverview();
      await runA11yScan();
    });

    await test.step('Review', async () => {
      await germinalProductsJourney.toReview();
      await runA11yScan();
    });

    await test.step('Declaration', async () => {
      await germinalProductsJourney.toDeclaration();
      await runA11yScan();
    });

    await test.step('Confirmation', async () => {
      await germinalProductsJourney.toConfirmation();
      await runA11yScan();
    });
  });

  test('arrival details, transit countries, the transporter list with nothing chosen, paginated and with a refused pick, the transporter type question, both add-transporter forms and Upload documents have no accessibility violations', async ({
    addressBookApi,
    germinalProductsJourney,
    germinalProductsPages,
    runA11yScan,
  }) => {
    const { transporter, transporterAdd, privateTransporter, commercialTransporter } = germinalProductsPages;
    test.slow();
    await test.step('Arrival details', async () => {
      await germinalProductsJourney.toArrivalDetails();
      await runA11yScan();
    });

    await test.step('Transit countries', async () => {
      await germinalProductsJourney.answerArrivalDetails(meansOfTransport.roadVehicle);
      await runA11yScan();
    });

    await test.step('Transporter list with pagination', async () => {
      await germinalProductsJourney.addTransportersPastOnePage(addressBookApi);
      await germinalProductsJourney.toTransporters();
      await transporter.pagination.waitFor();
      await runA11yScan();
    });

    await test.step('Transporter list with a refused pick', async () => {
      await transporter.saveAndContinue.click();
      await transporter.errorSummary.waitFor();
      await runA11yScan();
    });

    await test.step('Transporter type question', async () => {
      await transporter.addTransporter.click();
      await transporterAdd.heading.waitFor();
      await runA11yScan();
    });

    await test.step('Add a private transporter', async () => {
      await transporterAdd.transporterType('Private').check();
      await transporterAdd.continueButton.click();
      await privateTransporter.heading.waitFor();
      await runA11yScan();
    });

    await test.step('Add a commercial transporter', async () => {
      await privateTransporter.linkBack.click();
      await transporterAdd.transporterType('Commercial').check();
      await transporterAdd.continueButton.click();
      await commercialTransporter.heading.waitFor();
      await runA11yScan();
      await commercialTransporter.linkBack.click();
      await transporterAdd.linkBack.click();
      await transporter.heading.waitFor();
    });

    await test.step('Upload documents', async () => {
      await germinalProductsJourney.answerTransporter();
      await runA11yScan({ exclude: govukFileUploadButtonOnDocuments });
    });
  });
});
