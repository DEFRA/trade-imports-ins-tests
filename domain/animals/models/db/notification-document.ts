import type { ObjectId } from 'mongodb';

type StoredAddress = {
  addressLine1: string;
  addressLine2?: string;
  townOrCity: string;
  county?: string;
  postcode: string;
  countryCode: string;
};

/**
 * A copy of the address-book record picked for the role, with no link back to
 * it. An unanswered role has none of these fields, so every field is optional.
 */
type StoredParty = {
  name?: string;
  email?: string;
  phone?: string;
  address?: StoredAddress;
};

/**
 * One animal-identifier unit on a species line — every unit, not just the
 * first.
 */
type StoredAnimalIdentifier = {
  microchip?: string;
  passport?: string;
  tattoo?: string;
  earTag?: string;
  horseName?: string;
  identificationDetails?: string;
  description?: string;
  permanentAddress?: StoredParty;
};

type StoredSpecies = {
  value: string;
  text: string;
  commonName?: string;
  noOfAnimals: number;
  noOfPackages: number;
  quantity?: number;
  totalGrossWeight?: string;
  donorNameOrId?: string;
  collectionDate?: string;
  productionDate?: string;
  identificationMark?: string;
  earTag?: string;
  passport?: string;
  microchip?: string;
  animalIdentifiers?: StoredAnimalIdentifier[];
};

type StoredCommodityComplement = {
  name: string;
  commodityCode?: string;
  description?: string;
  totalNoOfAnimals: number;
  totalNoOfPackages?: number;
  temperature?: string;
  species: StoredSpecies[];
};

type NotificationContent = {
  origin: {
    countryCode: string;
    requiresRegionCode: string;
    regionOfOriginCode?: string;
    internalReference?: string;
  };
  commodities: StoredCommodityComplement[];
  reasonForImport: string;
  additionalDetails: {
    certifiedFor?: string;
    unweanedAnimals: string;
  };
  placeOfOrigin?: StoredParty;
  consignor?: StoredParty;
  consignee?: StoredParty;
  importer?: StoredParty;
  destination?: StoredParty;
  cphNumber?: string;
  transport: {
    portOfEntry?: string;
    /** A calendar date, stored as a `YYYY-MM-DD` string. */
    arrivalDate?: string;
    meansOfTransport: string;
    transportIdentification?: string;
    transportDocumentReference?: string;
    transitedCountries?: string[];
    transporter?: {
      name: string;
      address: Partial<StoredAddress>;
      approvalNumber: string;
      type: string;
    };
  };
  purposeInInternalMarket?: string;
  destinationCountry?: string;
  portOfExit?: string;
  /** A calendar date, stored as a `YYYY-MM-DD` string. */
  exitDate?: string;
};

export const STORED_NOTIFICATION_KEYS = [
  'origin',
  'commodities',
  'reasonForImport',
  'additionalDetails',
  'placeOfOrigin',
  'consignor',
  'consignee',
  'importer',
  'destination',
  'cphNumber',
  'transport',
  'purposeInInternalMarket',
  'destinationCountry',
  'portOfExit',
  'exitDate',
] as const satisfies readonly (keyof NotificationContent)[];

export type NotificationDocument = {
  _id: ObjectId;
  referenceNumber: string | null;
  notification: NotificationContent;
  fulfilments?: unknown[];
  /** Pre-amend snapshot of notification content. Present only during an in-flight amendment. */
  preAmendNotification?: NotificationContent;
  /** The enum constant name the frontend's set id maps to, such as `GERMINAL_PRODUCTS`. Absent on a record stored with none. */
  category?: string;
  status: string;
  created: Date;
  updated: Date;
  _class: string;
};
