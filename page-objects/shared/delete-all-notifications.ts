import { Locator, Page } from '@playwright/test';

export class DeleteAllNotifications {
  constructor(private readonly page: Page) {}

  get btnDeleteAll(): Locator {
    return this.page.getByRole('button', { name: 'Delete all notifications', exact: true });
  }

  get dialog(): Locator {
    return this.page.getByRole('dialog', { name: 'Are you sure you want to delete every notification?' });
  }

  get inputConfirmationWord(): Locator {
    return this.dialog.getByRole('textbox', { name: 'Type DELETEALL to confirm' });
  }

  get btnConfirm(): Locator {
    return this.dialog.getByRole('button', { name: 'Confirm' });
  }

  get btnCancel(): Locator {
    return this.dialog.getByRole('button', { name: 'Cancel' });
  }

  get resultsCount(): Locator {
    return this.page.getByTestId('results-count');
  }

  get emptyListMessage(): Locator {
    return this.page.getByText('There are no notifications.');
  }

  async resultsCountText(): Promise<string> {
    await this.resultsCount.waitFor();
    return (await this.resultsCount.innerText()).trim();
  }

  async openDialog(): Promise<void> {
    await this.page.waitForLoadState('networkidle');
    await this.btnDeleteAll.click();
  }

  async reloadList(): Promise<void> {
    await this.page.reload();
  }
}
