import { test, expect } from '@fixtures';
import { GERMINAL_CONFIRMATION } from '@domain/germinal-products/constants/germinal-products-pages';

test.describe('Germinal products confirmation', () => {
  test.beforeEach(async ({ germinalProductsJourney }) => {
    await germinalProductsJourney.toConfirmation();
  });

  test('lists the outstanding, transporting, view or amend and help sections in that order', async ({ germinalProductsPages }) => {
    await expect(germinalProductsPages.confirmation.sectionHeadings).toHaveText([
      GERMINAL_CONFIRMATION.headings.outstanding,
      GERMINAL_CONFIRMATION.headings.transporting,
      GERMINAL_CONFIRMATION.headings.viewOrAmend,
      GERMINAL_CONFIRMATION.headings.help,
    ]);
  });

  test('shows the two transport paragraphs and the ITAHC reminder', async ({ germinalProductsPages }) => {
    const confirmation = germinalProductsPages.confirmation;
    for (const paragraph of GERMINAL_CONFIRMATION.transportParagraphs) {
      await expect(confirmation.transportingParagraph(paragraph)).toBeVisible();
    }
    await expect(confirmation.outstandingItems).toHaveText([GERMINAL_CONFIRMATION.itahcReminder]);
  });

  test('returns to the germinal products list from the dashboard link', async ({ germinalProductsPages }) => {
    await germinalProductsPages.confirmation.dashboardLink.click();

    await expect(germinalProductsPages.dashboard.heading).toBeVisible();
  });
});
