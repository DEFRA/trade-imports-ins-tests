import { type Locator, type Page } from '@playwright/test';
import { NotificationPage } from '@page-objects/shared/base-page';
import { rowByKey } from '@page-objects/shared/summary-list';

export class AnimalsDeleteDocumentPage extends NotificationPage {
  constructor(page: Page, uploadId: string) {
    super(page, `accompanying-documents/${uploadId}/delete`);
  }

  get heading(): Locator {
    return this.page.getByRole('heading', { level: 1, name: 'Delete this document?' });
  }

  get inset(): Locator {
    return this.page.getByRole('main').locator('.govuk-inset-text');
  }

  get warning(): Locator {
    return this.page.getByText('This action cannot be undone.', { exact: true });
  }

  get confirmDelete(): Locator {
    return this.page.getByRole('button', { name: 'Yes, delete', exact: true });
  }

  get cancelLink(): Locator {
    return this.page.getByRole('link', { name: 'No, cancel', exact: true });
  }

  summaryRow(key: string): Locator {
    return rowByKey(this.page.getByRole('main'), key);
  }
}
