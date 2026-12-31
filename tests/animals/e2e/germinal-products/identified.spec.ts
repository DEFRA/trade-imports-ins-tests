import { test, expect } from '@fixtures';
import {
  GERMINAL_OVERVIEW,
  germinalBuffaloLine,
  germinalCattleLine,
  germinalIdentificationAnswers,
} from '@domain/germinal-products/constants/germinal-products-pages';

test.describe('Germinal products identified rule', () => {
  test('submits once the lone species has a donor', async ({ germinalProductsJourney, germinalProductsPages }) => {
    const { overview, identification } = germinalProductsPages;
    const referenceNumber = await germinalProductsJourney.toEveryPageAnswered([germinalCattleLine], { identifiedSpecies: 0 });

    await overview.open(referenceNumber);
    await expect(overview.taskStatus(GERMINAL_OVERVIEW.identificationDetailsTask)).toHaveText(GERMINAL_OVERVIEW.toDoStatus);

    await identification.open(referenceNumber);
    await identification.donor.fill(germinalIdentificationAnswers.donor);
    await identification.saveAndReturnToOverview.click();
    await overview.heading.waitFor();
    await expect(overview.taskStatus(GERMINAL_OVERVIEW.identificationDetailsTask)).toHaveText(GERMINAL_OVERVIEW.completeStatus);

    await germinalProductsJourney.openReviewFromOverview(referenceNumber);
    await germinalProductsJourney.continueFromReviewToDeclaration();
    await germinalProductsJourney.confirmDeclaration();
    await expect(germinalProductsPages.confirmation.heading).toBeVisible();
    await expect(germinalProductsPages.confirmation.referenceNumber).toHaveText(referenceNumber);
  });

  test('keeps Identification details To do while only the first of two species has an identifier', async ({
    germinalProductsJourney,
    germinalProductsPages,
  }) => {
    const referenceNumber = await germinalProductsJourney.toEveryPageAnswered([germinalCattleLine, germinalBuffaloLine], {
      identifiedSpecies: 1,
    });

    await germinalProductsPages.overview.open(referenceNumber);

    await expect(germinalProductsPages.overview.taskStatus(GERMINAL_OVERVIEW.identificationDetailsTask)).toHaveText(
      GERMINAL_OVERVIEW.toDoStatus,
    );
  });
});
