import { pinText } from '@fixtures/visual';
import type { ViewHeader } from '@page-objects/animals/view-header';

export async function pinDraftViewHeader(viewHeader: ViewHeader): Promise<void> {
  await pinText(viewHeader.reference, 'GBN-AG-26-AAAAAA');
  await pinText(viewHeader.notificationReferenceValue, 'GBN-AG-26-AAAAAA');
  await pinText(viewHeader.dateCreated, 'Date created: 1 January 2026');
}
