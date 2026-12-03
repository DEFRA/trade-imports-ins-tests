import { test, expect } from '@fixtures';
import { ADDITIONAL_DETAILS_CARD } from '@domain/animals/constants/consignment-addresses-page';
import { NOTIFICATION_SUBMITTED } from '@domain/animals/models/db/outbox-event-document';
import { withOutbox } from '@flows/animals/outbox';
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

    const card = view.summaryCard(ADDITIONAL_DETAILS_CARD);
    await expect(card.locator('.govuk-summary-list__row')).toHaveCount(1);
    await expect(card.locator('.govuk-summary-list__key')).toHaveText(CERTIFIED_FOR_KEY);
    await expect(card.locator('.govuk-summary-list__value')).toHaveText(GERMINAL_PRODUCTS_LABEL);
    await expect(card.getByRole('link')).toHaveCount(0);
  });

  test('publishes Germinal products as the GOODS_CERTIFIED_AS clause of the submitted event', async ({
    germinalProductsJourney,
    journeyContext,
  }) => {
    test.slow();
    skipUnlessComposeEnvironment('outbox assertions read Mongo directly, which only the compose stack exposes');
    await germinalProductsJourney.toConfirmation();

    const doc = await withOutbox((outbox) => outbox.singleEventOf(journeyContext.referenceNumber, NOTIFICATION_SUBMITTED));

    expect(doc.data.exchangedDocument.firstSignatoryAuthentication?.includedClause).toContainEqual({
      identifier: 'GOODS_CERTIFIED_AS',
      content: 'GERMINAL_PRODUCTS',
      urlId: 'https://refdata.tbc.defra.gov.uk/gbn-ag-goods-certified-as',
    });
  });
});
