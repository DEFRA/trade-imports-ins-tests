import { CONSIGNMENT_ADDRESSES_CHANGE_LINK } from '@domain/animals/constants/consignment-addresses-page';
import { test, expect } from '@fixtures';
import { fileUploadPaths } from '@resources/file-upload/paths';
import { expectOpenFromReview, expectSaveAndContinueWalk } from '@page-objects/shared/journey-checks';
import { DOCUMENT_ISSUE_DATE } from '@domain/animals/constants/file-upload';
import { HEALTH_CERTIFICATE_DOCUMENT_REFERENCE } from '@domain/animals/constants/journey-options';

test.describe('Change from check your answers', { tag: '@duplicated-in-frontend' }, () => {
  test('a Change link opens the answering page with the review on the trail, and the review shows the new value after the save', async ({
    animalsSeededJourney,
    pages,
    animalsPages,
  }) => {
    test.slow();
    const referenceNumber = await animalsSeededJourney.createDraftAtReviewInUi(animalsPages);

    const countryRow = pages.page.locator('.govuk-summary-list__row', { hasText: 'Country of origin' });
    await expect(countryRow).toContainText('France');
    await animalsPages.notificationView.changeLink('Change origin of import').click();
    await expect(animalsPages.originOfImport.heading).toBeVisible();
    await expectOpenFromReview(pages.page, animalsPages.originOfImport, referenceNumber, animalsPages.notificationView.slug);
    await animalsPages.originOfImport.country.choose('Belgium');
    await animalsPages.originOfImport.saveAndContinue.click();
    await expect(animalsPages.commoditySelection.heading).toBeVisible();
    await animalsPages.notificationView.open(referenceNumber);
    await animalsPages.notificationView.viewHeader.expectDraftReview();
    await expect(pages.page).toHaveURL(animalsPages.notificationView.expectedUrlPattern(referenceNumber));
    await expect(countryRow).toContainText('Belgium');

    const certifiedForRow = pages.page.locator('.govuk-summary-list__row', { hasText: 'Certified for' });
    await expect(certifiedForRow).toContainText('Slaughter');
    await animalsPages.notificationView.changeLink('Change additional details').click();
    await expect(animalsPages.additionalDetails.heading).toBeVisible();
    await expectOpenFromReview(pages.page, animalsPages.additionalDetails, referenceNumber, animalsPages.notificationView.slug);
    await animalsPages.additionalDetails.certifiedFor('Exhibition').check();
    await animalsPages.additionalDetails.saveAndContinue.click();
    await expect(animalsPages.arrivalDetails.heading).toBeVisible();
    await animalsPages.notificationView.open(referenceNumber);
    await animalsPages.notificationView.viewHeader.expectDraftReview();
    await expect(pages.page).toHaveURL(animalsPages.notificationView.expectedUrlPattern(referenceNumber));
    await expect(certifiedForRow).toContainText('Exhibition');
  });

  test('Back from the main import reason opened by a Change link opens the review', async ({ animalsSeededJourney, animalsPages }) => {
    test.slow();
    await animalsSeededJourney.createDraftAtReviewInUi(animalsPages);

    await animalsPages.notificationView.changeLink('Change main import reason').click();
    await expect(animalsPages.importReason.heading).toBeVisible();

    await animalsPages.importReason.linkBack.click();
    await animalsPages.notificationView.viewHeader.expectDraftReview();
  });

  test('Save and continue on a page opened by a Change link goes on, and the review shows the changed answer', async ({
    animalsSeededJourney,
    animalsJourney,
    pages,
    animalsPages,
  }) => {
    test.slow();
    const referenceNumber = await animalsSeededJourney.createDraftAtReviewInUi(animalsPages);

    const purposeValue = animalsPages.notificationView.summaryValue(
      animalsPages.notificationView.mainImportReasonCard,
      'Purpose in the market',
    );
    await expect(purposeValue).toContainText('Breeding');
    await animalsPages.notificationView.changeLink('Change main import reason').click();
    await expect(animalsPages.importReason.heading).toBeVisible();
    await animalsPages.importReason.purpose('Research').check();
    await expectSaveAndContinueWalk(
      pages.page,
      referenceNumber,
      [animalsPages.notificationView.slug],
      animalsJourney.saveAndContinueStopsFrom(animalsPages.importReason),
      animalsPages.notificationView,
    );
    await expect(purposeValue).toContainText('Research');
  });

  test('the documents Change link opens Upload documents on the review trail, and Save and continue walks each later page back to the review', async ({
    animalsSeededJourney,
    animalsJourney,
    pages,
    animalsPages,
  }) => {
    test.slow();
    const referenceNumber = await animalsSeededJourney.createDraftAtReviewInUi(animalsPages);

    await animalsPages.notificationView.changeLink('Change document 1').click();
    await expect(animalsPages.accompanyingDocuments.heading).toBeVisible();
    await expectOpenFromReview(pages.page, animalsPages.accompanyingDocuments, referenceNumber, animalsPages.notificationView.slug);
    await expectSaveAndContinueWalk(
      pages.page,
      referenceNumber,
      [animalsPages.notificationView.slug],
      animalsJourney.saveAndContinueStopsFrom(animalsPages.accompanyingDocuments),
      animalsPages.notificationView,
    );
  });

  test('the consignment addresses card Change link opens a page whose Back link opens the review', async ({
    animalsSeededJourney,
    animalsPages,
  }) => {
    test.slow();
    await animalsSeededJourney.createDraftAtReviewInUi(animalsPages);

    await animalsPages.notificationView.changeLink(CONSIGNMENT_ADDRESSES_CHANGE_LINK).click();
    await expect(animalsPages.addresses.heading).toBeVisible();
    await animalsPages.addresses.linkBack.click();
    await animalsPages.notificationView.viewHeader.expectDraftReview();
  });

  test('the documents Change link opens the page with a Back link to the review, which stays after a refusal, after Save and add another and after Remove', async ({
    animalsSeededJourney,
    pages,
    animalsPages,
  }) => {
    test.slow();
    const referenceNumber = await animalsSeededJourney.createDraftAtReviewInUi(animalsPages);
    const reviewUrl = animalsPages.notificationView.expectedUrlPattern(referenceNumber);

    await animalsPages.notificationView.changeLink('Change document 1').click();
    await expect(animalsPages.accompanyingDocuments.heading).toBeVisible();
    await expectOpenFromReview(pages.page, animalsPages.accompanyingDocuments, referenceNumber, animalsPages.notificationView.slug);
    await expect(animalsPages.accompanyingDocuments.linkBack).toHaveAttribute('href', reviewUrl);

    await animalsPages.accompanyingDocuments.documentReference.fill(HEALTH_CERTIFICATE_DOCUMENT_REFERENCE);
    await animalsPages.accompanyingDocuments.saveAndAddAnother.click();

    await expect(animalsPages.accompanyingDocuments.errorSummary).toContainText('Upload a document');
    await expect(animalsPages.accompanyingDocuments.linkBack).toHaveAttribute('href', reviewUrl);

    const reference = `GBHC${Date.now()}`;
    await animalsPages.accompanyingDocuments.fillDocument(reference, DOCUMENT_ISSUE_DATE, fileUploadPaths.safeFile1kbPdf);
    await animalsPages.accompanyingDocuments.saveAndAddAnother.click();
    await expect(animalsPages.accompanyingDocuments.documentRow(reference)).toBeVisible();
    await expect(animalsPages.accompanyingDocuments.linkBack).toHaveAttribute('href', reviewUrl);

    const rows = animalsPages.accompanyingDocuments.addedDocumentRows;
    const countBefore = await rows.count();

    await animalsPages.accompanyingDocuments.removeButton(1).click();
    await expect(rows).toHaveCount(countBefore - 1);
    await expect(animalsPages.accompanyingDocuments.linkBack).toHaveAttribute('href', reviewUrl);

    await animalsPages.accompanyingDocuments.linkBack.click();
    await animalsPages.notificationView.viewHeader.expectDraftReview();
  });
});
