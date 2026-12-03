import { MANDATORY_ANSWERS } from '@domain/animals/constants/journey-options';
import type { AnimalsArrivalDetailsPage } from '@page-objects/animals/arrival-details-page';

export type ArrivalDetailsAnswer = {
  date?: string;
  means?: string;
  port?: string;
  transportId?: string;
  documentReference?: string;
};

/** Answers the arrival page's five questions, from the mandatory answers unless `answer` says otherwise, and leaves the page unsaved. */
export async function fillArrivalDetailsPage(
  arrivalDetails: AnimalsArrivalDetailsPage,
  {
    date = MANDATORY_ANSWERS.arrivalDate,
    means = MANDATORY_ANSWERS.meansOfTransport.display,
    port = MANDATORY_ANSWERS.pointOfEntry.display,
    transportId = MANDATORY_ANSWERS.transportIdentification,
    documentReference = MANDATORY_ANSWERS.transportDocumentReference,
  }: ArrivalDetailsAnswer = {},
): Promise<void> {
  await arrivalDetails.fillArrivalDate(date);
  await arrivalDetails.portOfEntry.choose(port);
  await arrivalDetails.chooseMeansOfTransport(means);
  await arrivalDetails.transportIdentification.fill(transportId);
  await arrivalDetails.transportDocumentReference.fill(documentReference);
}
