import { randomUUID } from 'node:crypto';
import type { PlantsPages } from '@page-objects';
import type { PlantsAddressBookPickerPage } from '@page-objects/plants/address-book-picker-page';
import type { InsNotificationTypePage } from '@page-objects/ins/notification-type-page';
import type { NotificationTypeOption } from '@domain/ins/constants/notification-types';
import { chooseTypeOnInsQuestion } from '@flows/animals/ins-type-question-steps';
import type { JourneyContext } from '@flows/shared/journey-context';
import type { AddressBookApiClient, AddressBookRecord } from '@adapters/http/address-book-api-client';
import { addressRoles, type AddressRole } from '@domain/shared/constants/address-types';
import { portByCode } from '@resources/reference-data/reference-data';
import { ALREADY_ARRIVED, NOT_YET_ARRIVED } from '@domain/plants/constants/arrival-status-page';

/** One commodity line's answers, keyed by field label. */
export type CommodityLine = Record<string, string>;

export type CategorisedLine = { category: string; line: CommodityLine };

export const POTATOES = 'Potatoes (seed or ware)';
export const PLANTS_FOR_PLANTING = 'Plants for planting';
export const WOOD_AND_CUT_TREES = 'Wood and cut trees';

export const SEED_POTATOES = 'Seed potatoes';
export const potatoLine = { Variety: 'Maris Piper', Quantity: '250', 'Intended use': 'Planting' };

export const plantsLine = {
  Genus: 'Quercus (oak)',
  Species: 'Quercus robur',
  'Commodity code': '0602 20 20',
  Quantity: '120',
  'EPPO code': 'QUERO',
};

export const nurseryAddress = (name: string, countryCode = 'GB', roles: AddressRole[] = [addressRoles.placeOfDestination]) => ({
  roles,
  name,
  addressLine1: '4 Nursery Lane',
  townOrCity: 'Perth',
  county: 'Perthshire',
  postcode: 'PH1 5EX',
  countryCode,
  phone: '01738 555 0143',
  email: 'review@example.co.uk',
});

export const renamedAndMovedNurseryAddress = (name: string) => ({
  ...nurseryAddress(name),
  townOrCity: 'Dundee',
  postcode: 'DD1 1AA',
});

export function arrivalDate(days: number): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + days);
  return new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London' }).format(date);
}

type ArrivalAnswers = {
  arrivalStatus?: string;
  days?: number;
};

type NotificationOptions = {
  type?: string;
  days?: number;
  contact?: boolean;
  countryCode?: string;
  roles?: AddressRole[];
  name?: string;
  existing?: AddressBookRecord;
};

export class PlantsJourney {
  constructor(
    private readonly plantsPages: PlantsPages,
    private readonly context: JourneyContext,
  ) {}

  async toDashboard(): Promise<void> {
    await this.plantsPages.dashboard.open();
    await this.plantsPages.dashboard.heading.waitFor();
  }

  /** Creates a notification, lands on the commodity-type page and returns its reference number. */
  async startNotification(): Promise<string> {
    await this.toDashboard();
    await this.plantsPages.dashboard.btnStartNewNotification.click();
    return this.recordReferenceOfCommodityTypePage();
  }

  /** Waits for the commodity-type page and returns the reference number of the notification it belongs to. */
  async recordReferenceOfCommodityTypePage(): Promise<string> {
    await this.plantsPages.commodityType.heading.waitFor();
    const referenceNumber = this.plantsPages.commodityType.referenceNumberFromUrl();
    this.context.recordReferenceNumber(referenceNumber);
    return referenceNumber;
  }

  /** Chooses `type` on the INS question, lands on the commodity-type page and returns the new notification's reference number. */
  async startNotificationFromInsTypeQuestion(notificationTypePage: InsNotificationTypePage, type: NotificationTypeOption): Promise<string> {
    await chooseTypeOnInsQuestion(notificationTypePage, type);
    return this.recordReferenceOfCommodityTypePage();
  }

  async toOverviewWithCommodityTypeSaved(commodityType: string): Promise<void> {
    const reference = this.plantsPages.commodityType.referenceNumberFromUrl();
    await this.chooseCommodityType(commodityType);
    await this.plantsPages.overview.open(reference);
    await this.plantsPages.overview.heading.waitFor();
  }

  /** Answers the commodity type and lands on the commodity-details page. */
  async chooseCommodityType(label: string): Promise<void> {
    await this.plantsPages.commodityType.commodityType(label).check();
    await this.plantsPages.commodityType.saveAndContinue.click();
    await this.plantsPages.commodityDetails.heading.waitFor();
  }

  async changeCommodityType(reference: string, label: string): Promise<void> {
    await this.plantsPages.commodityType.open(reference);
    await this.plantsPages.commodityType.commodityType(label).check();
    await this.plantsPages.commodityType.saveAndContinue.click();
  }

  /** Adds one line from the commodity-details page and lands on the commodities list. */
  async addCommodityLine(category: string, values: CommodityLine): Promise<void> {
    await this.plantsPages.commodityDetails.category(category).check();
    await this.plantsPages.commodityDetails.btnContinue.click();
    await this.plantsPages.commodityDetails.saveAndContinue.waitFor();
    await this.fillCommodityLine(values);
    await this.plantsPages.commodityDetails.saveAndContinue.click();
    await this.plantsPages.commodities.heading.waitFor();
  }

  async addAnotherCommodityLine(category: string, values: CommodityLine): Promise<void> {
    await this.plantsPages.commodities.btnAddAnother.click();
    await this.plantsPages.commodityDetails.heading.waitFor();
    await this.addCommodityLine(category, values);
  }

  async saveSeedPotatoLine(): Promise<string> {
    const reference = await this.startNotification();
    await this.chooseCommodityType(POTATOES);
    await this.addCommodityLine(SEED_POTATOES, potatoLine);
    return reference;
  }

  /** Continues from the commodities list to origin. */
  async toOrigin(): Promise<void> {
    await this.plantsPages.commodities.saveAndContinue.click();
    await this.plantsPages.origin.heading.waitFor();
  }

  async toOriginOfNewNotification(commodityType: string, categorisedLine?: CategorisedLine): Promise<string> {
    const defaultLineByCommodityType: Record<string, CategorisedLine> = {
      [POTATOES]: { category: SEED_POTATOES, line: potatoLine },
      [PLANTS_FOR_PLANTING]: { category: PLANTS_FOR_PLANTING, line: plantsLine },
      [WOOD_AND_CUT_TREES]: {
        category: 'Cut coniferous trees more than 3 metres high',
        line: {
          'Commodity code': '4403 25 10',
          Quantity: '40',
          'Size of the trees': '4.5',
          'Phytosanitary treatments applied': 'Kiln dried (KD)',
        },
      },
    };
    const { category, line } = categorisedLine ?? defaultLineByCommodityType[commodityType];
    const reference = await this.startNotification();
    await this.chooseCommodityType(commodityType);
    await this.addCommodityLine(category, line);
    await this.toOrigin();
    return reference;
  }

  async toArrivalStatusOfNewPlantsNotification(): Promise<string> {
    const reference = await this.toOriginOfNewNotification(PLANTS_FOR_PLANTING);
    await this.toArrivalStatus('Germany');
    return reference;
  }

  async toArrivalDetailsOfNewPotatoNotification(): Promise<string> {
    const reference = await this.toOriginOfNewNotification(POTATOES);
    await this.toArrivalDetails('France');
    return reference;
  }

  /** Answers the arrival section and lands on the place of destination. Pre-arrival, a week ahead, unless told otherwise. */
  async toDestinationOfNewNotification(
    commodityType: string,
    { arrivalStatus = NOT_YET_ARRIVED, days = 7 }: ArrivalAnswers = {},
  ): Promise<string> {
    let reference: string;
    if (commodityType === POTATOES) {
      reference = await this.toArrivalDetailsOfNewPotatoNotification();
      await this.plantsPages.arrivalDetails.arrivalTime.fill('14:30');
      await this.plantsPages.arrivalDetails.placeOfLanding.choose(portByCode('GB ABD').display);
    } else {
      reference = await this.toOriginOfNewNotification(commodityType);
      await this.toArrivalStatus('Germany');
      await this.answerArrivalStatus(arrivalStatus);
    }
    await this.plantsPages.arrivalDetails.arrivalDate.fill(arrivalDate(days));
    await this.plantsPages.arrivalDetails.saveAndContinue.click();
    await this.plantsPages.placeOfDestination.heading.waitFor();
    return reference;
  }

  /** Mints a consignor-role record, answers everything up to and including the place of
   * destination with a record of its own, and lands on the consignor page. */
  async toConsignorOfNewNotification(
    api: AddressBookApiClient,
    commodityType: string,
  ): Promise<{ reference: string; addressName: string; destinationName: string }> {
    const addressName = `Consignor Route Nursery ${randomUUID()}`;
    await api.createAddress(nurseryAddress(addressName, 'GB', [addressRoles.consignor]));
    const destinationName = `Consignor Route Destination ${randomUUID()}`;
    await api.createAddress(nurseryAddress(destinationName));
    const reference = await this.toDestinationOfNewNotification(commodityType);
    await this.chooseDestination(destinationName);
    await this.plantsPages.consignorSelect.heading.waitFor();
    return { reference, addressName, destinationName };
  }

  /** Mints a consignor-role record, picks it on the consignor page, saves, and lands on
   * identification numbers. */
  async toIdentificationNumbersViaConsignor(
    api: AddressBookApiClient,
    commodityType: string,
  ): Promise<{ reference: string; addressName: string }> {
    const { reference, addressName } = await this.toConsignorOfNewNotification(api, commodityType);
    await this.plantsPages.consignorSelect.search(addressName);
    await this.plantsPages.consignorSelect.address(addressName).check();
    await this.plantsPages.consignorSelect.saveAndContinue.click();
    await this.plantsPages.identificationNumbers.heading.waitFor();
    return { reference, addressName };
  }

  async chooseDestination(addressName: string): Promise<void> {
    await this.plantsPages.placeOfDestination.search(addressName);
    await this.plantsPages.placeOfDestination.address(addressName).check();
    await this.plantsPages.placeOfDestination.saveAndContinue.click();
  }

  /** Creates an address-book record holding the given role, searches the open picker for it,
   * ticks it, then deletes the record from the book. */
  async createSearchTickThenDeleteAddress(
    api: AddressBookApiClient,
    picker: PlantsAddressBookPickerPage,
    role: AddressRole,
  ): Promise<{ searchTerm: string }> {
    const addressName = `Deleted Before Save Nursery ${randomUUID()}`;
    const record = await api.createAddress(nurseryAddress(addressName, 'GB', [role]));
    await picker.search(addressName);
    await picker.address(addressName).check();
    await api.deleteAddress(record.id);
    return { searchTerm: addressName };
  }

  /** Names the country and lands on the arrival-status question. Not for potatoes: use `toArrivalDetails`. */
  async toArrivalStatus(country: string): Promise<void> {
    await this.plantsPages.origin.country.choose(country);
    await this.plantsPages.origin.saveAndContinue.click();
    await this.plantsPages.arrivalStatus.heading.waitFor();
  }

  /** Names the country on a potato notification and lands on the arrival details. */
  async toArrivalDetails(country: string): Promise<void> {
    await this.plantsPages.origin.country.choose(country);
    await this.plantsPages.origin.saveAndContinue.click();
    await this.plantsPages.arrivalDetails.heading.waitFor();
  }

  /** Answers the arrival-status question and lands on the arrival details. */
  async answerArrivalStatus(label: string): Promise<void> {
    await this.plantsPages.arrivalStatus.arrivalStatus(label).check();
    await this.plantsPages.arrivalStatus.saveAndContinue.click();
    await this.plantsPages.arrivalDetails.heading.waitFor();
  }

  private async fillCommodityLine(values: CommodityLine): Promise<void> {
    const typeAheadField = 'Genus';
    for (const [label, value] of Object.entries(values)) {
      if (label === typeAheadField) {
        await this.plantsPages.commodityDetails.selectGenus(value);
        continue;
      }
      await this.plantsPages.commodityDetails.field(label).fill(value);
    }
  }

  /**
   * Answers a notification through to Check your answers, picking one address-book
   * record for the contact (the same record for the place of destination, or, for
   * plants for planting, for the consignor instead). Mints the record unless
   * `existing` names one; plants for planting also mints a throwaway record for the
   * place of destination and returns it as `destinationAddress` (the same record as
   * `address` otherwise).
   */
  async completeNotification(
    api: AddressBookApiClient,
    {
      type = POTATOES,
      days = 7,
      contact = true,
      countryCode = 'GB',
      roles,
      name = `Review Nursery ${randomUUID()}`,
      existing,
    }: NotificationOptions = {},
  ): Promise<{ reference: string; address: AddressBookRecord; destinationAddress: AddressBookRecord }> {
    const isConsignorRoute = type === PLANTS_FOR_PLANTING;
    const address =
      existing ??
      (await api.createAddress(nurseryAddress(name, countryCode, roles ?? (isConsignorRoute ? [addressRoles.consignor] : undefined))));
    const reference = await this.toDestinationOfNewNotification(type, { arrivalStatus: ALREADY_ARRIVED, days });
    const destinationAddress = isConsignorRoute ? await api.createAddress(nurseryAddress(`${name} Destination`)) : address;
    if (isConsignorRoute) {
      await this.chooseDestination(destinationAddress.name);
      await this.plantsPages.consignorSelect.search(address.name);
      await this.plantsPages.consignorSelect.address(address.name).check();
      await this.plantsPages.consignorSelect.saveAndContinue.click();
      await this.plantsPages.identificationNumbers.supplier.fill('S123');
    } else {
      await this.chooseDestination(address.name);
      await this.plantsPages.identificationNumbers.producer.fill('P123');
      await this.plantsPages.identificationNumbers.crop.fill('C123');
    }
    await this.plantsPages.identificationNumbers.saveAndContinue.click();
    if (contact) {
      await this.plantsPages.consignmentContactSelect.search(address.name);
      await this.plantsPages.consignmentContactSelect.address(address.name).check();
    }
    await this.plantsPages.consignmentContactSelect.saveAndContinue.click();
    await this.plantsPages.notificationView.viewHeader.reference.waitFor();
    return { reference, address, destinationAddress };
  }

  async toDeclarationFromReview(): Promise<void> {
    await this.plantsPages.notificationView.btnContinue.click();
    await this.plantsPages.declaration.heading.waitFor();
  }

  async toDeclarationOf(reference: string): Promise<void> {
    await this.plantsPages.notificationView.open(reference);
    await this.toDeclarationFromReview();
  }

  async submitFromReview(): Promise<void> {
    await this.toDeclarationFromReview();
    await this.plantsPages.declaration.checkbox.check();
    await this.plantsPages.declaration.btnContinue.click();
    await this.plantsPages.confirmation.heading.waitFor();
  }

  async returnToDashboard(): Promise<void> {
    await this.plantsPages.overview.btnReturnToDashboard.click();
    await this.plantsPages.dashboard.heading.waitFor();
  }

  /** Searches the dashboard for the reference and opens its delete confirmation page. */
  async deleteFromDashboard(reference: string): Promise<void> {
    await this.plantsPages.dashboard.searchForReference(reference);
    await this.plantsPages.dashboard.delete(reference).click();
    await this.plantsPages.deleteNotification.heading.waitFor();
  }
}
