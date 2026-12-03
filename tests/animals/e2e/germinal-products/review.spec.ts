import { test, expect } from '@fixtures';
import {
  GERMINAL_IDENTIFICATION,
  GERMINAL_REVIEW,
  germinalBuffaloLine,
  germinalCattleLine,
  germinalCommodityAnswers,
  germinalIdentificationAnswers,
} from '@domain/animals/constants/germinal-products-pages';
import { speciesBlockHeading } from '@domain/animals/constants/commodity-lines';

test.describe('Germinal products review', () => {
  test('reads every answer back, shows nothing unfinished and Continue opens the declaration', async ({
    germinalProductsJourney,
    germinalProductsPages,
  }) => {
    await germinalProductsJourney.toReviewWithEveryAnswer();

    const view = germinalProductsPages.notificationView;
    const commodityDetails = view.summaryCard(GERMINAL_REVIEW.commodityDetailsCard);
    await expect(commodityDetails).toBeVisible();
    await expect(view.commodityDetailsHeaderLinks).toHaveCount(0);
    await expect(view.summaryValue(commodityDetails, GERMINAL_REVIEW.temperatureKey)).toHaveText(germinalCommodityAnswers.temperature);
    await expect(view.temperatureChangeLink).toBeVisible();

    const block = view.speciesBlock(germinalCattleLine);
    await expect(view.summaryValue(block, GERMINAL_REVIEW.weightKey)).toHaveText(`${germinalCommodityAnswers.decimalWeight} kg`);
    await expect(view.summaryValue(block, GERMINAL_REVIEW.quantityKey)).toHaveText(germinalCommodityAnswers.quantity);
    await expect(view.summaryValue(block, GERMINAL_REVIEW.packagesKey)).toHaveText(germinalCommodityAnswers.packages);

    const identification = view.identificationDetails(germinalCattleLine);
    await expect(identification.getByRole('term')).toHaveText([
      GERMINAL_IDENTIFICATION.donorLabel,
      GERMINAL_IDENTIFICATION.collectionDateLabel,
      GERMINAL_IDENTIFICATION.productionDateLabel,
      GERMINAL_IDENTIFICATION.identificationMarkLabel,
    ]);
    await expect(identification.getByRole('definition')).toHaveText([
      germinalIdentificationAnswers.donor,
      germinalIdentificationAnswers.collectionDate,
      germinalIdentificationAnswers.productionDate,
      germinalIdentificationAnswers.identificationMark,
    ]);

    await expect(view.addressesCard.getByRole('term')).toHaveText(GERMINAL_REVIEW.addressRoles);
    await expect(view.errorSummary).toHaveCount(0);

    await view.continueButton.click();
    await expect(germinalProductsPages.declaration.heading).toBeVisible();
  });

  test('names a species with no quantity in the error summary and links to its block', async ({
    germinalProductsJourney,
    germinalProductsPages,
  }) => {
    const referenceNumber = await germinalProductsJourney.toConsignmentDetails([germinalCattleLine]);

    const view = germinalProductsPages.notificationView;
    await view.openRefused(referenceNumber);

    const entry = view.errorSummary.getByRole('link', {
      name: GERMINAL_REVIEW.noQuantityError(germinalCattleLine.latinName.toLowerCase()),
    });
    await expect(entry).toBeVisible();
    await expect(entry).toHaveAttribute('href', `#${await view.speciesBlockId(germinalCattleLine)}`);
  });

  test('names a species with a quantity and no identifier in the error summary and links to its block', async ({
    germinalProductsJourney,
    germinalProductsPages,
  }) => {
    const referenceNumber = await germinalProductsJourney.toIdentification([germinalCattleLine]);
    await germinalProductsJourney.passIdentification();
    await germinalProductsJourney.answerTransportAndDocuments();
    await germinalProductsJourney.addFiveParties();

    const view = germinalProductsPages.notificationView;
    await view.openRefused(referenceNumber);

    const entry = view.errorSummary.getByRole('link', {
      name: GERMINAL_REVIEW.noIdentifierError(germinalCattleLine.latinName.toLowerCase()),
    });
    await expect(entry).toBeVisible();
    await expect(entry).toHaveAttribute('href', `#${await view.speciesBlockId(germinalCattleLine)}`);
  });

  test('names the species with no identifier among two, links to its block and shows its heading there', async ({
    germinalProductsJourney,
    germinalProductsPages,
  }) => {
    const lines = [germinalCattleLine, germinalBuffaloLine];
    const referenceNumber = await germinalProductsJourney.toIdentification(lines);
    await germinalProductsPages.identification.donor.first().fill(germinalIdentificationAnswers.donor);
    await germinalProductsJourney.passIdentification();
    await germinalProductsJourney.answerTransportAndDocuments();
    await germinalProductsJourney.addFiveParties();

    const view = germinalProductsPages.notificationView;
    await view.openRefused(referenceNumber);

    const entry = view.errorSummary.getByRole('link', {
      name: GERMINAL_REVIEW.noIdentifierError(germinalBuffaloLine.latinName.toLowerCase()),
    });
    await expect(entry).toBeVisible();
    await expect(entry).toHaveAttribute('href', `#${await view.speciesBlockId(germinalBuffaloLine)}`);
    await expect(view.speciesBlock(germinalBuffaloLine)).toContainText(speciesBlockHeading(germinalBuffaloLine));
  });
});
