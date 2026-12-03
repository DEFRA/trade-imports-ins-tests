import { test, expect } from '@fixtures';
import { countryCodes } from '@domain/animals/constants/country-codes';
import {
  GERMINAL_IDENTIFICATION,
  GERMINAL_OVERVIEW,
  GERMINAL_REVIEW,
  germinalBovineSemenWalk,
  germinalCattleLine,
} from '@domain/animals/constants/germinal-products-pages';
import { meansOfTransport } from '@domain/animals/constants/means-of-transport';
import { pointOfEntries } from '@domain/animals/constants/point-of-entries';
import { MANDATORY_ANSWERS } from '@domain/animals/constants/journey-options';

const walk = germinalBovineSemenWalk;

test.describe('Germinal products bovine semen journey', () => {
  test('walks a bovine semen notification by road through Belgium from the set start to submitted', async ({
    germinalProductsJourney,
    germinalProductsPages,
  }) => {
    const pages = germinalProductsPages;

    const referenceNumber = await germinalProductsJourney.toOriginFromStart();
    await expect(pages.originOfImport.heading).toBeVisible();

    await germinalProductsJourney.answerOriginAndWaitForNextPage({ countryCode: countryCodes.eu.netherlands });
    await expect(pages.commoditySelection.heading).toBeVisible();

    await germinalProductsJourney.answerCommodities([germinalCattleLine]);
    await expect(pages.importReason.heading).toBeVisible();

    await germinalProductsJourney.answerImportReason();
    await expect(pages.consignmentDetails.heading).toBeVisible();

    await germinalProductsJourney.answerCommodityDetails(germinalCattleLine, walk);
    await expect(pages.identification.heading).toBeVisible();

    await pages.identification.donor.fill(walk.donor);
    await germinalProductsJourney.passIdentification();
    await expect(pages.arrivalDetails.heading).toBeVisible();

    await germinalProductsJourney.answerArrivalDetails(meansOfTransport.roadVehicle, pointOfEntries.doverPort);
    await expect(pages.transitedCountries.heading).toBeVisible();

    await germinalProductsJourney.answerTransitCountries([countryCodes.eu.belgium.display]);
    await expect(pages.transporter.heading).toBeVisible();

    await germinalProductsJourney.answerTransporter();
    await expect(pages.accompanyingDocuments.heading).toBeVisible();

    await germinalProductsJourney.passDocuments();
    await expect(pages.addresses.heading).toBeVisible();

    await germinalProductsJourney.addFiveParties();

    await pages.overview.open(referenceNumber);
    await expect(pages.overview.taskTitlesInSectionHeaded(GERMINAL_OVERVIEW.descriptionOfTheGoodsSection)).toHaveText(
      GERMINAL_OVERVIEW.consignmentTasks,
    );
    await expect(pages.overview.taskTitlesInSectionHeaded(GERMINAL_OVERVIEW.transportAndArrivalSection)).toHaveText(
      GERMINAL_OVERVIEW.transportTasks,
    );
    for (const task of [...GERMINAL_OVERVIEW.consignmentTasks, ...GERMINAL_OVERVIEW.transportTasks]) {
      await expect(pages.overview.taskStatus(task)).toHaveText(GERMINAL_OVERVIEW.completeStatus);
    }

    await germinalProductsJourney.openReviewFromOverview(referenceNumber);
    const view = pages.notificationView;
    await expect(view.summaryValue(view.originOfImportCard, 'Country of origin')).toHaveText(countryCodes.eu.netherlands.display);
    await expect(view.summaryValue(view.additionalDetailsCard, 'Certified for')).toHaveText(GERMINAL_REVIEW.certifiedFor);
    const block = view.speciesBlock(germinalCattleLine);
    await expect(view.summaryValue(block, GERMINAL_REVIEW.quantityKey)).toHaveText(walk.quantity);
    await expect(view.summaryValue(block, GERMINAL_REVIEW.packagesKey)).toHaveText(walk.packages);
    await expect(view.summaryValue(block, GERMINAL_REVIEW.weightKey)).toHaveText(`${walk.weight} kg`);
    await expect(view.summaryValue(view.summaryCard(GERMINAL_REVIEW.commodityDetailsCard), GERMINAL_REVIEW.temperatureKey)).toHaveText(
      walk.temperature,
    );
    await expect(view.identificationDetails(germinalCattleLine).getByRole('definition').first()).toHaveText(walk.donor);
    await expect(view.identificationDetails(germinalCattleLine).getByRole('term').first()).toHaveText(GERMINAL_IDENTIFICATION.donorLabel);
    const arrival = view.arrivalDetailsCard;
    await expect(view.summaryValue(arrival, 'Port of entry')).toHaveText(pointOfEntries.doverPort.display);
    await expect(view.summaryValue(arrival, 'Means of transport to the port of entry')).toHaveText(meansOfTransport.roadVehicle.display);
    await expect(view.summaryValue(arrival, 'Countries that the consignment will travel through')).toHaveText(
      countryCodes.eu.belgium.display,
    );
    await expect(view.addressesCard).toContainText(MANDATORY_ANSWERS.parties.consignee);

    await germinalProductsJourney.continueFromReviewToDeclaration();
    await germinalProductsJourney.confirmDeclaration();

    await expect(pages.confirmation.heading).toBeVisible();
    await expect(pages.confirmation.referencePanel).toContainText(walk.referenceNumberCaption);
    await expect(pages.confirmation.referenceNumber).toHaveText(referenceNumber);
    await expect(pages.confirmation.referenceNumber).toHaveText(/^GBN-AG/);
  });
});
