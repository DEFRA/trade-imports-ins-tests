import { test, expect } from '@fixtures';
import { MongoDbClient } from '@adapters/db/mongodb-client';
import { timeouts } from '@config/timeouts';
import {
  GERMINAL_COMMODITY_DETAILS,
  germinalBuffaloLine,
  germinalCattleLine,
  germinalCommodityAnswers,
} from '@domain/animals/constants/germinal-products-pages';
import { type NotificationDocument } from '@domain/animals/models/db/notification-document';
import { skipUnlessComposeEnvironment } from '@utils/playwright/environment';

const BOTH_SPECIES = [germinalCattleLine, germinalBuffaloLine];
const { errors } = GERMINAL_COMMODITY_DETAILS;

test.describe('Germinal products Commodity details', () => {
  test.beforeEach(async ({ germinalProductsJourney }) => {
    await germinalProductsJourney.toConsignmentDetails(BOTH_SPECIES);
  });

  test('opens from Main import reason headed Commodity details under Description of the goods, with one Selected commodities row listing both species, the three questions for each and the Temperature question', async ({
    germinalProductsPages,
  }) => {
    const details = germinalProductsPages.consignmentDetails;
    await expect(details.heading).toBeVisible();
    await expect(details.caption).toBeVisible();
    await expect(details.selectedCommodities.bodyRows).toHaveCount(1);
    await expect(details.selectedCommodities.rowFor(germinalCattleLine)).toContainText(germinalBuffaloLine.latinName);
    await expect(details.quantities).toHaveCount(BOTH_SPECIES.length);
    await expect(details.packages).toHaveCount(BOTH_SPECIES.length);
    await expect(details.weights).toHaveCount(BOTH_SPECIES.length);
    await expect(details.temperatureGroup).toBeVisible();
    await expect(details.temperatureHint).toBeVisible();
    await expect(details.temperatureOptions).toHaveCount(GERMINAL_COMMODITY_DETAILS.temperatureOptions.length);
    for (const option of GERMINAL_COMMODITY_DETAILS.temperatureOptions) {
      await expect(details.temperature(option)).toBeVisible();
    }
  });

  test('lists every quantity error, then every number of packages error, then every total gross weight error', async ({
    germinalProductsPages,
  }) => {
    const details = germinalProductsPages.consignmentDetails;
    await details.fillQuantityFor(germinalCattleLine, 'x');
    await details.fillQuantityFor(germinalBuffaloLine, '');
    await details.fillPackagesFor(germinalCattleLine, '0');
    await details.fillPackagesFor(germinalBuffaloLine, 'x');
    await details.fillWeightFor(germinalCattleLine, 'abc');
    await details.fillWeightFor(germinalBuffaloLine, '1000.01');

    await details.saveAndContinue.click();

    await expect(details.errorSummaryLinks).toHaveText([
      errors.quantityWholeNumber,
      errors.quantityRequired,
      errors.packagesWholeNumber,
      errors.packagesWholeNumber,
      errors.weightInvalid,
      errors.weightAboveMax,
    ]);
  });

  test('saves with no temperature, blank packages and weight and a valid quantity for every species, and opens the consignment addresses page with no error summary', async ({
    germinalProductsJourney,
    germinalProductsPages,
  }) => {
    await germinalProductsJourney.answerQuantities(BOTH_SPECIES);

    await expect(germinalProductsPages.addresses.heading).toBeVisible();
    await expect(germinalProductsPages.addresses.errorSummary).toHaveCount(0);
  });

  test('saves the quantity, packages, weight and temperature, shows them again and holds them on the stored record', async ({
    germinalProductsPages,
    journeyContext,
  }) => {
    test.slow();
    skipUnlessComposeEnvironment('the stored record is read from Mongo directly, which only the compose stack exposes');
    const details = germinalProductsPages.consignmentDetails;
    await details.fillQuantityFor(germinalCattleLine, germinalCommodityAnswers.quantity);
    await details.fillQuantityFor(germinalBuffaloLine, germinalCommodityAnswers.secondQuantity);
    await details.fillPackagesFor(germinalCattleLine, germinalCommodityAnswers.packages);
    await details.fillWeightFor(germinalCattleLine, ` ${germinalCommodityAnswers.weight} `);
    await details.temperature(germinalCommodityAnswers.temperature).check();

    await details.saveAndContinue.click();
    await expect(germinalProductsPages.addresses.heading).toBeVisible();
    const referenceNumber = journeyContext.referenceNumber ?? '';
    await details.open(referenceNumber);

    await expect(await details.quantityFor(germinalCattleLine)).toHaveValue(germinalCommodityAnswers.quantity);
    await expect(await details.packagesFor(germinalCattleLine)).toHaveValue(germinalCommodityAnswers.packages);
    await expect(await details.weightFor(germinalCattleLine)).toHaveValue(germinalCommodityAnswers.weight);
    await expect(details.temperature(germinalCommodityAnswers.temperature)).toBeChecked();

    const client = new MongoDbClient();
    try {
      await client.connect();
      const collection = client.collection<NotificationDocument>('trade-imports-animals-backend', 'notification');
      await expect.poll(() => collection.countDocuments({ referenceNumber }), { timeout: timeouts.short }).toBe(1);
      const [document] = await collection.find({ referenceNumber }).toArray();
      const [commodity] = document.notification.commodities;
      expect(commodity.temperature).toBe(germinalCommodityAnswers.temperature.toLowerCase());
      expect(commodity.species).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            text: germinalCattleLine.latinName,
            quantity: Number(germinalCommodityAnswers.quantity),
            noOfPackages: Number(germinalCommodityAnswers.packages),
            totalGrossWeight: germinalCommodityAnswers.weight,
          }),
          expect.objectContaining({
            text: germinalBuffaloLine.latinName,
            quantity: Number(germinalCommodityAnswers.secondQuantity),
          }),
        ]),
      );
    } finally {
      await client.close();
    }
  });

  test('saves a quantity of 1,000 and refuses 1,001 in the error summary and against that species', async ({ germinalProductsPages }) => {
    const details = germinalProductsPages.consignmentDetails;
    await details.fillQuantityFor(germinalCattleLine, '1001');
    await details.fillQuantityFor(germinalBuffaloLine, '1000');

    await details.saveAndContinue.click();

    await expect(details.errorSummaryLinks).toHaveText([errors.quantityAboveMax]);
    await expect(details.inlineError(errors.quantityAboveMax)).toBeVisible();

    await details.fillQuantityFor(germinalCattleLine, '1000');
    await details.saveAndContinue.click();

    await expect(germinalProductsPages.addresses.heading).toBeVisible();
  });

  test('saves a total gross weight of 1,000 and refuses 1.555 for having three decimal places', async ({ germinalProductsPages }) => {
    const details = germinalProductsPages.consignmentDetails;
    await details.fillQuantityFor(germinalCattleLine, germinalCommodityAnswers.quantity);
    await details.fillQuantityFor(germinalBuffaloLine, germinalCommodityAnswers.secondQuantity);
    await details.fillWeightFor(germinalCattleLine, '1.555');

    await details.saveAndContinue.click();

    await expect(details.errorSummaryLinks).toHaveText([errors.weightDecimalPlaces]);

    await details.fillWeightFor(germinalCattleLine, '1000');
    await details.saveAndContinue.click();

    await expect(germinalProductsPages.addresses.heading).toBeVisible();
  });

  test('links each error to that species field, shows it against the field and keeps what was entered', async ({
    germinalProductsPages,
  }) => {
    const details = germinalProductsPages.consignmentDetails;
    const cases = [
      { field: await details.quantityFor(germinalCattleLine), entered: 'x', message: errors.quantityWholeNumber },
      { field: await details.packagesFor(germinalCattleLine), entered: '0', message: errors.packagesWholeNumber },
      { field: await details.weightFor(germinalCattleLine), entered: 'abc', message: errors.weightInvalid },
    ];
    for (const { field, entered } of cases) {
      await field.fill(entered);
    }

    await details.saveAndContinue.click();

    for (const { field, entered, message } of cases) {
      const fieldId = await field.getAttribute('id');
      await expect(details.errorLink(message)).toHaveAttribute('href', `#${fieldId}`);
      await expect(details.inlineError(message)).toHaveText(`${GERMINAL_COMMODITY_DETAILS.inlineErrorPrefix} ${message}`);
      await expect(field).toHaveValue(entered);
    }
  });

  test('shows the kg suffix on each total gross weight field', async ({ germinalProductsPages }) => {
    await expect(germinalProductsPages.consignmentDetails.weightSuffixes).toHaveCount(BOTH_SPECIES.length);
  });

  test('asks only the quantity, number of packages and total gross weight of each species', async ({ germinalProductsPages }) => {
    const details = germinalProductsPages.consignmentDetails;
    for (const species of BOTH_SPECIES) {
      await expect(await details.quantityFor(species)).toBeVisible();
      await expect(await details.packagesFor(species)).toBeVisible();
      await expect(await details.weightFor(species)).toBeVisible();
    }
    await expect(details.textFields).toHaveCount(BOTH_SPECIES.length * 3);
  });
});
