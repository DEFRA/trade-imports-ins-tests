import { Locator } from '@playwright/test';
import { BasePage } from '@page-objects/shared/base-page';
import { opensAtExpectedUrl } from '@page-objects/shared/opens-at-expected-url';
import { DeleteAllNotifications } from '@page-objects/shared/delete-all-notifications';

export class InsAdministrationNotificationsPage extends opensAtExpectedUrl(BasePage) {
  readonly expectedUrl = '/animals/notifications';

  get deleteAll(): DeleteAllNotifications {
    return new DeleteAllNotifications(this.page);
  }

  get heading(): Locator {
    return this.page.getByRole('heading', { level: 1, name: 'Notifications' });
  }

  get inputReferenceNumber(): Locator {
    return this.page.getByRole('textbox', { name: 'Reference number' });
  }

  get btnDeleteByReferenceNumber(): Locator {
    return this.page.getByRole('button', { name: 'Delete notification by' });
  }

  get checkBoxSelectAll(): Locator {
    return this.page.getByRole('checkbox', { name: 'Select all notifications', exact: true });
  }

  get rowCheckboxes(): Locator {
    return this.page.getByRole('checkbox', { name: /^Select notification / });
  }

  get tickedRowCheckboxes(): Locator {
    return this.page.getByRole('checkbox', { name: /^Select notification /, checked: true });
  }

  async currentPageReferences(): Promise<string[]> {
    return this.rowCheckboxes.evaluateAll((checkboxes) => (checkboxes as HTMLInputElement[]).map((checkbox) => checkbox.value));
  }

  get tableRows(): Locator {
    return this.page.getByRole('table').getByRole('row');
  }

  get btnDelete(): Locator {
    return this.page.getByRole('button', { name: 'Delete', exact: true });
  }

  get deleteDialog(): Locator {
    return this.page.getByRole('dialog', { name: 'Are you sure you want to delete the following notifications?' });
  }

  get btnConfirm(): Locator {
    return this.page.getByRole('button', { name: 'Confirm' });
  }

  get btnCancel(): Locator {
    return this.page.getByRole('button', { name: 'Cancel' });
  }

  get pagination(): Locator {
    return this.page.getByRole('navigation', { name: 'Pagination' });
  }

  get resultsCount(): Locator {
    return this.page.getByTestId('results-count');
  }

  async getTotalElements(): Promise<number> {
    await this.waitForPageRendered();

    if ((await this.resultsCount.count()) === 0) {
      return 0;
    }

    const text = (await this.resultsCount.textContent()) ?? '';
    const match = text.match(/(\d+)/);
    if (!match) {
      throw new Error(`Could not parse totalElements from results-count text: "${text}"`);
    }
    return Number(match[1]);
  }

  async deleteByReferenceNumber(): Promise<void> {
    await this.page.waitForLoadState('networkidle');
    await this.btnDeleteByReferenceNumber.click();
  }

  private async waitForPageRendered(): Promise<void> {
    await this.heading.waitFor({ state: 'visible' });
  }

  tableRowByReference(referenceNumber: string): Locator {
    return this.page.getByRole('table').getByRole('row', { name: referenceNumber });
  }

  checkboxNotificationByReference(referenceNumber: string): Locator {
    return this.page.getByRole('checkbox', { name: `Select notification ${referenceNumber}` });
  }

  async openPageShowingNotification(referenceNumber: string, maxPages: number = 10): Promise<void> {
    await this.navigateToAdminPortal(this.expectedUrl);

    const checkbox = this.checkboxNotificationByReference(referenceNumber);
    const nextLink = this.pagination.getByRole('link', { name: 'Next page' });

    for (let visited = 0; visited < maxPages; visited++) {
      await this.waitForPageRendered();
      if (await checkbox.isVisible()) {
        return;
      }
      if (!(await nextLink.isVisible())) {
        throw new Error(`Notification ${referenceNumber} not found; no more pages.`);
      }
      const currentUrl = this.page.url();
      await nextLink.click();
      await this.page.waitForURL((url) => url.toString() !== currentUrl);
    }

    throw new Error(`Notification ${referenceNumber} not found within ${maxPages} pages.`);
  }
}
