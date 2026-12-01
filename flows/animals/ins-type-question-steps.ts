import { pageLoadWait } from '@config/timeouts';
import type { NotificationTypeOption } from '@domain/ins/constants/notification-types';
import type { AnimalsOriginOfImportPage } from '@page-objects/animals/origin-of-import-page';
import type { InsNotificationTypePage } from '@page-objects/ins/notification-type-page';

/** Opens the INS type question and chooses `type`. */
export async function chooseTypeOnInsQuestion(notificationTypePage: InsNotificationTypePage, type: NotificationTypeOption): Promise<void> {
  await notificationTypePage.open();
  await notificationTypePage.chooseNotificationType(type);
}

/** Opens the INS type question, chooses `type` and waits for the origin page it hands over to. */
export async function chooseTypeOnInsQuestionAndWaitForOrigin(
  originOfImport: AnimalsOriginOfImportPage,
  notificationTypePage: InsNotificationTypePage,
  type: NotificationTypeOption,
): Promise<void> {
  await chooseTypeOnInsQuestion(notificationTypePage, type);
  await originOfImport.heading.waitFor(pageLoadWait);
}
