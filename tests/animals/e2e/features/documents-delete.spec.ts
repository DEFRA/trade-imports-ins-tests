import { test, expect } from '@fixtures';
import { fileUploadPaths } from '@resources/file-upload/paths';
import { timestampedReference } from '@utils/timestamped-reference';
import { VETERINARY_CERTIFICATE_DOCUMENT_TYPE_LABEL } from '@domain/animals/constants/document-types';
import { DOCUMENT_ISSUE_DATE } from '@domain/animals/constants/file-upload';

test.describe('Delete document confirmation', { tag: '@compose' }, () => {
  test.beforeEach(async ({ animalsJourney }) => {
    await animalsJourney.toAccompanyingDocuments();
  });

  test('names the document on its own page, and No, cancel returns with it still listed', async ({
    animalsJourney,
    animalsPages,
    pages,
  }) => {
    test.slow();
    const reference = timestampedReference('PWDEL');
    const row = await animalsJourney.uploadScannedDocument(reference);
    const { accompanyingDocuments } = animalsPages;
    const deleteDocument = animalsPages.deleteDocument(await accompanyingDocuments.uploadIdOf(reference));

    await accompanyingDocuments.removeLink(reference).click();

    await expect(deleteDocument.heading).toBeVisible();
    await expect(pages.page).toHaveURL(deleteDocument.expectedUrlPattern(deleteDocument.referenceNumberFromUrl()));
    await expect(deleteDocument.inset).toHaveText('This will remove the document from this notification.');
    await expect(deleteDocument.summaryRow('Document reference')).toContainText(reference);
    await expect(deleteDocument.summaryRow('Document type')).toContainText(VETERINARY_CERTIFICATE_DOCUMENT_TYPE_LABEL);
    await expect(deleteDocument.summaryRow('Date of issue')).toContainText(DOCUMENT_ISSUE_DATE);
    await expect(deleteDocument.summaryRow('File')).toContainText(fileUploadPaths.safeFile1kbPdf.split('/').pop() ?? '');
    await expect(deleteDocument.warning).toBeVisible();

    await deleteDocument.cancelLink.click();

    await expect(accompanyingDocuments.heading).toBeVisible();
    await expect(row).toBeVisible();
  });

  test('Yes, delete removes the document after a reload and stops its file being served', async ({
    animalsJourney,
    animalsPages,
    pages,
  }) => {
    test.slow();
    const reference = timestampedReference('PWDEL');
    const row = await animalsJourney.uploadScannedDocument(reference);
    const fileHref = await animalsPages.accompanyingDocuments.viewFile(1).getAttribute('href');
    if (!fileHref) {
      throw new Error('The uploaded document did not have a view URL');
    }
    const fileUrl = new URL(fileHref, pages.page.url()).toString();
    expect((await pages.page.request.get(fileUrl)).status()).toBe(200);

    await animalsJourney.removeDocument(reference);

    await expect(row).toHaveCount(0);
    await pages.page.reload();
    await expect(animalsPages.accompanyingDocuments.documentRow(reference)).toHaveCount(0);
    expect((await pages.page.request.get(fileUrl)).status()).toBe(404);
  });

  test('refuses a remove posted without the request-forgery token and keeps the document listed', async ({
    animalsJourney,
    animalsPages,
    pages,
  }) => {
    test.slow();
    const reference = timestampedReference('PWDEL');
    const row = await animalsJourney.uploadScannedDocument(reference);
    const uploadId = await animalsPages.accompanyingDocuments.uploadIdOf(reference);
    const FORBIDDEN = 403;
    const forged = await pages.page.request.post(pages.page.url(), { form: { action: `remove:${uploadId}` } });

    expect(forged.status()).toBe(FORBIDDEN);
    await pages.page.reload();
    await expect(row).toBeVisible();
  });
});
