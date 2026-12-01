import { pageLoadWait } from '@config/timeouts';
import type { OriginOptions } from '@domain/animals/constants/journey-options';
import { answerOriginOfImportPage, fillOriginOfImportPage, saveOriginOfImportPage } from '@flows/animals/origin-answers';
import type { JourneyContext } from '@flows/shared/journey-context';
import type { GerminalProductsPages } from '@page-objects';

export class GerminalProductsJourney {
  constructor(
    private readonly germinalProductsPages: GerminalProductsPages,
    private readonly context: JourneyContext,
  ) {}

  async toNotificationList(): Promise<void> {
    await this.germinalProductsPages.dashboard.open();
    await this.germinalProductsPages.dashboard.heading.waitFor(pageLoadWait);
  }

  /** Starts a germinal products notification from the set's own list and returns its reference. */
  async toOriginFromList(): Promise<string> {
    await this.toNotificationList();
    await this.germinalProductsPages.dashboard.btnCreateNewNotification.click();
    return this.recordReferenceOfOpenOrigin();
  }

  async toOriginFromStart(): Promise<string> {
    await this.germinalProductsPages.originOfImport.openFromStart();
    return this.recordReferenceOfOpenOrigin();
  }

  private async recordReferenceOfOpenOrigin(): Promise<string> {
    await this.germinalProductsPages.originOfImport.heading.waitFor(pageLoadWait);
    const referenceNumber = this.germinalProductsPages.originOfImport.referenceNumberFromUrl();
    this.context.recordReferenceNumber(referenceNumber);
    return referenceNumber;
  }

  async fillOriginOfImport(options: OriginOptions = {}): Promise<void> {
    await fillOriginOfImportPage(this.germinalProductsPages.originOfImport, options);
  }

  async saveOriginOfImport(): Promise<void> {
    await saveOriginOfImportPage(this.germinalProductsPages.originOfImport);
  }

  /** Answers and saves origin on the open page. */
  async answerOrigin(options: OriginOptions = {}): Promise<void> {
    await answerOriginOfImportPage(this.germinalProductsPages.originOfImport, options);
  }

  /** Starts from the list, answers origin and opens the overview. */
  async toOverview(options: OriginOptions = {}): Promise<string> {
    const referenceNumber = await this.toOriginFromList();
    await this.answerOrigin(options);
    await this.germinalProductsPages.originOfImport.heading.waitFor({ ...pageLoadWait, state: 'hidden' });
    await this.germinalProductsPages.overview.open(referenceNumber);
    await this.germinalProductsPages.overview.heading.waitFor(pageLoadWait);
    return referenceNumber;
  }

  async openOriginFromOverview(): Promise<void> {
    await this.germinalProductsPages.overview.task('Where is this consignment coming from?').click();
    await this.germinalProductsPages.originOfImport.heading.waitFor(pageLoadWait);
  }
}
