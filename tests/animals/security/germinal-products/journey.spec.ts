import { test, expect } from '@fixtures';
import { SET_BASES } from '@page-objects/shared/sets';

test.describe('Security scan (frontend, germinal products)', { tag: '@active' }, () => {
  test('routes the germinal list, start, origin and overview through the ZAP proxy', async ({
    germinalProductsJourney,
    germinalProductsPages,
    journeyContext,
    pages,
  }) => {
    test.slow();
    await germinalProductsJourney.toOriginFromStart();
    await germinalProductsJourney.answerOrigin();
    await germinalProductsPages.originOfImport.heading.waitFor({ state: 'hidden' });
    await germinalProductsPages.overview.open(journeyContext.referenceNumber ?? '');
    await germinalProductsPages.overview.heading.waitFor();
    await germinalProductsJourney.toNotificationList();

    await expect(germinalProductsPages.dashboard.heading).toBeVisible();
    await expect(pages.page).toHaveURL(new RegExp(`${SET_BASES.germinalProducts}$`));
  });
});
