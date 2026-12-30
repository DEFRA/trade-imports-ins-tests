import { randomUUID } from 'node:crypto';
import type { AddressBookApiClient } from '@adapters/http/address-book-api-client';
import { TRANSPORTERS_A_PAGE } from '@domain/animals/constants/transporters';
import { addressBookCommercialTransporterRequest } from '@domain/ins/constants/address-book-transporters';
import { CONSIGNMENT_ADDRESSES } from '@domain/animals/constants/consignment-addresses-page';
import { pageLoadWait } from '@config/timeouts';
import { type Locator, expect, test } from '@playwright/test';
import type { A11yScanOptions } from '@utils/a11y-utils';
import type { AnimalsPages, SharedPages } from '@page-objects';
import type { SaveAndContinueStop } from '@page-objects/shared/journey-checks';
import type { InsAddressBookAddPage } from '@page-objects/ins/address-book/add-page';
import type { InsNotificationTypePage } from '@page-objects/ins/notification-type-page';
import { LIVE_ANIMALS, type NotificationTypeOption } from '@domain/ins/constants/notification-types';
import type { PartyRole } from '@page-objects/animals/addresses-page';
import type { AnimalsPartyPickerPage } from '@page-objects/animals/party-picker-page';
import type { CommercialTransporterDetails } from '@page-objects/animals/commercial-transporter-page';
import type { PrivateTransporterDetails } from '@page-objects/animals/private-transporter-page';
import {
  ALL_ANSWERS,
  MANDATORY_ANSWERS,
  assertConsistentAnswers,
  type AccompanyingDocumentAnswer,
  type CphAnswer,
  type NotificationAnswers,
  type OriginOptions,
  type PartyAnswers,
} from '@domain/animals/constants/journey-options';
import {
  MANDATORY_COMMODITY_LINES,
  type CommodityLineAnswer,
  type PermanentAddressAnswer,
} from '@domain/animals/constants/journey-commodity-line-answers';
import { certificationPurposes } from '@domain/animals/constants/certification-purposes';
import { internalMarketPurposes } from '@domain/animals/constants/internal-market-purposes';
import { IMPORT_REASON_TASK } from '@domain/animals/constants/import-reason-page';
import { COMMODITY_TASK, ORIGIN_TASK } from '@domain/animals/constants/overview-tasks';
import { meansOfTransport } from '@domain/animals/constants/means-of-transport';
import { DEFAULT_REGION_CODE } from '@domain/animals/constants/origin-page';
import { pointOfEntries } from '@domain/animals/constants/point-of-entries';
import { fileUploadPaths } from '@resources/file-upload/paths';
import { getRelativeAppDateText } from '@utils/date-utils';
import { timestampedReference } from '@utils/timestamped-reference';
import type { JourneyContext } from '@flows/shared/journey-context';
import { countryCodes } from '@domain/animals/constants/country-codes';
import { commodityLines, type CommodityLine } from '@domain/animals/constants/commodity-lines';
import { importReasons } from '@domain/animals/constants/import-reasons';
import { yesNoValues } from '@domain/shared/constants/yes-no-values';

export type ArrivalDetailsAnswer = {
  date?: string;
  means?: string;
  port?: string;
  transportId?: string;
  documentReference?: string;
};

type PartyPickerKey = 'consignorSelection' | 'destinationSelection' | 'placeOfOriginSelection' | 'consigneeSelection' | 'importerSelection';

type PartyAnswer = [role: PartyRole, name: string];

const PARTY_PICKER_KEYS: Record<PartyRole, PartyPickerKey> = {
  Consignor: 'consignorSelection',
  'Place of destination': 'destinationSelection',
  'Place of origin': 'placeOfOriginSelection',
  Consignee: 'consigneeSelection',
  Importer: 'importerSelection',
};

type AnimalIdentifiers = Pick<
  CommodityLineAnswer,
  | 'earTag'
  | 'passportNumber'
  | 'microchip'
  | 'tattoo'
  | 'identificationNumber'
  | 'flockId'
  | 'classification'
  | 'hatchingDate'
  | 'identificationDetails'
  | 'description'
>;

export type SpeciesAnimalCount = {
  species: CommodityLine;
  animalCount: number;
};

export const AIR_OR_SEA_OVERVIEW_TASKS = [
  ORIGIN_TASK,
  COMMODITY_TASK,
  IMPORT_REASON_TASK,
  'Commodity details',
  'Identification details',
  'Additional details',
  'Arrival details',
  'Transport details',
  'Upload documents',
  CONSIGNMENT_ADDRESSES,
] as const;

export const OVERLAND_OVERVIEW_TASKS = [
  ORIGIN_TASK,
  COMMODITY_TASK,
  IMPORT_REASON_TASK,
  'Commodity details',
  'Identification details',
  'Additional details',
  'Arrival details',
  'Transit countries',
  'Transport details',
  'Upload documents',
  CONSIGNMENT_ADDRESSES,
] as const;

export const TEMPORARY_ADMISSION_EXIT_DATE = getRelativeAppDateText({ monthOffset: 2 });

export const HORSE_TRANSPORT_ID = 'STENA ADVENTURER';
export const HORSE_TRANSPORTER = 'J & G Campbell LTD';

export const certificateDocument = (referencePrefix: string): AccompanyingDocumentAnswer => ({
  reference: timestampedReference(referencePrefix),
  issueDate: '03/01/2026',
  filePath: fileUploadPaths.safeFile1kbPdf,
  type: 'VETERINARY_HEALTH_CERTIFICATE',
});

export class AnimalsJourney {
  constructor(
    private readonly animalsPages: AnimalsPages,
    private readonly pages: SharedPages,
    private readonly context: JourneyContext,
  ) {}

  /** The pages Save and continue goes through from the main import reason to check your answers, in order, starting at `first`. */
  saveAndContinueStopsFrom(first: SaveAndContinueStop): SaveAndContinueStop[] {
    const stops: SaveAndContinueStop[] = [
      this.animalsPages.importReason,
      this.animalsPages.consignmentDetails,
      this.animalsPages.animalIdentification,
      this.animalsPages.additionalDetails,
      this.animalsPages.arrivalDetails,
      this.animalsPages.transitedCountries,
      this.animalsPages.transporter,
      this.animalsPages.accompanyingDocuments,
      this.animalsPages.addresses,
    ];
    return stops.slice(stops.indexOf(first));
  }

  async toSignIn(open: (attemptSignIn: boolean) => Promise<void>): Promise<void> {
    await open(false);
  }

  async toNotificationDashboard(): Promise<void> {
    await this.animalsPages.dashboard.open();
    await this.animalsPages.dashboard.heading.waitFor(pageLoadWait);
  }

  async createNotificationAtOrigin(): Promise<string> {
    await this.toNotificationDashboard();
    return this.createNotificationFromDashboard();
  }

  async createNotificationFromDashboard(): Promise<string> {
    await this.animalsPages.dashboard.btnCreateNewNotification.click();
    await this.animalsPages.originOfImport.heading.waitFor(pageLoadWait);
    return this.recordReferenceNumberFromUrl();
  }

  private recordReferenceNumberFromUrl(): string {
    const referenceNumber = this.animalsPages.originOfImport.referenceNumberFromUrl();
    this.context.recordReferenceNumber(referenceNumber);
    return referenceNumber;
  }

  async saveOrigin(): Promise<string> {
    const referenceNumber = await this.createNotificationAtOrigin();
    await this.answerOriginOfImport();
    await this.animalsPages.commoditySelection.heading.waitFor();
    return referenceNumber;
  }

  async startNotification(): Promise<string> {
    const referenceNumber = await this.createNotificationAtOrigin();
    await this.answerOriginOfImport();
    await this.animalsPages.originOfImport.heading.waitFor({ ...pageLoadWait, state: 'hidden' });
    await this.animalsPages.overview.open(referenceNumber);
    await this.animalsPages.overview.heading.waitFor(pageLoadWait);
    return referenceNumber;
  }

  async startNotificationFromInsTypeQuestion(notificationTypePage: InsNotificationTypePage, type: NotificationTypeOption): Promise<string> {
    await notificationTypePage.open();
    await notificationTypePage.chooseNotificationType(type);
    await this.animalsPages.originOfImport.heading.waitFor(pageLoadWait);
    return this.recordReferenceNumberFromUrl();
  }

  async backToInsTypeQuestion(): Promise<void> {
    await this.animalsPages.originOfImport.followBackToInsTypeQuestion();
  }

  /** Starts a live animals draft from the INS question, follows origin's Back link to the question and returns the draft's reference. */
  async toInsTypeQuestionFromNewLiveAnimalsOrigin(notificationTypePage: InsNotificationTypePage): Promise<string> {
    const reference = await this.startNotificationFromInsTypeQuestion(notificationTypePage, LIVE_ANIMALS);
    await this.backToInsTypeQuestion();
    return reference;
  }

  /** Starts a live animals draft from the INS question, answers origin and species, reopens origin, follows Back to the question and returns the draft's reference. */
  async toInsTypeQuestionFromAnsweredLiveAnimalsNotification(
    notificationTypePage: InsNotificationTypePage,
    selectedSpecies: CommodityLine[],
  ): Promise<string> {
    const reference = await this.startNotificationFromInsTypeQuestion(notificationTypePage, LIVE_ANIMALS);
    await this.answerOriginAndSelectSpecies(selectedSpecies);
    await this.animalsPages.originOfImport.openOnTrail(reference, ['ins']);
    await this.backToInsTypeQuestion();
    return reference;
  }

  async answerOriginAndSelectSpecies(speciesList: CommodityLine[], options: OriginOptions = {}): Promise<void> {
    await this.answerOriginOfImport(options);
    await this.animalsPages.commoditySelection.heading.waitFor(pageLoadWait);
    await this.checkSpeciesAndSave(speciesList);
    await this.animalsPages.commoditySelection.heading.waitFor({ ...pageLoadWait, state: 'hidden' });
  }

  async toOriginOfImport(): Promise<void> {
    await this.createNotificationAtOrigin();
  }

  async fillOriginOfImport(options: OriginOptions = {}): Promise<void> {
    await this.animalsPages.originOfImport.country.choose((options.countryCode ?? MANDATORY_ANSWERS.countryCode).display);
    const requiresRegionCode = options.requiresRegionCode ?? MANDATORY_ANSWERS.requiresRegionCode;
    await this.animalsPages.originOfImport.radioRequiresOriginCode(requiresRegionCode).check();
    if (requiresRegionCode === 'Yes') {
      await this.animalsPages.originOfImport.regionCode.fill(options.regionCode ?? DEFAULT_REGION_CODE);
    }
    if (options.internalReference) {
      await this.animalsPages.originOfImport.internalReference.fill(options.internalReference);
    }
  }

  async saveOriginOfImport(): Promise<void> {
    await this.animalsPages.originOfImport.saveAndContinue.click();
  }

  async answerOriginOfImport(options: OriginOptions = {}): Promise<void> {
    await this.fillOriginOfImport(options);
    await this.saveOriginOfImport();
  }

  async fillAndSaveOriginWithRegionCode(regionCode: string, options: OriginOptions = {}): Promise<void> {
    await this.answerOriginOfImport({ ...options, requiresRegionCode: 'Yes', regionCode });
  }

  async openOriginFromOverview(): Promise<void> {
    await this.animalsPages.overview.task(ORIGIN_TASK).click();
    await this.animalsPages.originOfImport.heading.waitFor(pageLoadWait);
  }

  async toOriginFromOverview(): Promise<void> {
    await this.startNotification();
    await this.openOriginFromOverview();
  }

  async answerOrigin(answers: NotificationAnswers = MANDATORY_ANSWERS): Promise<void> {
    await this.openOriginFromOverview();
    await this.answerOriginOfImport(answers);
    await this.animalsPages.commoditySelection.heading.waitFor(pageLoadWait);
    await this.openCurrentOverview();
  }

  private async checkSpeciesAndSave(
    speciesList: CommodityLine[],
    saveControl: Locator = this.animalsPages.commoditySelection.saveAndContinue,
  ): Promise<void> {
    await this.animalsPages.commoditySelection.searchAndCheckSpecies(speciesList);
    await saveControl.click();
  }

  private async chooseSpeciesAndOpenDetails(speciesList: CommodityLine[]): Promise<void> {
    await this.checkSpeciesAndSave(speciesList, this.animalsPages.commoditySelection.saveAndReturnToOverview);
    await this.animalsPages.overview.heading.waitFor(pageLoadWait);
    await this.openCommodityDetailsFromOverview();
  }

  private async openCommodityDetailsFromOverview(): Promise<void> {
    await this.animalsPages.overview.task('Commodity details').click();
    await this.animalsPages.consignmentDetails.heading.waitFor(pageLoadWait);
  }

  private async openIdentificationFromOverview(): Promise<void> {
    await this.animalsPages.overview.task('Identification details').click();
    await this.animalsPages.animalIdentification.heading.waitFor(pageLoadWait);
  }

  private async saveCountsAndReturnToOverview(): Promise<void> {
    await this.animalsPages.consignmentDetails.saveAndReturnToOverview.click();
    await this.animalsPages.overview.heading.waitFor(pageLoadWait);
  }

  async openReviewFromOverview(): Promise<void> {
    await this.animalsPages.overview.reviewAndSubmitButton.click();
    await this.animalsPages.notificationView.heading.waitFor(pageLoadWait);
  }

  private async chooseSpeciesAndSaveAnimalCountsToOverview(speciesCounts: SpeciesAnimalCount[]): Promise<void> {
    await this.toConsignmentDetails(speciesCounts.map(({ species }) => species));
    for (const { species, animalCount } of speciesCounts) {
      await this.animalsPages.consignmentDetails.fillAnimalCountFor(species, animalCount);
    }
    await this.saveCountsAndReturnToOverview();
  }

  private currentReferenceNumber(): string {
    const { referenceNumber } = this.context;
    if (!referenceNumber) throw new Error('No notification has been started');
    return referenceNumber;
  }

  async openCurrentOverview(): Promise<void> {
    await this.animalsPages.overview.open(this.currentReferenceNumber());
    await this.animalsPages.overview.heading.waitFor(pageLoadWait);
  }

  async continueFromAddressesToOverview(): Promise<void> {
    await this.animalsPages.addresses.continueButton.click();
    await this.animalsPages.notificationView.heading.waitFor(pageLoadWait);
    await this.openCurrentOverview();
  }

  private async openAdditionalDetailsFromOverview(): Promise<void> {
    await this.animalsPages.overview.task('Additional details').click();
    await this.animalsPages.additionalDetails.heading.waitFor(pageLoadWait);
  }

  async answerCommodity(answers: NotificationAnswers = MANDATORY_ANSWERS): Promise<void> {
    const { commodityLines: lines } = answers;
    await this.animalsPages.overview.task(COMMODITY_TASK).click();
    await this.animalsPages.commoditySelection.heading.waitFor(pageLoadWait);
    await this.chooseSpeciesAndOpenDetails(lines.map((line) => line.species));
    for (const line of lines) {
      await this.animalsPages.consignmentDetails.fillAnimalCountFor(line.species, line.noOfAnimals);
      if (line.noOfPackages !== undefined) {
        await this.animalsPages.consignmentDetails.fillPackageCountFor(line.species, line.noOfPackages);
      }
    }
    await this.animalsPages.consignmentDetails.saveAndReturnToOverview.click();
    await this.animalsPages.overview.heading.waitFor(pageLoadWait);
  }

  async answerAnimalIdentification(answers: NotificationAnswers = MANDATORY_ANSWERS): Promise<void> {
    const { commodityLines: lines } = answers;
    await this.animalsPages.overview.task('Identification details').click();
    await this.animalsPages.animalIdentification.heading.waitFor(pageLoadWait);
    const { animalIdentification: identification } = this.animalsPages;
    for (const line of lines) {
      await this.fillAnimalIdentifiers(identification.speciesCard(line.species), line);
    }
    await identification.saveAndReturnToOverview.click();
    await this.animalsPages.overview.heading.waitFor(pageLoadWait);
  }

  async answerReasonAndAdditionalDetails(answers: NotificationAnswers = MANDATORY_ANSWERS): Promise<void> {
    await this.animalsPages.overview.task(IMPORT_REASON_TASK).click();
    await this.animalsPages.importReason.heading.waitFor(pageLoadWait);
    await this.animalsPages.importReason.reason(answers.importReason.display).check();
    await this.animalsPages.importReason.purpose(answers.internalMarketPurpose.display).check();
    await this.animalsPages.importReason.saveAndReturnToOverview.click();
    await this.animalsPages.overview.heading.waitFor(pageLoadWait);
    await this.openAdditionalDetailsFromOverview();
    await this.animalsPages.additionalDetails.certifiedFor(answers.certifiedFor.display).check();
    if (await this.animalsPages.additionalDetails.unweanedAnimalsQuestion.isVisible()) {
      await this.animalsPages.additionalDetails.containsUnweanedAnimals(answers.unweanedAnimals).check();
    }
    await this.animalsPages.additionalDetails.saveAndReturnToOverview.click();
    await this.animalsPages.overview.heading.waitFor(pageLoadWait);
  }

  async toAccompanyingDocuments(): Promise<void> {
    await this.startNotification();
    await this.answerCommodity();
    await this.animalsPages.overview.task('Upload documents').click();
    await this.animalsPages.accompanyingDocuments.heading.waitFor(pageLoadWait);
  }

  async addFiveParties(names: PartyAnswers = MANDATORY_ANSWERS.parties): Promise<void> {
    await this.addParties([['Consignor', names.consignor]]);
    await this.addRemainingParties(names);
  }

  async addRemainingParties(names: PartyAnswers = MANDATORY_ANSWERS.parties): Promise<void> {
    await this.addParties([
      ['Place of destination', names.placeOfDestination],
      ['Place of origin', names.placeOfOrigin],
      ['Consignee', names.consignee],
      ['Importer', names.importer],
    ]);
  }

  private async addParties(parties: PartyAnswer[]): Promise<void> {
    for (const [role, name] of parties) {
      const picker = this.partyPicker(role);
      await this.animalsPages.addresses.addParty(role).click();
      await picker.select(name);
      await picker.saveAndContinue.click();
      await this.animalsPages.addresses.heading.waitFor(pageLoadWait);
    }
  }

  async fillAddressesAndOpenCph(): Promise<void> {
    await this.animalsPages.overview.task(CONSIGNMENT_ADDRESSES).click();
    await this.addFiveParties();
    await this.animalsPages.addresses.addCph.click();
    await this.animalsPages.cphNumber.heading.waitFor(pageLoadWait);
  }

  private async addCphOnAddressesHub(cph: CphAnswer = MANDATORY_ANSWERS.cph): Promise<void> {
    if (await this.animalsPages.addresses.addCph.isVisible()) {
      await this.animalsPages.addresses.addCph.click();
      await this.animalsPages.cphNumber.heading.waitFor(pageLoadWait);
      await this.animalsPages.cphNumber.fillCphNumber(cph);
      await this.animalsPages.cphNumber.saveAndContinue.click();
      await this.animalsPages.addresses.heading.waitFor(pageLoadWait);
    }
  }

  async answerAddresses(answers: NotificationAnswers = MANDATORY_ANSWERS): Promise<void> {
    await this.animalsPages.overview.task(CONSIGNMENT_ADDRESSES).click();
    await this.addFiveParties(answers.parties);
    await this.answerPermanentAddresses(answers.commodityLines);
    await this.addCphOnAddressesHub(answers.cph);
    await this.animalsPages.addresses.saveAndReturnToOverview.click();
    await this.animalsPages.overview.heading.waitFor(pageLoadWait);
  }

  async fillArrivalDetails({
    date = MANDATORY_ANSWERS.arrivalDate,
    means = MANDATORY_ANSWERS.meansOfTransport.display,
    port = MANDATORY_ANSWERS.pointOfEntry.display,
    transportId = MANDATORY_ANSWERS.transportIdentification,
    documentReference = MANDATORY_ANSWERS.transportDocumentReference,
  }: ArrivalDetailsAnswer = {}): Promise<void> {
    await this.animalsPages.arrivalDetails.fillArrivalDate(date);
    await this.animalsPages.arrivalDetails.portOfEntry.choose(port);
    await this.animalsPages.arrivalDetails.chooseMeansOfTransport(means);
    await this.animalsPages.arrivalDetails.transportIdentification.fill(transportId);
    await this.animalsPages.arrivalDetails.transportDocumentReference.fill(documentReference);
  }

  async uploadScannedDocument(reference: string = timestampedReference('PW')): Promise<Locator> {
    await this.animalsPages.accompanyingDocuments.uploadDocumentAndWaitForScan({ ...ALL_ANSWERS.accompanyingDocument, reference });
    return this.animalsPages.accompanyingDocuments.documentRow(reference);
  }

  async removeDocument(reference: string): Promise<void> {
    const deleteDocument = this.animalsPages.deleteDocument(await this.animalsPages.accompanyingDocuments.uploadIdOf(reference));
    await this.animalsPages.accompanyingDocuments.removeLink(reference).click();
    await deleteDocument.confirmDelete.click();
    await this.animalsPages.accompanyingDocuments.heading.waitFor();
  }

  async reachTransporterFromHub(): Promise<void> {
    await this.saveArrivalDetailsFromOverview();
    await this.animalsPages.overview.task('Transit countries').click();
    await this.animalsPages.transitedCountries.heading.waitFor(pageLoadWait);
    await this.animalsPages.transitedCountries.addCountry(ALL_ANSWERS.transitedCountries[0].display);
    await this.animalsPages.transitedCountries.saveAndReturnToOverview.click();
    await this.openTransporterFromOverview();
  }

  async openTransporterFromOverview(): Promise<void> {
    await this.animalsPages.overview.heading.waitFor(pageLoadWait);
    await this.animalsPages.overview.task('Transport details').click();
    await this.animalsPages.transporter.heading.waitFor(pageLoadWait);
  }

  async changeTransporter(): Promise<void> {
    await this.animalsPages.transporter.changeLink.click();
    await this.animalsPages.transporter.resultsHeading.waitFor(pageLoadWait);
  }

  async saveTransporterFoundBySearch(searchTerm: string, name: string, addressText?: string): Promise<void> {
    const { transporter, overview } = this.animalsPages;
    await this.startNotification();
    await this.answerCommodity();
    await this.reachTransporterFromHub();
    await transporter.searchBox.fill(searchTerm);
    const radio = addressText ? transporter.radioOfRowAt(name, addressText) : transporter.transporter(name);
    await expect(radio).toHaveCount(1);
    await radio.check();
    await transporter.saveAndReturnToOverview.click();
    await overview.heading.waitFor(pageLoadWait);
  }

  async saveTransporterDetailsToOverview(form: { saveAndContinue: Locator }): Promise<void> {
    await form.saveAndContinue.click();
    await this.animalsPages.transporter.heading.waitFor(pageLoadWait);
    await this.animalsPages.transporter.saveAndReturnToOverview.click();
    await this.animalsPages.overview.heading.waitFor(pageLoadWait);
  }

  async chooseTransporterType(type: 'Commercial' | 'Private'): Promise<void> {
    await this.animalsPages.transporter.addTransporter.click();
    await this.animalsPages.transporterAdd.heading.waitFor(pageLoadWait);
    await this.animalsPages.transporterAdd.transporterType(type).check();
    await this.animalsPages.transporterAdd.continueButton.click();
  }

  async answerTransport(answers: NotificationAnswers = MANDATORY_ANSWERS): Promise<void> {
    await this.animalsPages.overview.task('Arrival details').click();
    await this.saveArrivalDetailsOnOpenPage({
      date: answers.arrivalDate,
      means: answers.meansOfTransport.display,
      port: answers.pointOfEntry.display,
      transportId: answers.transportIdentification,
      documentReference: answers.transportDocumentReference,
    });
    if (answers.transitedCountries) {
      await this.animalsPages.overview.task('Transit countries').click();
      await this.animalsPages.transitedCountries.heading.waitFor(pageLoadWait);
      for (const country of answers.transitedCountries) {
        await this.animalsPages.transitedCountries.addCountry(country.display);
      }
      await this.animalsPages.transitedCountries.saveAndReturnToOverview.click();
      await this.animalsPages.overview.heading.waitFor(pageLoadWait);
    }
    await this.animalsPages.overview.task('Transport details').click();
    await this.animalsPages.transporter.heading.waitFor(pageLoadWait);
    await this.animalsPages.transporter.chooseTransporter(answers.transporter.display);
    await this.animalsPages.transporter.saveAndReturnToOverview.click();
    await this.animalsPages.overview.heading.waitFor(pageLoadWait);
  }

  async answerAccompanyingDocument(answers: NotificationAnswers = MANDATORY_ANSWERS): Promise<void> {
    if (!answers.accompanyingDocument) return;
    await this.animalsPages.overview.task('Upload documents').click();
    await this.animalsPages.accompanyingDocuments.heading.waitFor(pageLoadWait);
    await this.animalsPages.accompanyingDocuments.uploadDocumentAndWaitForScan(answers.accompanyingDocument);
    await this.openCurrentOverview();
  }

  async completeAnswerSections(answers: NotificationAnswers = MANDATORY_ANSWERS): Promise<void> {
    assertConsistentAnswers(answers);
    await this.answerOrigin(answers);
    await this.answerCommodity(answers);
    await this.answerAnimalIdentification(answers);
    await this.answerReasonAndAdditionalDetails(answers);
    await this.answerAddresses(answers);
    await this.answerTransport(answers);
    await this.answerAccompanyingDocument(answers);
  }

  async toCommoditySelection(): Promise<void> {
    await this.startNotification();
    await this.animalsPages.overview.task(COMMODITY_TASK).click();
    await this.animalsPages.commoditySelection.heading.waitFor(pageLoadWait);
  }

  async toConsignmentDetails(speciesList: CommodityLine[] = [MANDATORY_ANSWERS.commodityLines[0].species]): Promise<void> {
    await this.toCommoditySelection();
    await this.chooseSpeciesAndOpenDetails(speciesList);
  }

  async toOverviewWithSavedCounts(counts: { animals: string; packages: string }): Promise<void> {
    await this.toConsignmentDetails();
    await this.animalsPages.consignmentDetails.numberOfAnimals.fill(counts.animals);
    await this.animalsPages.consignmentDetails.numberOfPackages.fill(counts.packages);
    await this.saveCountsAndReturnToOverview();
  }

  async toConsignmentDetailsWithSavedCounts(counts: { animals: string; packages: string }): Promise<void> {
    await this.toOverviewWithSavedCounts(counts);
    await this.openCommodityDetailsFromOverview();
  }

  async addCommodityToCurrentNotificationAndFillEveryAnimalCountToOne(line: CommodityLine): Promise<void> {
    await this.openCurrentOverview();
    await this.animalsPages.overview.task(COMMODITY_TASK).click();
    await this.chooseSpeciesAndOpenDetails([line]);
    await this.animalsPages.consignmentDetails.fillEveryAnimalCount('1');
    await this.saveCountsAndReturnToOverview();
  }

  async toAnimalIdentification(): Promise<void> {
    await this.startNotification();
    await this.answerCommodity();
    await this.openIdentificationFromOverview();
  }

  async toAnimalIdentificationWithCounts(speciesCounts: SpeciesAnimalCount[]): Promise<void> {
    await this.chooseSpeciesAndSaveAnimalCountsToOverview(speciesCounts);
    await this.openIdentificationFromOverview();
  }

  async toReviewWithAnimalCounts(speciesCounts: SpeciesAnimalCount[]): Promise<void> {
    await this.chooseSpeciesAndSaveAnimalCountsToOverview(speciesCounts);
    await this.openReviewFromOverview();
  }

  private async fillAnimalIdentifiers(card: Locator, identifiers: AnimalIdentifiers): Promise<void> {
    const { animalIdentification: identification } = this.animalsPages;
    if (identifiers.earTag) {
      await identification.cardEarTag(card).fill(identifiers.earTag);
    }
    if (identifiers.passportNumber) {
      await identification.cardPassport(card).fill(identifiers.passportNumber);
    }
    if (identifiers.microchip) {
      await identification.cardMicrochip(card).fill(identifiers.microchip);
    }
    if (identifiers.tattoo) {
      await identification.cardTattoo(card).fill(identifiers.tattoo);
    }
    if (identifiers.identificationNumber) {
      await identification.cardIdentificationNumber(card).fill(identifiers.identificationNumber);
    }
    if (identifiers.flockId) {
      await identification.cardFlockId(card).fill(identifiers.flockId);
    }
    if (identifiers.classification) {
      await identification.cardClassification(card).selectOption(identifiers.classification);
    }
    if (identifiers.hatchingDate) {
      await identification.cardHatchingDate(card).fill(identifiers.hatchingDate);
    }
    if (identifiers.identificationDetails) {
      await identification.cardIdentificationDetails(card).fill(identifiers.identificationDetails);
    }
    if (identifiers.description) {
      await identification.cardDescription(card).fill(identifiers.description);
    }
  }

  private async saveAnimalOn(card: Locator): Promise<void> {
    const { animalIdentification: identification } = this.animalsPages;
    await identification.cardSaveControl(card).or(identification.saveAndContinue).first().click();
  }

  async saveAnimalIdentifiers(card: Locator, identifiers: AnimalIdentifiers): Promise<void> {
    await this.fillAnimalIdentifiers(card, identifiers);
    await this.saveAnimalOn(card);
  }

  async openPermanentAddress(): Promise<void> {
    await this.animalsPages.addresses.addPermanentAddress.click();
    await this.animalsPages.permanentAddress.heading.waitFor(pageLoadWait);
  }

  async toPermanentAddress(answers: NotificationAnswers): Promise<void> {
    await this.toConsignmentAddresses(answers, () => this.answerAnimalIdentification(answers));
    await this.openPermanentAddress();
  }

  /** Answers the permanent address page for every animal that needs one, applying each animal's
   * own answer when the caller gives one and otherwise that line's single answer, then saves
   * back to the consignment addresses page. */
  async answerPermanentAddresses(
    commodityLineAnswers: CommodityLineAnswer[] = MANDATORY_ANSWERS.commodityLines,
    addressPerAnimal: PermanentAddressAnswer[] = [],
  ): Promise<void> {
    const linesNeedingAddress = commodityLineAnswers.filter((line) => line.permanentAddress);
    if (linesNeedingAddress.length === 0) {
      return;
    }
    await this.openPermanentAddress();
    const { permanentAddress: addressPage } = this.animalsPages;
    let cardsAnswered = 0;
    for (const line of linesNeedingAddress) {
      await expect(addressPage.cardsFor(line.species).first()).toBeVisible();
      const cardCount = await addressPage.cardsFor(line.species).count();
      for (let animal = 1; animal <= cardCount; animal += 1) {
        const card = addressPage.card(line.species, animal);
        const address = addressPerAnimal[cardsAnswered] ?? line.permanentAddress;
        if (address.origin === 'placeOfDestination') {
          await addressPage.selectPlaceOfDestination(card);
        } else {
          await addressPage.selectNewAddress(card);
          await addressPage.fillNewAddress(address, card);
        }
        cardsAnswered += 1;
      }
    }
    await addressPage.saveAndContinue.click();
    await this.animalsPages.addresses.heading.waitFor(pageLoadWait);
  }

  async toConsignmentAddresses(answers: NotificationAnswers = MANDATORY_ANSWERS, afterCommodity?: () => Promise<void>): Promise<void> {
    await this.startNotification();
    await this.answerCommodity(answers);
    if (afterCommodity) {
      await afterCommodity();
    }
    await this.animalsPages.overview.task(CONSIGNMENT_ADDRESSES).click();
    await this.animalsPages.addresses.heading.waitFor(pageLoadWait);
  }

  async toImportReason(): Promise<void> {
    await this.startNotification();
    await this.answerCommodity();
    await this.animalsPages.overview.task(IMPORT_REASON_TASK).click();
    await this.animalsPages.importReason.heading.waitFor(pageLoadWait);
  }

  async toAdditionalDetails(): Promise<void> {
    await this.toImportReason();
    await this.animalsPages.importReason.reason(importReasons.internalMarket.display).check();
    await this.animalsPages.importReason.purpose(internalMarketPurposes.breeding.display).check();
    await this.animalsPages.importReason.saveAndReturnToOverview.click();
    await this.animalsPages.overview.heading.waitFor(pageLoadWait);
    await this.openAdditionalDetailsFromOverview();
  }

  async toAdditionalDetailsOfCurrentNotification(): Promise<void> {
    await this.openCurrentOverview();
    await this.openAdditionalDetailsFromOverview();
  }

  async toConsignmentAddressesWithSourcePartiesChosen(parties: PartyAnswer[]): Promise<void> {
    await this.toConsignmentAddresses();
    await this.addParties(parties);
  }

  async toConsignmentAddressesOfCurrentNotification(): Promise<void> {
    await this.openCurrentOverview();
    await this.animalsPages.overview.task(CONSIGNMENT_ADDRESSES).click();
    await this.animalsPages.addresses.heading.waitFor(pageLoadWait);
  }

  async toCphNumber(): Promise<void> {
    await this.startNotification();
    await this.answerCommodity();
    await this.fillAddressesAndOpenCph();
  }

  async toArrivalDetails(): Promise<void> {
    await this.startNotification();
    await this.answerCommodity();
    await this.animalsPages.overview.task('Arrival details').click();
    await this.animalsPages.arrivalDetails.heading.waitFor(pageLoadWait);
  }

  async saveArrivalDetailsFromOverview(means: string = MANDATORY_ANSWERS.meansOfTransport.display): Promise<void> {
    await this.animalsPages.overview.task('Arrival details').click();
    await this.saveArrivalDetailsOnOpenPage({ means });
  }

  async saveArrivalDetailsOnOpenPage(answer: ArrivalDetailsAnswer): Promise<void> {
    await this.animalsPages.arrivalDetails.heading.waitFor(pageLoadWait);
    await this.fillArrivalDetails(answer);
    await this.animalsPages.arrivalDetails.saveAndReturnToOverview.click();
    await this.animalsPages.overview.heading.waitFor(pageLoadWait);
  }

  async toTransitedCountries(): Promise<void> {
    await this.startNotification();
    await this.answerCommodity();
    await this.saveArrivalDetailsFromOverview();
    await this.animalsPages.overview.task('Transit countries').click();
    await this.animalsPages.transitedCountries.heading.waitFor(pageLoadWait);
  }

  async toTransporter(): Promise<void> {
    await this.toTransitedCountries();
    await this.animalsPages.transitedCountries.addCountry(ALL_ANSWERS.transitedCountries[0].display);
    await this.animalsPages.transitedCountries.saveAndReturnToOverview.click();
    await this.animalsPages.overview.heading.waitFor(pageLoadWait);
    await this.animalsPages.overview.task('Transport details').click();
    await this.animalsPages.transporter.heading.waitFor(pageLoadWait);
  }

  /** Adds one more commercial transporter than fit on a page, all carrying the returned search token. */
  async addTransportersPastOnePage(addressBookApi: AddressBookApiClient): Promise<string> {
    const token = `Paged${randomUUID().slice(0, 8)}`;
    for (let position = 1; position <= TRANSPORTERS_A_PAGE + 1; position += 1) {
      await addressBookApi.createTransporter(addressBookCommercialTransporterRequest(`Paged Haulage ${position} ${token}`));
    }
    return token;
  }

  /** Adds one commercial transporter whose name holds the returned search token. */
  async addTransporterWithUniqueName(addressBookApi: AddressBookApiClient): Promise<{ name: string; token: string }> {
    const token = `Searched${randomUUID().slice(0, 8)}`;
    const name = `Searched Haulage ${token}`;
    await addressBookApi.createTransporter(addressBookCommercialTransporterRequest(name));
    return { name, token };
  }

  async searchForTokenAndWaitForItsRows(token: string): Promise<void> {
    const { transporter } = this.animalsPages;
    await transporter.searchBox.fill(token);
    await expect(transporter.listedTransporterNames.first().locator('strong')).toHaveText(token);
  }

  /** Returns the name of the transporter ticked on the first page of a search, now showing the next page. */
  async toTransporterListPageTwoWithFirstRowTicked(addressBookApi: AddressBookApiClient): Promise<string> {
    const { transporter } = this.animalsPages;
    const token = await this.addTransportersPastOnePage(addressBookApi);
    await this.toTransporter();
    await this.searchForTokenAndWaitForItsRows(token);
    await expect(transporter.listedTransporters).toHaveCount(TRANSPORTERS_A_PAGE);
    const tickedName = (await transporter.listedTransporterNames.first().innerText()).trim();
    await transporter.transporter(tickedName).check();
    await transporter.nextPageLink.click();
    await expect(transporter.previousPageLink).toBeVisible();
    return tickedName;
  }

  async toCommercialTransporter(): Promise<void> {
    await this.toTransporter();
    await this.chooseTransporterType('Commercial');
    await this.animalsPages.commercialTransporter.heading.waitFor(pageLoadWait);
  }

  async toPrivateTransporter(): Promise<void> {
    await this.toTransporter();
    await this.chooseTransporterType('Private');
    await this.animalsPages.privateTransporter.heading.waitFor(pageLoadWait);
  }

  /** Fills and saves the open private transporter add form, landing back on the
   * transporter page showing the saved transporter in its "Selected transporter" summary. */
  async fillAndSavePrivateTransporterAddForm(details: PrivateTransporterDetails): Promise<void> {
    await this.animalsPages.privateTransporter.fill(details);
    await this.animalsPages.privateTransporter.saveAndContinue.click();
    await this.animalsPages.transporter.heading.waitFor(pageLoadWait);
  }

  async fillAndSaveCommercialTransporterAddFormToOverview(details: CommercialTransporterDetails): Promise<void> {
    await this.animalsPages.commercialTransporter.fill(details);
    await this.saveTransporterDetailsToOverview(this.animalsPages.commercialTransporter);
  }

  partyPicker(role: PartyRole): AnimalsPartyPickerPage {
    return this.animalsPages[PARTY_PICKER_KEYS[role]];
  }

  async toPartyPicker(role: PartyRole): Promise<void> {
    await this.startNotification();
    await this.answerCommodity();
    await this.animalsPages.overview.task(CONSIGNMENT_ADDRESSES).click();
    await this.animalsPages.addresses.addParty(role).click();
    await this.partyPicker(role).heading.waitFor(pageLoadWait);
  }

  async openInsAddAddressFromPicker(addressBookAdd: InsAddressBookAddPage, role: PartyRole): Promise<void> {
    await this.partyPicker(role).addNewAddress.click();
    await addressBookAdd.completeSignInIfRequested();
    await addressBookAdd.heading.waitFor(pageLoadWait);
  }

  async toInsAddAddressFromPicker(addressBookAdd: InsAddressBookAddPage, role: PartyRole): Promise<void> {
    await this.toPartyPicker(role);
    await this.openInsAddAddressFromPicker(addressBookAdd, role);
  }

  async toReview(answers: NotificationAnswers = MANDATORY_ANSWERS): Promise<void> {
    if (!this.context.referenceNumber) await this.startNotification();
    await this.completeAnswerSections(answers);
    await this.openReviewFromOverview();
  }

  /**
   * Opens the review from Overview, scans it, then continues to the
   * declaration, as a Playwright `test.step` named "Review your notification".
   */
  async toDeclarationThroughReview(runA11yScan: (options?: A11yScanOptions) => Promise<void>): Promise<void> {
    await test.step('Review your notification', async () => {
      await this.openReviewFromOverview();
      await runA11yScan();
      await this.continueFromReviewToDeclaration();
    });
  }

  async toDeclaration(answers: NotificationAnswers = MANDATORY_ANSWERS): Promise<void> {
    await this.startNotification();
    await this.completeAnswerSections(answers);
    await this.fromOverviewToDeclaration();
  }

  async submitNotification(answers: NotificationAnswers = MANDATORY_ANSWERS): Promise<void> {
    await this.toDeclaration(answers);
    await this.submitFromDeclaration();
  }

  async walkToImportReason(
    originOptions: OriginOptions = {},
    species: CommodityLine[] = [MANDATORY_ANSWERS.commodityLines[0].species],
  ): Promise<string> {
    const referenceNumber = await this.createNotificationAtOrigin();

    await this.answerOriginAndSelectSpecies(species, originOptions);

    await this.animalsPages.importReason.heading.waitFor(pageLoadWait);
    return referenceNumber;
  }

  async walkToConsignmentAddressesWithoutCph(): Promise<string> {
    const pages = this.animalsPages;
    const referenceNumber = await this.walkToImportReason();

    await pages.importReason.saveAndContinue.click();

    await pages.consignmentDetails.heading.waitFor(pageLoadWait);
    await pages.consignmentDetails.numberOfAnimals.fill('1');
    await pages.consignmentDetails.saveAndContinue.click();

    await pages.animalIdentification.heading.waitFor(pageLoadWait);
    await pages.animalIdentification.saveAndContinue.click();

    await pages.additionalDetails.heading.waitFor(pageLoadWait);
    await pages.additionalDetails.saveAndContinue.click();

    await pages.arrivalDetails.heading.waitFor(pageLoadWait);
    await pages.arrivalDetails.chooseMeansOfTransport(meansOfTransport.airplane.display);
    await pages.arrivalDetails.saveAndContinue.click();

    await pages.transporter.heading.waitFor(pageLoadWait);
    await pages.transporter.chooseTransporter(MANDATORY_ANSWERS.transporter.display);
    await pages.transporter.saveAndContinue.click();

    await pages.accompanyingDocuments.heading.waitFor(pageLoadWait);
    await pages.accompanyingDocuments.continueButton.click();

    await pages.addresses.heading.waitFor(pageLoadWait);
    return referenceNumber;
  }

  private async walkFromTransporterToReview(
    transporter: string,
    document: AccompanyingDocumentAnswer,
    { addCph, afterParties }: { addCph: boolean; afterParties?: () => Promise<void> },
  ): Promise<void> {
    const pages = this.animalsPages;

    await pages.transporter.heading.waitFor(pageLoadWait);
    await pages.transporter.chooseTransporter(transporter);
    await pages.transporter.saveAndContinue.click();

    await pages.accompanyingDocuments.heading.waitFor(pageLoadWait);
    await pages.accompanyingDocuments.uploadDocumentAndWaitForScan(document);
    await pages.accompanyingDocuments.continueButton.click();

    await pages.addresses.heading.waitFor(pageLoadWait);
    await this.addFiveParties();
    if (afterParties) {
      await afterParties();
    }
    if (addCph) {
      await this.addCphOnAddressesHub();
    }
    await pages.addresses.continueButton.click();

    await pages.notificationView.viewHeader.reference.waitFor(pageLoadWait);
  }

  async walkCattleByAir(document: AccompanyingDocumentAnswer): Promise<string> {
    const pages = this.animalsPages;
    const referenceNumber = await this.walkToImportReason({
      requiresRegionCode: 'Yes',
      internalReference: 'CATTLE-2026-01',
    });

    await pages.importReason.reason(importReasons.internalMarket.display).check();
    await pages.importReason.purpose(internalMarketPurposes.breeding.display).check();
    await pages.importReason.saveAndContinue.click();

    await pages.consignmentDetails.heading.waitFor(pageLoadWait);
    await pages.consignmentDetails.numberOfAnimals.fill('2');
    await pages.consignmentDetails.numberOfPackages.fill('1');
    await pages.consignmentDetails.saveAndContinue.click();

    await pages.animalIdentification.heading.waitFor(pageLoadWait);
    await pages.animalIdentification.earTag.fill('UK000000000001');
    await pages.animalIdentification.passportNumber.fill('PASSPORT-0001');
    await pages.animalIdentification.saveAndAddAnother.click();
    await pages.animalIdentification.savedAnimalRow(MANDATORY_ANSWERS.commodityLines[0].species, 1).waitFor(pageLoadWait);
    await pages.animalIdentification.earTag.fill('UK000000000002');
    await pages.animalIdentification.passportNumber.fill('PASSPORT-0002');
    await pages.animalIdentification.saveAndFinish.click();
    await pages.animalIdentification.savedAnimalRow(MANDATORY_ANSWERS.commodityLines[0].species, 2).waitFor(pageLoadWait);
    await pages.animalIdentification.saveAndContinue.click();

    await pages.additionalDetails.heading.waitFor(pageLoadWait);
    await pages.additionalDetails.certifiedFor(certificationPurposes.furtherKeeping.display).check();
    await pages.additionalDetails.containsUnweanedAnimals(yesNoValues.no).check();
    await pages.additionalDetails.saveAndContinue.click();

    await pages.arrivalDetails.heading.waitFor(pageLoadWait);
    await this.fillArrivalDetails({
      port: pointOfEntries.heathrowAirport.display,
      means: meansOfTransport.airplane.display,
      transportId: 'BA0117',
      documentReference: 'AWB-2026-0001',
    });
    await pages.arrivalDetails.saveAndContinue.click();

    await this.walkFromTransporterToReview(MANDATORY_ANSWERS.transporter.display, document, { addCph: true });
    return referenceNumber;
  }

  async walkHorseBySea(document: AccompanyingDocumentAnswer): Promise<string> {
    const pages = this.animalsPages;
    const referenceNumber = await this.walkToImportReason({ countryCode: countryCodes.eu.ireland }, [commodityLines.horse]);

    await pages.importReason.reason(importReasons.temporaryAdmissionHorses.display).check();
    await pages.importReason.temporaryAdmissionExitDate.fill(TEMPORARY_ADMISSION_EXIT_DATE);
    await pages.importReason.selectTemporaryAdmissionPortOfExit('GB HLY');
    await pages.importReason.saveAndContinue.click();

    await pages.consignmentDetails.heading.waitFor(pageLoadWait);
    await pages.consignmentDetails.numberOfAnimals.fill('1');
    await pages.consignmentDetails.numberOfPackages.fill('1');
    await pages.consignmentDetails.saveAndContinue.click();

    await pages.animalIdentification.heading.waitFor(pageLoadWait);
    await pages.animalIdentification.microchip.fill('900123456789012');
    await pages.animalIdentification.passportNumber.fill('IE-EQ-2026-0001');
    await pages.animalIdentification.horseName.fill('Dublin Bay');
    await pages.animalIdentification.saveAndContinue.click();

    await pages.additionalDetails.heading.waitFor(pageLoadWait);
    await pages.additionalDetails.certifiedFor(certificationPurposes.registeredEquineAnimal.display).check();
    await pages.additionalDetails.containsUnweanedAnimals(yesNoValues.no).check();
    await pages.additionalDetails.saveAndContinue.click();

    await pages.arrivalDetails.heading.waitFor(pageLoadWait);
    await this.fillArrivalDetails({
      port: pointOfEntries.holyheadPort.display,
      means: meansOfTransport.vessel.display,
      transportId: HORSE_TRANSPORT_ID,
      documentReference: 'BOL-2026-0001',
    });
    await pages.arrivalDetails.saveAndContinue.click();

    await this.walkFromTransporterToReview(HORSE_TRANSPORTER, document, { addCph: false });
    return referenceNumber;
  }

  async walkPoultryByRail(document: AccompanyingDocumentAnswer): Promise<string> {
    const pages = this.animalsPages;
    const referenceNumber = await this.walkToImportReason({ countryCode: countryCodes.eu.germany }, [commodityLines.chicken]);

    await pages.importReason.reason(importReasons.transit.display).check();
    await pages.importReason.selectTransitPortOfExit('GB HLY');
    await pages.importReason.selectTransitDestinationCountry(countryCodes.eu.ireland.value);
    await pages.importReason.saveAndContinue.click();

    await pages.consignmentDetails.heading.waitFor(pageLoadWait);
    await pages.consignmentDetails.numberOfAnimals.fill('400');
    await pages.consignmentDetails.saveAndContinue.click();

    await pages.animalIdentification.heading.waitFor(pageLoadWait);
    await this.fillAnimalIdentifiers(pages.animalIdentification.speciesCard(commodityLines.chicken), MANDATORY_COMMODITY_LINES.chicken);
    await pages.animalIdentification.saveAndContinue.click();

    await pages.additionalDetails.heading.waitFor(pageLoadWait);
    await pages.additionalDetails.certifiedFor(certificationPurposes.slaughter.display).check();
    await pages.additionalDetails.saveAndContinue.click();

    await pages.arrivalDetails.heading.waitFor(pageLoadWait);
    await this.fillArrivalDetails({
      port: pointOfEntries.doverPort.display,
      means: meansOfTransport.railway.display,
      transportId: 'WAGON-2026-0001',
      documentReference: 'CIM-2026-0001',
    });
    await pages.arrivalDetails.saveAndContinue.click();

    await pages.transitedCountries.heading.waitFor(pageLoadWait);
    await pages.transitedCountries.addCountry(countryCodes.eu.belgium.display);
    await pages.transitedCountries.addCountry(countryCodes.eu.france.display);
    await pages.transitedCountries.saveAndContinue.click();

    await this.walkFromTransporterToReview(MANDATORY_ANSWERS.transporter.display, document, { addCph: true });
    return referenceNumber;
  }

  async walkCatsByAir(document: AccompanyingDocumentAnswer, afterPermanentAddressesSaved: () => Promise<void>): Promise<string> {
    const pages = this.animalsPages;
    const referenceNumber = await this.walkToImportReason({ countryCode: countryCodes.eu.spain }, [commodityLines.domesticCat]);

    await pages.importReason.reason(importReasons.internalMarket.display).check();
    await pages.importReason.purpose(internalMarketPurposes.companionAnimalNotForResaleOrRehoming.display).check();
    await pages.importReason.saveAndContinue.click();

    await pages.consignmentDetails.heading.waitFor(pageLoadWait);
    await pages.consignmentDetails.numberOfAnimals.fill('2');
    await pages.consignmentDetails.saveAndContinue.click();

    await pages.animalIdentification.heading.waitFor(pageLoadWait);
    await pages.animalIdentification.microchip.fill('900000000001234');
    await pages.animalIdentification.passportNumber.fill('CAT-PASSPORT-0001');
    await pages.animalIdentification.tattoo.fill('CAT0001');
    await pages.animalIdentification.saveAndAddAnother.click();
    await pages.animalIdentification.savedAnimalRow(commodityLines.domesticCat, 1).waitFor(pageLoadWait);
    await pages.animalIdentification.microchip.fill('900000000005678');
    await pages.animalIdentification.passportNumber.fill('CAT-PASSPORT-0002');
    await pages.animalIdentification.tattoo.fill('CAT0002');
    await pages.animalIdentification.saveAndFinish.click();
    await pages.animalIdentification.savedAnimalRow(commodityLines.domesticCat, 2).waitFor(pageLoadWait);
    await pages.animalIdentification.saveAndContinue.click();

    await pages.additionalDetails.heading.waitFor(pageLoadWait);
    await pages.additionalDetails.certifiedFor(certificationPurposes.furtherKeeping.display).check();
    await pages.additionalDetails.saveAndContinue.click();

    await pages.arrivalDetails.heading.waitFor(pageLoadWait);
    await this.fillArrivalDetails({
      port: pointOfEntries.heathrowAirport.display,
      means: meansOfTransport.airplane.display,
      transportId: 'BA0193',
      documentReference: 'AWB-2026-0002',
    });
    await pages.arrivalDetails.saveAndContinue.click();

    await this.walkFromTransporterToReview(MANDATORY_ANSWERS.transporter.display, document, {
      addCph: false,
      afterParties: async () => {
        await this.answerPermanentAddresses(
          [MANDATORY_COMMODITY_LINES.domesticCat],
          [{ origin: 'placeOfDestination' }, MANDATORY_COMMODITY_LINES.domesticCat.permanentAddress],
        );
        await afterPermanentAddressesSaved();
      },
    });
    return referenceNumber;
  }

  async toDeclarationOfCurrentNotification(): Promise<void> {
    await this.animalsPages.notificationView.open(this.currentReferenceNumber());
    await this.animalsPages.notificationView.heading.waitFor(pageLoadWait);
    await this.continueFromReviewToDeclaration();
  }

  async submitFromReview(): Promise<void> {
    await this.continueFromReviewToDeclaration();
    await this.submitFromDeclaration();
  }

  async fromOverviewToDeclaration(): Promise<void> {
    await this.openReviewFromOverview();
    await this.continueFromReviewToDeclaration();
  }

  private async continueFromReviewToDeclaration(): Promise<void> {
    await this.animalsPages.notificationView.continueButton.click();
    await this.animalsPages.declaration.heading.waitFor(pageLoadWait);
  }

  async submitFromDeclaration(): Promise<void> {
    await this.animalsPages.declaration.confirmation.check();
    await this.animalsPages.declaration.continueButton.click();
    await this.animalsPages.confirmation.heading.waitFor(pageLoadWait);
  }
}
