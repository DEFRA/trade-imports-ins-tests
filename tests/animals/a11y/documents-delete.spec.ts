import { test, WCAG_STANDARD } from '@fixtures/a11y';
import { timestampedReference } from '@utils/timestamped-reference';

test.describe(`Accessibility ${WCAG_STANDARD.name}`, { tag: '@a11y' }, () => {
  test('the delete document page has no accessibility violations as it opens', async ({ animalsJourney, animalsPages, runA11yScan }) => {
    test.slow();
    await animalsJourney.toAccompanyingDocuments();
    const reference = timestampedReference('PWDEL');
    await animalsJourney.uploadScannedDocument(reference);

    const deleteDocument = animalsPages.deleteDocument(await animalsPages.accompanyingDocuments.uploadIdOf(reference));
    await animalsPages.accompanyingDocuments.removeLink(reference).click();
    await deleteDocument.heading.waitFor();

    await runA11yScan();
  });
});
