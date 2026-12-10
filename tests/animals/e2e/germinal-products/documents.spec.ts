import { test, expect } from '@fixtures';
import { GERMINAL_DOCUMENTS, germinalItahcDocument } from '@domain/germinal-products/constants/germinal-products-pages';
import { documentTypeLabelOf } from '@domain/germinal-products/constants/document-types';
import { expectInVisualOrder } from '@page-objects/shared/layout-checks';
import { expectPageNotFound } from '@page-objects/shared/page-not-found';
import { timestampedReference } from '@utils/timestamped-reference';

const UPLOAD_DOCUMENTS_TASK = 'Upload documents';
const FILE_HINT_ITEMS = [
  'files that are smaller than 50MB',
  'PDF, DOC, DOCX, JPEG, JPG, PNG, XLS or XLSX',
  'up to a maximum of 15 files',
  'ZIP files are not allowed for security reasons',
];

test.describe('Germinal products upload documents', () => {
  test('opens from the overview task with the Documents caption, the four fields in order and the four foot controls', async ({
    germinalProductsJourney,
    germinalProductsPages,
  }) => {
    const referenceNumber = await germinalProductsJourney.toDocuments();
    await germinalProductsPages.overview.open(referenceNumber);

    await germinalProductsPages.overview.task(UPLOAD_DOCUMENTS_TASK).click();

    const documents = germinalProductsPages.accompanyingDocuments;
    await expect(documents.heading).toBeVisible();
    await expect(documents.caption).toHaveText('Documents');
    await expectInVisualOrder([documents.documentReference, documents.documentType, documents.dateOfIssue, documents.fileUploadButton]);
    await expect(documents.saveAndAddAnother).toBeVisible();
    await expect(documents.saveAndContinue).toBeVisible();
    await expect(documents.saveAndReturnToOverview).toBeVisible();
    await expect(documents.cancelAndReturnToOverview).toBeVisible();
  });

  test('offers Select one and then the germinal document types in order', async ({ germinalProductsJourney, germinalProductsPages }) => {
    await germinalProductsJourney.toDocuments();

    await expect(germinalProductsPages.accompanyingDocuments.documentTypeOptions).toHaveText([
      GERMINAL_DOCUMENTS.typeSelectText,
      ...GERMINAL_DOCUMENTS.offeredTypeLabels,
    ]);
  });

  test('states the attachment rules in the file hint', async ({ germinalProductsJourney, pages }) => {
    await germinalProductsJourney.toDocuments();

    const hint = pages.page.locator('.govuk-hint', { hasText: 'Your file must be:' });
    await expect(hint.getByRole('listitem')).toHaveText(FILE_HINT_ITEMS);
  });

  test('opens by naming a health certificate, then leads into the other documents and an expander holding the additional documents table', async ({
    germinalProductsJourney,
    germinalProductsPages,
  }) => {
    await germinalProductsJourney.toDocuments();
    const documents = germinalProductsPages.accompanyingDocuments;

    await expect(documents.openingParagraph).toHaveText(GERMINAL_DOCUMENTS.guidance.opening);
    await expect(documents.otherDocumentsLead).toBeVisible();
    await expect(documents.otherDocumentsList).toHaveText(GERMINAL_DOCUMENTS.guidance.otherDocuments);
    await expectInVisualOrder([documents.openingParagraph, documents.otherDocumentsLead, documents.additionalDocumentsExpander]);
    await expect(documents.additionalDocumentsTable).toBeHidden();

    await documents.additionalDocumentsExpander.getByText(GERMINAL_DOCUMENTS.guidance.additionalDocumentsSummary).click();

    await expect(documents.additionalDocumentsTable).toBeVisible();
  });

  test('names each Remove link by the document reference and opens the Delete this document page from it, where No, cancel keeps the document listed', async ({
    germinalProductsJourney,
    germinalProductsPages,
    pages,
  }) => {
    test.slow();
    const { reference, row } = await germinalProductsJourney.toScannedDocument();
    const { accompanyingDocuments } = germinalProductsPages;

    await expect(accompanyingDocuments.removeLink(reference)).toBeVisible();
    const deleteDocument = await germinalProductsJourney.toDeleteDocument(reference);

    await expect(pages.page).toHaveTitle('Delete this document? - Import notification service - GOV.UK');
    await deleteDocument.expectShows({
      reference,
      typeLabel: documentTypeLabelOf(germinalItahcDocument.type),
      issueDate: germinalItahcDocument.issueDate,
      fileName: germinalItahcDocument.filePath.split('/').pop() ?? '',
    });
    await deleteDocument.cancelLink.click();

    await expect(accompanyingDocuments.heading).toBeVisible();
    await expect(row).toBeVisible();
  });

  test('Yes, delete returns to Upload documents without the document, including after a reload', async ({
    germinalProductsJourney,
    germinalProductsPages,
    pages,
  }) => {
    test.slow();
    const { reference, row } = await germinalProductsJourney.toScannedDocument();

    await germinalProductsJourney.removeDocument(reference);

    await expect(row).toHaveCount(0);
    await pages.page.reload();
    await expect(germinalProductsPages.accompanyingDocuments.documentRow(reference)).toHaveCount(0);
  });

  test('refuses a remove posted without the request-forgery token and keeps the document listed', async ({
    germinalProductsJourney,
    germinalProductsPages,
    pages,
  }) => {
    test.slow();
    const { reference, row } = await germinalProductsJourney.toScannedDocument();
    const uploadId = await germinalProductsPages.accompanyingDocuments.uploadIdOf(reference);
    const FORBIDDEN = 403;

    const forged = await pages.page.request.post(pages.page.url(), { form: { action: `remove:${uploadId}` } });

    expect(forged.status()).toBe(FORBIDDEN);
    await pages.page.reload();
    await expect(row).toBeVisible();
  });

  test('lists an added document as scanning and then checked, keeps it after a reload and downloads the file that was attached', async ({
    germinalProductsJourney,
    germinalProductsPages,
    pages,
  }) => {
    test.slow();
    const referenceNumber = await germinalProductsJourney.toDocuments();
    const documents = germinalProductsPages.accompanyingDocuments;
    const reference = 'ITAHC-001';

    await documents.fillDocument(reference, germinalItahcDocument.issueDate, germinalItahcDocument.filePath, germinalItahcDocument.type);
    await documents.saveAndAddAnother.click();
    await expect(documents.documentRow(reference)).toContainText('Scanning for virus');
    await documents.waitForScanComplete(reference);
    await documents.open(referenceNumber);

    await expect(documents.documentRow(reference)).toContainText('Check completed');
    const response = await pages.page.request.get((await documents.viewFile(1).getAttribute('href')) ?? '');
    expect(response.status()).toBe(200);
    expect((await response.body()).subarray(0, 5).toString()).toBe('%PDF-');
  });

  test('refuses Save and add another with nothing entered, listing the four errors in order and repeating each inline', async ({
    germinalProductsJourney,
    germinalProductsPages,
    pages,
  }) => {
    await germinalProductsJourney.toDocuments();
    const documents = germinalProductsPages.accompanyingDocuments;

    await documents.saveAndAddAnother.click();

    const messages = ['Enter a document reference', 'Select a document type', 'Enter a date of issue', 'Upload a document'];
    await expect(documents.errorSummary).toContainText('There is a problem');
    await expect(documents.errorSummary.getByRole('link')).toHaveText(messages);
    for (const message of messages) {
      await expect(pages.page.locator('.govuk-error-message', { hasText: message })).toHaveCount(1);
    }
  });

  test('keeps a germinal notification document off a live animals notification and refuses the live page for a germinal reference', async ({
    animalsJourney,
    animalsPages,
    germinalProductsJourney,
    germinalProductsPages,
    pages,
  }) => {
    test.slow();
    const germinalReference = await germinalProductsJourney.toDocuments();
    const reference = timestampedReference('PW');
    await germinalProductsPages.accompanyingDocuments.uploadDocumentAndWaitForScan({ ...germinalItahcDocument, reference });

    const liveReference = await animalsJourney.startNotification();
    await animalsPages.accompanyingDocuments.open(liveReference);

    await expect(animalsPages.accompanyingDocuments.heading).toBeVisible();
    await expect(animalsPages.accompanyingDocuments.documentRow(reference)).toHaveCount(0);

    await animalsPages.accompanyingDocuments.open(germinalReference);
    await expectPageNotFound(pages.page);
  });
});
