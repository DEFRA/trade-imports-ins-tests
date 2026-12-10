import { test, WCAG_STANDARD } from '@fixtures/a11y';
import { timestampedReference } from '@utils/timestamped-reference';
import { govukFileUploadButtonOnDocuments } from '@page-objects/germinal-products/a11y-exclusions';

test.describe(`Germinal products upload documents accessibility ${WCAG_STANDARD.name}`, { tag: '@a11y' }, () => {
  test('Upload documents in its error state and with a saved document that has scanned clean, and the delete page as it opens, have no accessibility violations', async ({
    germinalProductsJourney,
    germinalProductsPages,
    runA11yScan,
  }) => {
    test.slow();
    await germinalProductsJourney.toDocuments();
    const documents = germinalProductsPages.accompanyingDocuments;

    await test.step('Upload documents with errors', async () => {
      await documents.saveAndAddAnother.click();
      await documents.errorSummary.waitFor();
      await runA11yScan({ exclude: govukFileUploadButtonOnDocuments });
    });

    const reference = timestampedReference('PWA11Y');
    await test.step('Upload documents with a document that has scanned clean', async () => {
      await germinalProductsJourney.uploadScannedDocument(reference);
      await runA11yScan({ exclude: govukFileUploadButtonOnDocuments });
    });

    await test.step('Delete this document as it opens', async () => {
      await germinalProductsJourney.toDeleteDocument(reference);
      await runA11yScan();
    });
  });
});
