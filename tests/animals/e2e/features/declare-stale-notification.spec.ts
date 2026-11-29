import { test, expect } from '@fixtures';

const EDITED_REFERENCE = 'Edited456GB';

test.describe('A notification that changed after the trader last saw it', () => {
  test('check your answers: when changed since it rendered, Continue returns to it with the current content', async ({
    animalsSeededJourney,
    pages,
    animalsPages,
  }) => {
    const referenceNumber = await animalsSeededJourney.createDraftAtReviewInUi(animalsPages);

    // Another tab, or another user, edits the notification after check your answers rendered.
    await animalsSeededJourney.changeOriginToFranceWithInternalReference(referenceNumber, EDITED_REFERENCE);
    await animalsPages.notificationView.continueButton.click();

    await expect(pages.page).toHaveURL(/\/notification-view\?staleAction=1$/);
    await expect(animalsPages.notificationView.staleActionBanner).toBeVisible();
    await expect(pages.page.getByText(EDITED_REFERENCE)).toBeVisible();
  });

  test('declaration: when changed since it rendered, Submit returns to check your answers with the current content', async ({
    animalsSeededJourney,
    pages,
    animalsPages,
  }) => {
    const referenceNumber = await animalsSeededJourney.createDraftAtReviewInUi(animalsPages);
    await animalsPages.notificationView.continueButton.click();
    await expect(animalsPages.declaration.heading).toBeVisible();

    // Another tab, or another user, edits the notification after the declaration rendered.
    await animalsSeededJourney.changeOriginToFranceWithInternalReference(referenceNumber, EDITED_REFERENCE);
    await animalsPages.declaration.confirmation.check();
    await animalsPages.declaration.continueButton.click();

    await expect(pages.page).toHaveURL(/\/notification-view\?staleAction=1$/);
    await expect(animalsPages.notificationView.staleActionBanner).toBeVisible();
    await expect(pages.page.getByText(EDITED_REFERENCE)).toBeVisible();
  });
});
