import { expect, Locator, test } from '@playwright/test';
import { timeouts } from '@config/timeouts';
import { DeleteAllNotifications } from '@page-objects/shared/delete-all-notifications';

const CONFIRMATION_WORD = 'DELETEALL';

export async function expectDeleteAllNeedsTheTypedWordThenClearsTheList(
  deleteAll: DeleteAllNotifications,
  successBanner: Locator,
): Promise<void> {
  await expect(deleteAll.resultsCount).toBeVisible();
  const listedCount = (await deleteAll.resultsCount.innerText()).trim();

  await test.step('confirm is refused until the confirmation word is typed exactly', async () => {
    await deleteAll.openDialog();
    await expect(deleteAll.btnConfirm).toBeDisabled();
    for (const nearMiss of ['DELETE', CONFIRMATION_WORD.toLowerCase()]) {
      await deleteAll.inputConfirmationWord.fill(nearMiss);
      await expect(deleteAll.btnConfirm).toBeDisabled();
    }
    await deleteAll.inputConfirmationWord.fill(CONFIRMATION_WORD);
    await expect(deleteAll.btnConfirm).toBeEnabled();
  });

  await test.step('cancelling leaves every notification listed', async () => {
    await deleteAll.btnCancel.click();
    await expect(deleteAll.dialog).toBeHidden();
    await deleteAll.reloadList();
    await expect(deleteAll.resultsCount).toHaveText(listedCount);
  });

  await test.step('confirming deletes every notification and says how many', async () => {
    await deleteAll.openDialog();
    await deleteAll.inputConfirmationWord.fill(CONFIRMATION_WORD);
    await deleteAll.btnConfirm.click();
    await expect(successBanner).toContainText(`${listedCount} deleted. Redirecting in 3 seconds...`);
    await expect(deleteAll.emptyListMessage).toBeVisible({ timeout: timeouts.medium });
    await expect(deleteAll.btnDeleteAll).toHaveCount(0);
  });
}
