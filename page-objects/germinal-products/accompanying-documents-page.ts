import { expect, type Locator, type Page } from '@playwright/test';
import { fileUploadTimeouts } from '@config/file-upload-timeouts';
import { GERMINAL_DOCUMENTS, type GerminalDocumentAnswer } from '@domain/germinal-products/constants/germinal-products-pages';
import { NotificationPage } from '@page-objects/shared/base-page';
import { DatePicker } from '@page-objects/shared/date-picker';
import { SET_BASES, type SetBase } from '@page-objects/shared/sets';
import { DOCUMENT_ISSUE_DATE } from '@domain/germinal-products/constants/file-upload';
import { eicarPdfUpload } from '@utils/eicar-upload';
import { timestampedReference } from '@utils/timestamped-reference';

export class GerminalProductsAccompanyingDocumentsPage extends NotificationPage {
  constructor(page: Page) {
    super(page, 'accompanying-documents');
  }

  protected override get setBase(): SetBase {
    return SET_BASES.germinalProducts;
  }

  get heading(): Locator {
    return this.page.getByRole('heading', { level: 1, name: 'Upload documents' });
  }

  get caption(): Locator {
    return this.page.getByRole('main').locator('.govuk-caption-l');
  }

  async openScanStatus(referenceNumber: string): Promise<void> {
    await this.navigateToService(`${this.expectedUrl(referenceNumber)}/status`);
  }

  get openingParagraph(): Locator {
    return this.page.getByRole('main').locator('p.govuk-body', { hasText: GERMINAL_DOCUMENTS.guidance.opening });
  }

  get otherDocumentsLead(): Locator {
    return this.page.getByRole('main').locator('p.govuk-body', { hasText: GERMINAL_DOCUMENTS.guidance.otherDocumentsLead });
  }

  get otherDocumentsList(): Locator {
    return this.otherDocumentsLead.locator('xpath=following-sibling::ul[1]').getByRole('listitem');
  }

  get additionalDocumentsExpander(): Locator {
    return this.page.getByRole('group').filter({ hasText: GERMINAL_DOCUMENTS.guidance.additionalDocumentsSummary });
  }

  get additionalDocumentsTable(): Locator {
    return this.additionalDocumentsExpander.getByRole('table');
  }

  get documentReference(): Locator {
    return this.page.getByLabel('Document reference');
  }

  get documentType(): Locator {
    return this.page.getByLabel('Document type');
  }

  get documentTypeOptions(): Locator {
    return this.documentType.locator('option');
  }

  get fileUpload(): Locator {
    return this.page.locator('input[type="file"]');
  }

  get fileUploadButton(): Locator {
    return this.page.locator('.govuk-file-upload-button');
  }

  get dateOfIssuePicker(): DatePicker {
    return new DatePicker(this.page, 'accompanyingDocumentDateOfIssue');
  }

  get dateOfIssue(): Locator {
    return this.page.locator('input[name="accompanyingDocumentDateOfIssue"]');
  }

  get saveAndAddAnother(): Locator {
    return this.page.getByRole('button', { name: 'Save and add another' });
  }

  get continueButton(): Locator {
    return this.page.getByRole('button', { name: 'Continue' });
  }

  get fileUploadCard(): Locator {
    return this.page.getByRole('region', { name: 'File upload' });
  }

  get addedDocumentsTable(): Locator {
    return this.fileUploadCard.getByRole('table', { name: 'Documents you have added' });
  }

  get addedDocumentRows(): Locator {
    return this.addedDocumentsTable.locator('tbody tr');
  }

  documentRow(reference: string): Locator {
    return this.page.locator('.govuk-table__row', { hasText: reference });
  }

  removeLink(reference: string): Locator {
    return this.page.getByRole('link', { name: `Remove ${reference}`, exact: true });
  }

  async uploadIdOf(reference: string): Promise<string> {
    const removeHref = await this.removeLink(reference).getAttribute('href');
    const uploadId = removeHref?.match(/accompanying-documents\/([^/]+)\/delete/)?.[1];
    if (!uploadId) {
      throw new Error('The Remove link did not name an upload');
    }
    return uploadId;
  }

  viewFile(index: number): Locator {
    return this.page.getByRole('link', { name: `View file for document ${index}` });
  }

  get fileFieldError(): Locator {
    return this.page.locator('.govuk-form-group', { has: this.fileUpload }).locator('.govuk-error-message');
  }

  get addDocumentRefusedReason(): Locator {
    return this.page.locator('#add-document-error');
  }

  get refreshStatus(): Locator {
    return this.page.getByRole('link', { name: /Refresh/ });
  }

  async uploadDocumentAndWaitForScan(document: GerminalDocumentAnswer): Promise<void> {
    await this.fillDocument(document.reference, document.issueDate, document.filePath, document.type);
    await this.saveAndAddAnother.click();
    await this.waitForScanComplete(document.reference);
  }

  async uploadInfectedDocumentAndWaitForVirusFound(checkWhileScanning: (row: Locator) => Promise<void> = async () => {}): Promise<string> {
    const reference = timestampedReference('PWVIRUS');
    await this.fillDocument(reference, DOCUMENT_ISSUE_DATE, eicarPdfUpload());
    await this.saveAndAddAnother.click();
    const row = this.documentRow(reference);
    await checkWhileScanning(row);
    await expect(row).toContainText('Virus found', { timeout: fileUploadTimeouts.virusScanComplete });
    return reference;
  }

  async waitForScanComplete(reference: string): Promise<void> {
    await this.documentRow(reference)
      .filter({ hasText: 'Check completed' })
      .waitFor({ state: 'visible', timeout: fileUploadTimeouts.virusScanComplete });
  }

  async fillDocument(
    reference: string,
    issueDate: string,
    file: Parameters<Locator['setInputFiles']>[0],
    documentType: string = 'ITAHC',
  ): Promise<void> {
    await this.documentReference.fill(reference);
    await this.documentType.selectOption(documentType);
    await this.dateOfIssue.fill(issueDate);
    await this.fileUpload.setInputFiles(file);
  }
}
