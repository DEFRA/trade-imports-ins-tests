import { test, expect } from '@fixtures';
import { GERMINAL_REVIEW } from '@domain/germinal-products/constants/germinal-products-pages';
import { storedNotificationWithOutboxEvents } from '@adapters/db/animals-backend-notification';
import { skipUnlessComposeEnvironment } from '@utils/playwright/environment';

const GERMINAL_PRODUCTS_LABEL = 'Germinal products';
const CERTIFIED_FOR_KEY = 'Certified for';

test.describe('Germinal products certified for', () => {
  test('shows an Additional details card holding the one Certified for row, reading Germinal products with no Change link', async ({
    germinalProductsJourney,
    germinalProductsPages,
  }) => {
    await germinalProductsJourney.toReview();

    const view = germinalProductsPages.notificationView;

    const card = view.summaryCard(GERMINAL_REVIEW.additionalDetailsCard);
    await expect(card.locator('.govuk-summary-list__row')).toHaveCount(1);
    await expect(card.locator('.govuk-summary-list__key')).toHaveText(CERTIFIED_FOR_KEY);
    await expect(card.locator('.govuk-summary-list__value')).toHaveText(GERMINAL_PRODUCTS_LABEL);
    await expect(card.getByRole('link')).toHaveCount(0);
  });

  test('stores a submitted germinal products notification certified for germinal-products and writes no outbox event', async ({
    germinalProductsJourney,
    journeyContext,
  }) => {
    test.slow();
    skipUnlessComposeEnvironment('the stored record and outbox are read from Mongo directly, which only the compose stack exposes');
    await germinalProductsJourney.toConfirmation();

    const { document, outboxEvents } = await storedNotificationWithOutboxEvents(journeyContext.referenceNumber);

    expect(document).toMatchObject({
      category: 'GERMINAL_PRODUCTS',
      status: 'SUBMITTED',
      notification: { additionalDetails: { certifiedFor: 'germinal-products' } },
    });
    expect(outboxEvents).toEqual([]);
  });
});
