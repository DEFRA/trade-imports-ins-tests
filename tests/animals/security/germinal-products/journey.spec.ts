import { test, expect } from '@fixtures';
import { meansOfTransport } from '@domain/germinal-products/constants/means-of-transport';
import { SET_BASES } from '@page-objects/shared/sets';
import { timestampedReference } from '@utils/timestamped-reference';

test.describe('Security scan (frontend, germinal products)', { tag: '@active' }, () => {
  test('routes every germinal products journey page through the ZAP proxy', async ({
    germinalProductsJourney,
    germinalProductsPages,
    journeyContext,
    pages,
  }) => {
    test.slow();
    await germinalProductsJourney.toOriginFromStart();
    await germinalProductsJourney.answerOrigin();
    await germinalProductsPages.commoditySelection.heading.waitFor();
    await germinalProductsJourney.answerCommodities();
    await germinalProductsJourney.answerImportReason();
    await germinalProductsJourney.answerQuantities();
    await germinalProductsJourney.passIdentification();
    await germinalProductsJourney.answerArrivalDetails(meansOfTransport.roadVehicle);
    await germinalProductsJourney.passTransitCountries();
    await germinalProductsJourney.answerTransporter();
    const documentReference = timestampedReference('PWSEC');
    await germinalProductsJourney.uploadScannedDocument(documentReference);
    await germinalProductsJourney.toDeleteDocument(documentReference);
    await germinalProductsPages.accompanyingDocuments.openScanStatus(journeyContext.referenceNumber ?? '');
    await germinalProductsPages.overview.open(journeyContext.referenceNumber ?? '');
    await germinalProductsPages.overview.heading.waitFor();
    await germinalProductsJourney.toNotificationList();

    await expect(germinalProductsPages.dashboard.heading).toBeVisible();
    await expect(pages.page).toHaveURL(new RegExp(`${SET_BASES.germinalProducts}$`));
  });
});
