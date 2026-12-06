import { test, expect } from '@fixtures';
import { GERMINAL_OVERVIEW, germinalBuffaloLine, germinalCattleLine } from '@domain/germinal-products/constants/germinal-products-pages';

test.describe('Germinal products overview', () => {
  test('titles the page Overview', async ({ germinalProductsJourney, pages }) => {
    await germinalProductsJourney.toOverview();

    await expect(pages.page).toHaveTitle(GERMINAL_OVERVIEW.browserTitle);
  });

  test('shows the Units/pieces card then the Packages/boxes card, each with its caption, both reading 0 before any quantity is given', async ({
    germinalProductsJourney,
    germinalProductsPages,
  }) => {
    await germinalProductsJourney.toOverview();

    const overview = germinalProductsPages.overview;
    await expect(overview.totalCards).toHaveCount(GERMINAL_OVERVIEW.cards.length);
    for (const [position, card] of GERMINAL_OVERVIEW.cards.entries()) {
      await expect(overview.totalCards.nth(position)).toContainText(card.label);
      await expect(overview.totalCards.nth(position)).toContainText(card.caption);
    }
    await expect(overview.totalValues).toHaveText(['0', '0']);
    await expect(overview.quantityTotalRegion).toBeVisible();
    await expect(overview.packagesTotalRegion).toBeVisible();
  });

  test('totals the quantities and numbers of packages across two species and tags Commodity details Complete', async ({
    germinalProductsJourney,
    germinalProductsPages,
  }) => {
    const lines = [germinalCattleLine, germinalBuffaloLine];
    const referenceNumber = await germinalProductsJourney.toConsignmentDetails(lines);
    const details = germinalProductsPages.consignmentDetails;
    await details.fillQuantityFor(germinalCattleLine, '12');
    await details.fillQuantityFor(germinalBuffaloLine, '8');
    await details.fillPackagesFor(germinalCattleLine, '3');
    await details.fillPackagesFor(germinalBuffaloLine, '1');
    await details.saveAndContinue.click();
    await germinalProductsPages.identification.heading.waitFor();

    const overview = germinalProductsPages.overview;
    await overview.open(referenceNumber);

    await expect(overview.quantityTotalRegion).toContainText('20');
    await expect(overview.packagesTotalRegion).toContainText('4');
    await expect(overview.taskStatus(GERMINAL_OVERVIEW.commodityDetailsTask)).toHaveText(GERMINAL_OVERVIEW.completeStatus);
  });

  test('tags Commodity details Complete when only the quantity is given and packages, weight and temperature are blank', async ({
    germinalProductsJourney,
    germinalProductsPages,
  }) => {
    const referenceNumber = await germinalProductsJourney.toConsignmentDetails();
    await germinalProductsJourney.answerQuantities();

    const overview = germinalProductsPages.overview;
    await overview.open(referenceNumber);

    await expect(overview.taskStatus(GERMINAL_OVERVIEW.commodityDetailsTask)).toHaveText(GERMINAL_OVERVIEW.completeStatus);
  });

  test('tags Commodity details To do for a species with no quantity', async ({ germinalProductsJourney, germinalProductsPages }) => {
    const referenceNumber = await germinalProductsJourney.toConsignmentDetails();

    const overview = germinalProductsPages.overview;
    await overview.open(referenceNumber);

    await expect(overview.taskStatus(GERMINAL_OVERVIEW.commodityDetailsTask)).toHaveText(GERMINAL_OVERVIEW.toDoStatus);
  });

  test('tags Commodity details To do when no species is chosen', async ({ germinalProductsJourney, germinalProductsPages }) => {
    const referenceNumber = await germinalProductsJourney.toCommodities();

    const overview = germinalProductsPages.overview;
    await overview.open(referenceNumber);

    await expect(overview.taskStatus(GERMINAL_OVERVIEW.commodityDetailsTask)).toHaveText(GERMINAL_OVERVIEW.toDoStatus);
  });

  test('lists Commodity details then Identification details under Description of the goods once a species is chosen', async ({
    germinalProductsJourney,
    germinalProductsPages,
  }) => {
    const referenceNumber = await germinalProductsJourney.toConsignmentDetails();

    const overview = germinalProductsPages.overview;
    await overview.open(referenceNumber);

    await expect(overview.taskTitlesInSectionHeaded(GERMINAL_OVERVIEW.descriptionOfTheGoodsSection)).toHaveText([
      GERMINAL_OVERVIEW.commodityDetailsTask,
      GERMINAL_OVERVIEW.identificationDetailsTask,
    ]);
  });
});
