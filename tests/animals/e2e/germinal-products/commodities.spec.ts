import { test, expect } from '@fixtures';
import { GERMINAL_COMMODITY_CODES, GERMINAL_SEARCH_TERM, germinalCattleLine } from '@domain/animals/constants/germinal-products-pages';
import {
  COMMODITY_SEARCH_LABEL,
  COMMODITY_SELECTION_HEADING,
  SELECT_COMMODITY_ERROR,
} from '@domain/animals/constants/commodity-selection-page';
import { COMMODITY_TASK } from '@domain/animals/constants/overview-tasks';

test.describe('Germinal products What are you importing?', () => {
  test.beforeEach(async ({ germinalProductsJourney }) => {
    await germinalProductsJourney.toCommodities();
  });

  test('keeps the page frame, Back link to the origin page and save controls and words the inset and search hint for germinal products', async ({
    germinalProductsPages,
    journeyContext,
    pages,
  }) => {
    const germinal = germinalProductsPages.commoditySelection;
    await expect(germinal.heading).toHaveText(COMMODITY_SELECTION_HEADING);
    await expect(pages.page.getByText('About the consignment', { exact: true })).toBeVisible();
    await expect(germinal.searchBox).toHaveAccessibleName(COMMODITY_SEARCH_LABEL);
    await expect(germinal.searchButton).toBeVisible();
    await expect(germinal.saveAndContinue).toBeVisible();
    await expect(germinal.saveAndReturnToOverview).toBeVisible();
    await expect(germinal.cancelAndReturnToOverview).toBeVisible();
    await expect(germinal.healthCertificateInset).toBeVisible();
    await expect(germinal.searchHint).toBeVisible();
    await expect(germinal.linkBack).toHaveAttribute('href', new RegExp(`/notifications/${journeyContext.referenceNumber}/origin`));
  });

  test('Back opens the origin page', async ({ germinalProductsPages }) => {
    await germinalProductsPages.commoditySelection.linkBack.click();

    await expect(germinalProductsPages.originOfImport.heading).toBeVisible();
  });

  test('refuses Save and continue with nothing selected and shows Select a commodity in the error summary', async ({
    germinalProductsPages,
  }) => {
    await germinalProductsPages.commoditySelection.saveAndContinue.click();

    await expect(germinalProductsPages.commoditySelection.errorSummaryLinks).toHaveText([SELECT_COMMODITY_ERROR]);
  });

  test('lists the germinal commodity groups for cattle through the Search button and no live animals group', async ({
    germinalProductsPages,
  }) => {
    const selection = germinalProductsPages.commoditySelection;

    await selection.search(GERMINAL_SEARCH_TERM);

    await expect(selection.commodityGroups).toHaveCount(GERMINAL_COMMODITY_CODES.length);
    for (const code of GERMINAL_COMMODITY_CODES) {
      await expect(selection.commodityGroup(code)).toBeVisible();
      await expect(selection.species({ ...germinalCattleLine, commodityCode: code })).toBeVisible();
    }
    await expect(selection.commodityGroup('0102')).toHaveCount(0);
  });

  test('opens Main import reason after the germinal cattle line is chosen and saved', async ({
    germinalProductsJourney,
    germinalProductsPages,
  }) => {
    await germinalProductsJourney.answerCommodities();

    await expect(germinalProductsPages.importReason.heading).toBeVisible();
  });

  test('marks What are you importing? Complete on the overview once a line is saved', async ({
    germinalProductsJourney,
    germinalProductsPages,
    journeyContext,
  }) => {
    await germinalProductsJourney.answerCommodities();
    await germinalProductsPages.overview.open(journeyContext.referenceNumber ?? '');

    await expect(germinalProductsPages.overview.taskStatus(COMMODITY_TASK)).toHaveText('Complete');
  });
});

test.describe('Germinal products What are you importing? without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test.beforeEach(async ({ germinalProductsJourney }) => {
    await germinalProductsJourney.toCommodities();
  });

  test('lists the germinal commodity groups for cattle through the Search button', async ({ germinalProductsPages }) => {
    const selection = germinalProductsPages.commoditySelection;

    await selection.search(GERMINAL_SEARCH_TERM);

    await expect(selection.commodityGroups).toHaveCount(GERMINAL_COMMODITY_CODES.length);
    for (const code of GERMINAL_COMMODITY_CODES) {
      await expect(selection.species({ ...germinalCattleLine, commodityCode: code })).toBeVisible();
    }
  });
});
