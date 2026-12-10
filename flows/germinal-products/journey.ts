import type { Locator } from '@playwright/test';
import { pageLoadWait } from '@config/timeouts';
import {
  GERMINAL_OVERVIEW,
  type GerminalDocumentAnswer,
  type GerminalOriginAnswers,
  type GerminalPartyAnswers,
  germinalAnswers,
  germinalCattleLine,
  germinalCommodityAnswers,
  germinalIdentificationAnswers,
  germinalItahcDocument,
} from '@domain/germinal-products/constants/germinal-products-pages';
import { importReasons } from '@domain/germinal-products/constants/import-reasons';
import { internalMarketPurposes } from '@domain/germinal-products/constants/internal-market-purposes';
import { type CommodityLine } from '@domain/germinal-products/constants/commodity-lines';
import { type MeansOfTransport, meansOfTransport } from '@domain/germinal-products/constants/means-of-transport';
import { type PointOfEntry } from '@domain/germinal-products/constants/point-of-entries';
import { GERMINAL_PRODUCTS } from '@domain/ins/constants/notification-types';
import type { JourneyContext } from '@flows/shared/journey-context';
import type { GerminalProductsPages } from '@page-objects';
import type { PartyRole } from '@page-objects/germinal-products/addresses-page';
import type { GerminalProductsDeleteDocumentPage } from '@page-objects/germinal-products/delete-document-page';
import type { GerminalProductsPartyPickerPage } from '@page-objects/germinal-products/party-picker-page';
import type { InsAddressBookAddPage } from '@page-objects/ins/address-book/add-page';
import type { InsNotificationTypePage } from '@page-objects/ins/notification-type-page';
import { timestampedReference } from '@utils/timestamped-reference';

type GerminalLineAnswers = ReadonlyArray<{ readonly line: CommodityLine; readonly quantity: string }>;

type ArrivalDetailsAnswer = {
  date?: string;
  means?: string;
  port?: string;
  transportId?: string;
  documentReference?: string;
};

type PartyAnswer = [role: PartyRole, name: string];

type PartyPickerKey = 'consignorSelection' | 'destinationSelection' | 'placeOfOriginSelection' | 'consigneeSelection' | 'importerSelection';

const PARTY_PICKER_KEYS: Record<PartyRole, PartyPickerKey> = {
  Consignor: 'consignorSelection',
  'Place of destination': 'destinationSelection',
  'Place of origin': 'placeOfOriginSelection',
  Consignee: 'consigneeSelection',
  Importer: 'importerSelection',
};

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
    return this.recordReferenceOfOriginPage();
  }

  async toOriginFromStart(): Promise<string> {
    await this.germinalProductsPages.originOfImport.openFromStart();
    return this.recordReferenceOfOriginPage();
  }

  /** Chooses Germinal products on the INS question, lands on the germinal products origin page it hands over to and returns the new notification's reference. */
  async startGerminalProductsNotificationFromInsTypeQuestion(notificationTypePage: InsNotificationTypePage): Promise<string> {
    await notificationTypePage.open();
    await notificationTypePage.chooseNotificationType(GERMINAL_PRODUCTS);
    return this.recordReferenceOfOriginPage();
  }

  async backToInsTypeQuestion(): Promise<void> {
    await this.germinalProductsPages.originOfImport.followBackToInsTypeQuestion();
  }

  /** Starts a germinal products draft from the INS question, follows origin's Back link to the question and returns the draft's reference. */
  async toInsTypeQuestionFromNewGerminalProductsOrigin(notificationTypePage: InsNotificationTypePage): Promise<string> {
    const reference = await this.startGerminalProductsNotificationFromInsTypeQuestion(notificationTypePage);
    await this.backToInsTypeQuestion();
    return reference;
  }

  /** Starts a germinal products draft from the INS question, answers origin, reopens it, follows Back to the question and returns the draft's reference. */
  async toInsTypeQuestionFromAnsweredGerminalProductsNotification(notificationTypePage: InsNotificationTypePage): Promise<string> {
    const reference = await this.startGerminalProductsNotificationFromInsTypeQuestion(notificationTypePage);
    await this.answerOriginAndWaitForNextPage();
    await this.reopenInsTypeQuestionFromOrigin(reference);
    return reference;
  }

  /** Opens the notification's origin page as reached from INS and follows Back to the INS question. */
  async reopenInsTypeQuestionFromOrigin(reference: string): Promise<void> {
    await this.germinalProductsPages.originOfImport.openOnTrail(reference, ['ins']);
    await this.backToInsTypeQuestion();
  }

  /** Waits for the origin page and returns the reference number of the notification it belongs to. */
  async recordReferenceOfOriginPage(): Promise<string> {
    await this.germinalProductsPages.originOfImport.heading.waitFor(pageLoadWait);
    const referenceNumber = this.germinalProductsPages.originOfImport.referenceNumberFromUrl();
    this.context.recordReferenceNumber(referenceNumber);
    return referenceNumber;
  }

  /** Answers the origin page's questions, from the germinal answers unless `options` say otherwise, and leaves the page unsaved. */
  async fillOriginOfImport(options: GerminalOriginAnswers = {}): Promise<void> {
    const originOfImport = this.germinalProductsPages.originOfImport;
    await originOfImport.country.choose((options.countryCode ?? germinalAnswers.countryCode).display);
    const requiresRegionCode = options.requiresRegionCode ?? germinalAnswers.requiresRegionCode;
    await originOfImport.radioRequiresOriginCode(requiresRegionCode).check();
    if (requiresRegionCode === 'Yes') {
      await originOfImport.regionCode.fill(options.regionCode ?? germinalAnswers.regionCode);
    }
    if (options.internalReference) {
      await originOfImport.internalReference.fill(options.internalReference);
    }
  }

  async saveOriginOfImport(): Promise<void> {
    await this.germinalProductsPages.originOfImport.saveAndContinue.click();
  }

  /** Answers and saves origin on the open page. */
  async answerOrigin(options: GerminalOriginAnswers = {}): Promise<void> {
    await this.fillOriginOfImport(options);
    await this.saveOriginOfImport();
  }

  /** Answers and saves origin, then waits for the browser to leave the origin page. */
  async answerOriginAndWaitForNextPage(options: GerminalOriginAnswers = {}): Promise<void> {
    await this.answerOrigin(options);
    await this.germinalProductsPages.originOfImport.heading.waitFor({ ...pageLoadWait, state: 'hidden' });
  }

  /** Starts from the list, answers origin and opens the overview. */
  async toOverview(options: GerminalOriginAnswers = {}): Promise<string> {
    const referenceNumber = await this.toOriginFromList();
    await this.answerOriginAndWaitForNextPage(options);
    await this.germinalProductsPages.overview.open(referenceNumber);
    await this.germinalProductsPages.overview.heading.waitFor(pageLoadWait);
    return referenceNumber;
  }

  /** Starts from the list, answers origin and waits for What are you importing?. */
  async toCommodities(): Promise<string> {
    const referenceNumber = await this.toOriginFromList();
    await this.answerOriginAndWaitForNextPage();
    await this.germinalProductsPages.commoditySelection.heading.waitFor(pageLoadWait);
    return referenceNumber;
  }

  /** Searches for each line, ticks it and saves, then waits for Main import reason. */
  async answerCommodities(lines: CommodityLine[] = [germinalCattleLine]): Promise<void> {
    await this.germinalProductsPages.commoditySelection.searchAndCheckSpecies(lines);
    await this.germinalProductsPages.commoditySelection.saveAndContinue.click();
    await this.germinalProductsPages.importReason.heading.waitFor(pageLoadWait);
  }

  /** Starts from the list, answers origin and What are you importing? and waits for Main import reason. */
  async toImportReason(): Promise<string> {
    const referenceNumber = await this.toCommodities();
    await this.answerCommodities();
    return referenceNumber;
  }

  /** Chooses Internal market with Breeding on the open page, saves and waits for Commodity details. */
  async answerImportReason(): Promise<void> {
    await this.germinalProductsPages.importReason.reason(importReasons.internalMarket.display).check();
    await this.germinalProductsPages.importReason.purpose(internalMarketPurposes.breeding.display).check();
    await this.germinalProductsPages.importReason.saveAndContinue.click();
    await this.germinalProductsPages.consignmentDetails.heading.waitFor(pageLoadWait);
  }

  /** Starts from the list, answers origin, What are you importing? and Main import reason and waits for Commodity details. */
  async toConsignmentDetails(lines: CommodityLine[] = [germinalCattleLine]): Promise<string> {
    const referenceNumber = await this.toCommodities();
    await this.answerCommodities(lines);
    await this.answerImportReason();
    return referenceNumber;
  }

  async answerQuantities(lines: CommodityLine[] = [germinalCattleLine]): Promise<void> {
    await this.answerQuantitiesPerLine(lines.map((line) => ({ line, quantity: germinalCommodityAnswers.quantity })));
  }

  /** Fills each line's own quantity, saves and waits for Identification details. */
  async answerQuantitiesPerLine(answers: GerminalLineAnswers): Promise<void> {
    const details = this.germinalProductsPages.consignmentDetails;
    for (const { line, quantity } of answers) {
      await details.fillQuantityFor(line, quantity);
    }
    await details.saveAndContinue.click();
    await this.germinalProductsPages.identification.heading.waitFor(pageLoadWait);
  }

  /** Fills every Commodity details question for one species, saves and waits for Identification details. */
  async answerCommodityDetails(
    line: CommodityLine,
    answers: { quantity: string; packages: string; weight: string; temperature: string },
  ): Promise<void> {
    const details = this.germinalProductsPages.consignmentDetails;
    await details.fillQuantityFor(line, answers.quantity);
    await details.fillPackagesFor(line, answers.packages);
    await details.fillWeightFor(line, answers.weight);
    await details.temperature(answers.temperature).check();
    await details.saveAndContinue.click();
    await this.germinalProductsPages.identification.heading.waitFor(pageLoadWait);
  }

  /** Adds each country on the open transit countries page, saves and waits for the transporter list. */
  async answerTransitCountries(countries: string[]): Promise<void> {
    for (const country of countries) {
      await this.germinalProductsPages.transitedCountries.addCountry(country);
    }
    await this.passTransitCountries();
  }

  /** Starts from the list and answers every earlier page, then waits for Identification details. */
  async toIdentification(lines: CommodityLine[] = [germinalCattleLine]): Promise<string> {
    const referenceNumber = await this.toConsignmentDetails(lines);
    await this.answerQuantities(lines);
    return referenceNumber;
  }

  /** Saves Identification details as it stands and waits for arrival details. */
  async passIdentification(): Promise<void> {
    await this.germinalProductsPages.identification.saveAndContinue.click();
    await this.germinalProductsPages.arrivalDetails.heading.waitFor(pageLoadWait);
  }

  /** Starts from the list and answers every earlier page, then waits for arrival details. */
  async toArrivalDetails(lines: CommodityLine[] = [germinalCattleLine]): Promise<string> {
    const referenceNumber = await this.toIdentification(lines);
    const identification = this.germinalProductsPages.identification;
    await identification.fillDonorForSpeciesUpTo(await identification.donor.count(), germinalIdentificationAnswers.donor);
    await this.passIdentification();
    return referenceNumber;
  }

  /** Answers the open arrival page's five questions, from the germinal answers unless `answer` says otherwise, and leaves the page unsaved. */
  async fillArrivalDetails({
    date = germinalAnswers.arrivalDate,
    means = germinalAnswers.meansOfTransport.display,
    port = germinalAnswers.pointOfEntry.display,
    transportId = germinalAnswers.transportIdentification,
    documentReference = germinalAnswers.transportDocumentReference,
  }: ArrivalDetailsAnswer = {}): Promise<void> {
    const arrivalDetails = this.germinalProductsPages.arrivalDetails;
    await arrivalDetails.fillArrivalDate(date);
    await arrivalDetails.portOfEntry.choose(port);
    await arrivalDetails.chooseMeansOfTransport(means);
    await arrivalDetails.transportIdentification.fill(transportId);
    await arrivalDetails.transportDocumentReference.fill(documentReference);
  }

  /** Fills arrival details by the means given, saves with Save and continue and returns once the browser leaves the page. */
  async answerArrivalDetails(
    means: MeansOfTransport = meansOfTransport.airplane,
    port: PointOfEntry = germinalAnswers.pointOfEntry,
  ): Promise<void> {
    await this.fillArrivalDetails({ means: means.display, port: port.display });
    await this.germinalProductsPages.arrivalDetails.saveAndContinue.click();
    await this.germinalProductsPages.arrivalDetails.heading.waitFor({ ...pageLoadWait, state: 'hidden' });
  }

  /** Answers every earlier page, then arrival details by the means given, and waits for the page Save and continue opens. */
  async toTransitCountries(): Promise<string> {
    const referenceNumber = await this.toArrivalDetails();
    await this.answerArrivalDetails(meansOfTransport.roadVehicle);
    await this.germinalProductsPages.transitedCountries.heading.waitFor(pageLoadWait);
    return referenceNumber;
  }

  /** Answers every earlier page, then arrival details by air, and waits for the transporter list. */
  async toTransporters(): Promise<string> {
    const referenceNumber = await this.toArrivalDetails();
    await this.answerArrivalDetails(meansOfTransport.airplane);
    await this.germinalProductsPages.transporter.heading.waitFor(pageLoadWait);
    return referenceNumber;
  }

  /** Chooses the transporter every walk uses and waits for Upload documents. */
  async answerTransporter(): Promise<void> {
    await this.germinalProductsPages.transporter.transporter(germinalAnswers.transporter.display).check();
    await this.germinalProductsPages.transporter.saveAndContinue.click();
    await this.germinalProductsPages.accompanyingDocuments.heading.waitFor(pageLoadWait);
  }

  /** Saves the transit countries page as it stands and waits for the transporter list. */
  async passTransitCountries(): Promise<void> {
    await this.germinalProductsPages.transitedCountries.saveAndContinue.click();
    await this.germinalProductsPages.transporter.heading.waitFor(pageLoadWait);
  }

  /** Answers every earlier page, arrival details by air and the transporter, and waits for Upload documents. */
  async toDocuments(): Promise<string> {
    const referenceNumber = await this.toTransporters();
    await this.answerTransporter();
    return referenceNumber;
  }

  /** Uploads a document under the reference and waits for its scan to finish, then returns its row. */
  async uploadScannedDocument(reference: string = timestampedReference('PW')): Promise<Locator> {
    await this.germinalProductsPages.accompanyingDocuments.uploadDocumentAndWaitForScan({ ...germinalItahcDocument, reference });
    return this.germinalProductsPages.accompanyingDocuments.documentRow(reference);
  }

  /** Opens Upload documents on a new notification and uploads a scanned document under a new reference, then returns the reference and its row. */
  async toScannedDocument(): Promise<{ reference: string; row: Locator }> {
    await this.toDocuments();
    const reference = timestampedReference('PW');
    const row = await this.uploadScannedDocument(reference);
    return { reference, row };
  }

  /** Opens the document's Delete this document page from its Remove link and waits for the page's heading. */
  async toDeleteDocument(reference: string): Promise<GerminalProductsDeleteDocumentPage> {
    const { accompanyingDocuments } = this.germinalProductsPages;
    const deleteDocument = this.germinalProductsPages.deleteDocument(await accompanyingDocuments.uploadIdOf(reference));
    await accompanyingDocuments.removeLink(reference).click();
    await deleteDocument.heading.waitFor(pageLoadWait);
    return deleteDocument;
  }

  /** Removes the document through its Delete this document page and waits for Upload documents. */
  async removeDocument(reference: string): Promise<void> {
    const deleteDocument = await this.toDeleteDocument(reference);
    await deleteDocument.confirmDelete.click();
    await this.germinalProductsPages.accompanyingDocuments.heading.waitFor(pageLoadWait);
  }

  /** Saves Upload documents as it stands and waits for the consignment addresses page. */
  async passDocuments(): Promise<void> {
    await this.germinalProductsPages.accompanyingDocuments.saveAndContinue.click();
    await this.germinalProductsPages.addresses.heading.waitFor(pageLoadWait);
  }

  /** Answers arrival details by air, the transporter and, when one is given, a document, then waits for the consignment addresses page. */
  async answerTransportAndDocuments(document?: GerminalDocumentAnswer): Promise<void> {
    await this.answerArrivalDetails(meansOfTransport.airplane);
    await this.germinalProductsPages.transporter.heading.waitFor(pageLoadWait);
    await this.answerTransporter();
    if (document) {
      await this.germinalProductsPages.accompanyingDocuments.heading.waitFor(pageLoadWait);
      await this.germinalProductsPages.accompanyingDocuments.uploadDocumentAndWaitForScan(document);
    }
    await this.passDocuments();
  }

  async openOriginFromOverview(): Promise<void> {
    await this.germinalProductsPages.overview.task(GERMINAL_OVERVIEW.originTask).click();
    await this.germinalProductsPages.originOfImport.heading.waitFor(pageLoadWait);
  }

  async openConsignmentAddressesFromOverview(): Promise<void> {
    await this.germinalProductsPages.overview.task(GERMINAL_OVERVIEW.consignmentAddressesTask).click();
    await this.germinalProductsPages.addresses.heading.waitFor(pageLoadWait);
  }

  async toConsignmentAddresses(): Promise<string> {
    const referenceNumber = await this.toOverview();
    await this.openConsignmentAddressesFromOverview();
    return referenceNumber;
  }

  partyPicker(role: PartyRole): GerminalProductsPartyPickerPage {
    return this.germinalProductsPages[PARTY_PICKER_KEYS[role]];
  }

  async openPartyPicker(role: PartyRole): Promise<void> {
    await this.germinalProductsPages.addresses.addParty(role).click();
    await this.partyPicker(role).heading.waitFor(pageLoadWait);
  }

  async toPartyPicker(role: PartyRole): Promise<string> {
    const referenceNumber = await this.toConsignmentAddresses();
    await this.openPartyPicker(role);
    return referenceNumber;
  }

  async addFiveParties(names: GerminalPartyAnswers = germinalAnswers.parties): Promise<void> {
    await this.addParties([
      ['Consignor', names.consignor],
      ['Place of destination', names.placeOfDestination],
      ['Place of origin', names.placeOfOrigin],
      ['Consignee', names.consignee],
      ['Importer', names.importer],
    ]);
  }

  /** Chooses each party through its picker, from the open addresses page, saving back to the addresses page each time. */
  async addParties(parties: PartyAnswer[]): Promise<void> {
    for (const [role, name] of parties) {
      const picker = this.partyPicker(role);
      await this.germinalProductsPages.addresses.addParty(role).click();
      await picker.select(name);
      await picker.saveAndContinue.click();
      await this.germinalProductsPages.addresses.heading.waitFor(pageLoadWait);
    }
  }

  async toInsAddAddressFromPicker(addressBookAdd: InsAddressBookAddPage, role: PartyRole): Promise<string> {
    const referenceNumber = await this.toPartyPicker(role);
    await this.partyPicker(role).addNewAddress.click();
    await addressBookAdd.completeSignInIfRequested();
    await addressBookAdd.heading.waitFor(pageLoadWait);
    return referenceNumber;
  }

  /** Starts from the list and answers every germinal page, leaving the notification complete only when `identifiedSpecies` covers every line. */
  async toEveryPageAnswered(lines: CommodityLine[] = [germinalCattleLine], { identifiedSpecies = lines.length } = {}): Promise<string> {
    const referenceNumber = await this.toIdentification(lines);
    await this.germinalProductsPages.identification.fillDonorForSpeciesUpTo(identifiedSpecies, germinalIdentificationAnswers.donor);
    await this.passIdentification();
    await this.answerTransportAndDocuments();
    await this.addFiveParties();
    return referenceNumber;
  }

  async openReviewFromOverview(referenceNumber: string): Promise<void> {
    await this.germinalProductsPages.overview.open(referenceNumber);
    await this.germinalProductsPages.overview.reviewAndSubmitButton.click();
    await this.germinalProductsPages.notificationView.heading.waitFor(pageLoadWait);
  }

  /** Answers every germinal page and opens the review from Review and submit on the overview. */
  async toReview(lines: CommodityLine[] = [germinalCattleLine], options: { identifiedSpecies?: number } = {}): Promise<string> {
    const referenceNumber = await this.toEveryPageAnswered(lines, options);
    await this.openReviewFromOverview(referenceNumber);
    return referenceNumber;
  }

  /** Answers every Commodity details question and every Identification details field for one species, adds the parties and opens the review. */
  async toReviewWithEveryAnswer(line: CommodityLine = germinalCattleLine): Promise<string> {
    const referenceNumber = await this.toConsignmentDetails([line]);
    await this.answerCommodityDetails(line, {
      quantity: germinalCommodityAnswers.quantity,
      packages: germinalCommodityAnswers.packages,
      weight: germinalCommodityAnswers.decimalWeight,
      temperature: germinalCommodityAnswers.temperature,
    });
    await this.germinalProductsPages.identification.fillAnswers(germinalIdentificationAnswers);
    await this.passIdentification();
    await this.answerTransportAndDocuments();
    await this.addFiveParties();
    await this.openReviewFromOverview(referenceNumber);
    return referenceNumber;
  }

  /** Opens the review of a complete notification and follows Continue to the declaration. */
  async toDeclaration(lines: CommodityLine[] = [germinalCattleLine], options: { identifiedSpecies?: number } = {}): Promise<string> {
    const referenceNumber = await this.toReview(lines, options);
    await this.continueFromReviewToDeclaration();
    return referenceNumber;
  }

  /** Follows Continue on the open review and waits for the declaration. */
  async continueFromReviewToDeclaration(): Promise<void> {
    await this.germinalProductsPages.notificationView.continueButton.click();
    await this.germinalProductsPages.declaration.heading.waitFor(pageLoadWait);
  }

  /** Confirms the declaration and waits for the confirmation page. */
  async toConfirmation(lines: CommodityLine[] = [germinalCattleLine]): Promise<string> {
    const referenceNumber = await this.toDeclaration(lines);
    await this.confirmDeclaration();
    return referenceNumber;
  }

  /** Ticks the declaration on the open page, continues and waits for the confirmation page. */
  async confirmDeclaration(): Promise<void> {
    await this.germinalProductsPages.declaration.confirmation.check();
    await this.germinalProductsPages.declaration.continueButton.click();
    await this.germinalProductsPages.confirmation.heading.waitFor(pageLoadWait);
  }

  /** Answers every germinal page, Temperature included, submits the notification and opens its view. */
  async toSubmittedView(): Promise<string> {
    const referenceNumber = await this.toReviewWithEveryAnswer();
    await this.submitFromReviewAndOpenView(referenceNumber);
    return referenceNumber;
  }

  /** Answers every germinal page for each line with its own quantity, submits the notification and opens its view. */
  async toSubmittedViewOfLines(answers: GerminalLineAnswers): Promise<string> {
    const referenceNumber = await this.toConsignmentDetails(answers.map(({ line }) => line));
    await this.answerQuantitiesPerLine(answers);
    await this.germinalProductsPages.identification.fillDonorForSpeciesUpTo(answers.length, germinalIdentificationAnswers.donor);
    await this.passIdentification();
    await this.answerTransportAndDocuments();
    await this.addFiveParties();
    await this.openReviewFromOverview(referenceNumber);
    await this.submitFromReviewAndOpenView(referenceNumber);
    return referenceNumber;
  }

  private async submitFromReviewAndOpenView(referenceNumber: string): Promise<void> {
    await this.continueFromReviewToDeclaration();
    await this.confirmDeclaration();
    await this.germinalProductsPages.notificationView.open(referenceNumber);
    await this.germinalProductsPages.notificationView.viewHeader.reference.waitFor(pageLoadWait);
  }

  private toSubmittedViewOf(answers?: GerminalLineAnswers): Promise<string> {
    return answers ? this.toSubmittedViewOfLines(answers) : this.toSubmittedView();
  }

  /** Opens a submitted notification's view and follows Amend this notification to its confirmation page. */
  async toAmendConfirmation(answers?: GerminalLineAnswers): Promise<string> {
    const referenceNumber = await this.toSubmittedViewOf(answers);
    await this.germinalProductsPages.notificationView.viewHeader.btnAmend.click();
    await this.germinalProductsPages.notificationAmend.heading.waitFor(pageLoadWait);
    return referenceNumber;
  }

  /** Confirms the amendment on the open confirmation page and waits for the review being amended. */
  async confirmAmend(): Promise<void> {
    await this.germinalProductsPages.notificationAmend.confirmAmend.click();
    await this.germinalProductsPages.notificationView.continueButton.waitFor(pageLoadWait);
  }

  /** Starts an amendment of a submitted notification and waits for the review being amended. */
  async toAmendReview(): Promise<string> {
    const referenceNumber = await this.toAmendConfirmation();
    await this.confirmAmend();
    return referenceNumber;
  }

  /** Starts an amendment and follows the overview's Cancel amend link to the cancel-amendment page. */
  async toCancelAmendConfirmation(): Promise<string> {
    const referenceNumber = await this.toAmendReview();
    await this.germinalProductsPages.overview.open(referenceNumber);
    await this.germinalProductsPages.overview.stripCancelAmend.click();
    await this.germinalProductsPages.notificationCancelAmend.heading.waitFor(pageLoadWait);
    return referenceNumber;
  }

  /** Opens a submitted notification's view and follows Delete to its confirmation page. */
  async toDeleteConfirmation(answers?: GerminalLineAnswers): Promise<string> {
    const referenceNumber = await this.toSubmittedViewOf(answers);
    await this.germinalProductsPages.notificationView.viewHeader.btnDelete.click();
    await this.germinalProductsPages.deleteNotification.heading.waitFor(pageLoadWait);
    return referenceNumber;
  }

  /** Posts a copy request for a reference no notification holds, from the Copy as new form of a listed notification. */
  async requestCopyOfUnknownReference(listedReference: string, unknownReference: string): Promise<void> {
    await this.toNotificationList();
    await this.germinalProductsPages.dashboard.searchForReference(listedReference);
    const copyButton = this.germinalProductsPages.dashboard.copyAsNew(listedReference);
    await copyButton.evaluate((button, unknown) => {
      const form = button.closest('form');
      if (form) {
        form.action = form.action.replace(/notifications\/[^/]+\/copy/, `notifications/${unknown}/copy`);
      }
    }, unknownReference);
    await copyButton.click();
  }
}
