import { pageLoadWait } from '@config/timeouts';
import { CONSIGNMENT_ADDRESSES } from '@domain/animals/constants/consignment-addresses-page';
import { MANDATORY_ANSWERS, type OriginOptions, type PartyAnswers } from '@domain/animals/constants/journey-options';
import { answerOriginOfImportPage, fillOriginOfImportPage, saveOriginOfImportPage } from '@flows/animals/origin-answers';
import {
  addPartiesThroughPickers,
  fivePartyAnswers,
  openInsAddAddressFromPicker,
  openPartyPickerFromAddresses,
  type PartyAnswer,
} from '@flows/animals/party-answers';
import type { JourneyContext } from '@flows/shared/journey-context';
import type { GerminalProductsPages } from '@page-objects';
import type { PartyRole } from '@page-objects/animals/addresses-page';
import type { InsAddressBookAddPage } from '@page-objects/ins/address-book/add-page';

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

  async openConsignmentAddressesFromOverview(): Promise<void> {
    await this.germinalProductsPages.overview.task(CONSIGNMENT_ADDRESSES).click();
    await this.germinalProductsPages.addresses.heading.waitFor(pageLoadWait);
  }

  async toConsignmentAddresses(): Promise<string> {
    const referenceNumber = await this.toOverview();
    await this.openConsignmentAddressesFromOverview();
    return referenceNumber;
  }

  async openPartyPicker(role: PartyRole): Promise<void> {
    await openPartyPickerFromAddresses(this.germinalProductsPages, role);
  }

  async toPartyPicker(role: PartyRole): Promise<string> {
    const referenceNumber = await this.toConsignmentAddresses();
    await this.openPartyPicker(role);
    return referenceNumber;
  }

  async addFiveParties(names: PartyAnswers = MANDATORY_ANSWERS.parties): Promise<void> {
    await this.addParties(fivePartyAnswers(names));
  }

  async addParties(parties: PartyAnswer[]): Promise<void> {
    await addPartiesThroughPickers(this.germinalProductsPages, parties);
  }

  async toInsAddAddressFromPicker(addressBookAdd: InsAddressBookAddPage, role: PartyRole): Promise<string> {
    const referenceNumber = await this.toPartyPicker(role);
    await openInsAddAddressFromPicker(this.germinalProductsPages, addressBookAdd, role);
    return referenceNumber;
  }
}
