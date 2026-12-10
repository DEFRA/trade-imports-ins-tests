import { expect, type Locator, type Page } from '@playwright/test';
import { NotificationPage } from '@page-objects/shared/base-page';
import { SET_BASES, type SetBase } from '@page-objects/shared/sets';
import { rowByKey } from '@page-objects/shared/summary-list';

export class GerminalProductsDeleteDocumentPage extends NotificationPage {
  constructor(page: Page, uploadId: string) {
    super(page, `accompanying-documents/${uploadId}/delete`);
  }

  protected override get setBase(): SetBase {
    return SET_BASES.germinalProducts;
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

  async expectShows(document: { reference: string; typeLabel: string; issueDate: string; fileName: string }): Promise<void> {
    await expect(this.inset).toHaveText('This will remove the document from this notification.');
    await expect(this.summaryRow('Document reference')).toContainText(document.reference);
    await expect(this.summaryRow('Document type')).toContainText(document.typeLabel);
    await expect(this.summaryRow('Date of issue')).toContainText(document.issueDate);
    await expect(this.summaryRow('File')).toContainText(document.fileName);
    await expect(this.warning).toBeVisible();
  }
}
