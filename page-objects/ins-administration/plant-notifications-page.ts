import { Locator } from '@playwright/test';
import { BasePage } from '@page-objects/shared/base-page';
import { opensAtExpectedUrl } from '@page-objects/shared/opens-at-expected-url';
import { DeleteAllNotifications } from '@page-objects/shared/delete-all-notifications';

export class InsAdministrationPlantNotificationsPage extends opensAtExpectedUrl(BasePage) {
  readonly expectedUrl = '/plants/notifications';

  get deleteAll(): DeleteAllNotifications {
    return new DeleteAllNotifications(this.page);
  }

  get heading(): Locator {
    return this.page.getByRole('heading', { level: 1, name: 'Plant notifications' });
  }

  get inputReferenceNumber(): Locator {
    return this.page.getByRole('textbox', { name: 'Reference number' });
  }

  get btnDeleteByReferenceNumber(): Locator {
    return this.page.getByRole('button', { name: 'Delete notification by' });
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

  async deleteByReferenceNumber(): Promise<void> {
    await this.page.waitForLoadState('networkidle');
    await this.btnDeleteByReferenceNumber.click();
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
      await this.heading.waitFor({ state: 'visible' });
      if (await checkbox.isVisible()) {
        return;
      }
      if (!(await nextLink.isVisible())) {
        throw new Error(`Plant notification ${referenceNumber} not found; no more pages.`);
      }
      const currentUrl = this.page.url();
      await nextLink.click();
      await this.page.waitForURL((url) => url.toString() !== currentUrl);
    }

    throw new Error(`Plant notification ${referenceNumber} not found within ${maxPages} pages.`);
  }
}
