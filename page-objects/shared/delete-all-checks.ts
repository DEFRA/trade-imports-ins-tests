import { expect, Locator } from '@playwright/test';
import { timeouts } from '@config/timeouts';
import { DeleteAllNotifications } from '@page-objects/shared/delete-all-notifications';

const CONFIRMATION_WORD = 'DELETEALL';

export async function expectConfirmNeedsTheExactWord(deleteAll: DeleteAllNotifications): Promise<void> {
  await expect(deleteAll.btnConfirm).toBeDisabled();
  for (const nearMiss of ['DELETE', CONFIRMATION_WORD.toLowerCase()]) {
    await deleteAll.inputConfirmationWord.fill(nearMiss);
    await expect(deleteAll.btnConfirm).toBeDisabled();
  }
  await deleteAll.inputConfirmationWord.fill(CONFIRMATION_WORD);
  await expect(deleteAll.btnConfirm).toBeEnabled();
}

export async function expectCancelKeepsEveryNotification(deleteAll: DeleteAllNotifications, listedCount: string): Promise<void> {
  await deleteAll.btnCancel.click();
  await expect(deleteAll.dialog).toBeHidden();
  await deleteAll.reloadList();
  await expect(deleteAll.resultsCount).toHaveText(listedCount);
}

export async function expectConfirmDeletesEveryNotification(
  deleteAll: DeleteAllNotifications,
  successBanner: Locator,
  listedCount: string,
): Promise<void> {
  await deleteAll.inputConfirmationWord.fill(CONFIRMATION_WORD);
  await deleteAll.btnConfirm.click();
  await expect(successBanner).toContainText(`${listedCount} deleted. Redirecting in 3 seconds...`);
  await expect(deleteAll.emptyListMessage).toBeVisible({ timeout: timeouts.medium });
  await expect(deleteAll.btnDeleteAll).toHaveCount(0);
}
