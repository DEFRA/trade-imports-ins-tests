import { pageLoadWait } from '@config/timeouts';
import type { AccompanyingDocumentAnswer } from '@domain/animals/constants/journey-options';
import type { AnimalsAccompanyingDocumentsPage } from '@page-objects/animals/accompanying-documents-page';

/** Waits for Upload documents, then uploads the document and waits for its scan to complete. */
export async function uploadDocumentOnOpenPage(
  documents: AnimalsAccompanyingDocumentsPage,
  document: AccompanyingDocumentAnswer,
): Promise<void> {
  await documents.heading.waitFor(pageLoadWait);
  await documents.uploadDocumentAndWaitForScan(document);
}
