import type { CommodityLine } from '@domain/germinal-products/constants/commodity-lines';
import { type CountryCode, countryCodes } from '@domain/germinal-products/constants/country-codes';
import { documentTypes } from '@domain/germinal-products/constants/document-types';
import { DOCUMENT_ISSUE_DATE } from '@domain/germinal-products/constants/file-upload';
import { MEANS_OF_TRANSPORT_REQUIRED_MESSAGE, meansOfTransport } from '@domain/germinal-products/constants/means-of-transport';
import { pointOfEntries } from '@domain/germinal-products/constants/point-of-entries';
import { SELECT_TRANSPORTER_ERROR, transporters } from '@domain/germinal-products/constants/transporters';
import {
  CONSIGNEE_NAME,
  CONSIGNOR_NAME,
  DESTINATION_NAME,
  IMPORTER_NAME,
  PLACE_OF_ORIGIN_NAME,
} from '@domain/shared/constants/journey-party-names';
import { type YesNoValue, yesNoValues } from '@domain/shared/constants/yes-no-values';
import { fileUploadPaths } from '@resources/file-upload/paths';
import { getRelativeAppDateText } from '@utils/date-utils';

export type GerminalPartyAnswers = {
  consignor: string;
  placeOfDestination: string;
  placeOfOrigin: string;
  consignee: string;
  importer: string;
};

export type GerminalOriginAnswers = {
  countryCode?: CountryCode;
  requiresRegionCode?: YesNoValue;
  regionCode?: string;
  internalReference?: string;
};

export type GerminalDocumentAnswer = {
  reference: string;
  /** As typed into the date field, d/m/yyyy. */
  issueDate: string;
  filePath: string;
  /** The document-type code the select submits, e.g. ITAHC. */
  type: string;
};

/** What a user says about a germinal products notification on the pages outside the description of the goods. */
export const germinalAnswers = {
  countryCode: countryCodes.eu.france,
  requiresRegionCode: yesNoValues.no,
  regionCode: '75',
  parties: {
    consignor: CONSIGNOR_NAME,
    placeOfDestination: DESTINATION_NAME,
    placeOfOrigin: PLACE_OF_ORIGIN_NAME,
    consignee: CONSIGNEE_NAME,
    importer: IMPORTER_NAME,
  } satisfies GerminalPartyAnswers,
  arrivalDate: getRelativeAppDateText({ monthOffset: 1 }),
  pointOfEntry: pointOfEntries.aberdeenHarbour,
  meansOfTransport: meansOfTransport.roadVehicle,
  transportIdentification: 'FR-892-LK',
  transportDocumentReference: 'CMR-2026-884721',
  transporter: transporters.garciaLivestockTransport,
} as const;

export const germinalItahcDocument: GerminalDocumentAnswer = {
  reference: 'GBHC1234567890',
  issueDate: DOCUMENT_ISSUE_DATE,
  filePath: fileUploadPaths.safeFile1kbPdf,
  type: documentTypes.itahc,
};

export const GERMINAL_SERVICE_NAVIGATION = ['Dashboard', 'Address book', 'Manage account', 'Log out'] as const;

export const GERMINAL_ORIGIN = {
  heading: 'Origin of the import',
  caption: 'About the consignment',
  countryLabel: 'Country of origin',
  countrySelectText: 'Select a country',
  regionRequirementLegend: 'Does the consignment have a region of origin code?',
  regionRequirementHint:
    'Check the health certificate for a region of origin code. You can add the code later if you do not have the certificate now.',
  regionRequirementOptions: ['Yes', 'No'],
  regionCodeLabel: 'Enter the region of origin code',
  regionCodeHint: 'Enter up to 5 characters.',
  internalReferenceLabel: 'Your internal reference for this consignment (optional)',
  internalReferenceHint: 'Enter any internal reference you want to use to identify this consignment, or leave blank.',
  errors: {
    countryRequired: 'Select a country of origin',
    regionCodeRequired: 'Enter the region of origin code',
    regionCodeMaxLength: 'Region of origin code must be 5 characters or less',
    internalReferenceMaxLength: 'Internal reference must be 58 characters or less',
  },
} as const;

export const GERMINAL_COMMODITY_SELECTION = {
  heading: 'What are you importing?',
  searchLabel: 'Search for a commodity',
  noCommoditySelectedError: 'Select a commodity',
} as const;

export const GERMINAL_TRANSIT_COUNTRY_SELECT_TEXT = 'Select a country';

export const GERMINAL_DOCUMENTS = {
  guidance: {
    opening:
      'You must attach an ITAHC if this consignment requires one. If you do not have it now, you can add it later. All documents should be uploaded before the consignment arrives at the UK port. Documents must be in English and you must upload all pages.',
    otherDocumentsLead: 'Other documents you may need to attach include:',
    otherDocuments: ['import licences or authorisations', 'commercial documents or invoices'],
    additionalDocumentsSummary: 'Check which additional documents you must upload',
  },
  typeSelectText: 'Select one',
  offeredTypeLabels: [
    'ITAHC (Intra Trade Animal Health Certificate)',
    'Other veterinary certificate / veterinary declaration',
    'Self-declaration',
    'Journey log',
    'Import permit / authorisation',
    'CITES permit/certificate',
    'Air waybill',
    'Sea waybill',
    'Rail waybill',
    'Bill of lading',
    'Commercial invoice',
    'Packing list / species list',
    'Other supporting documents',
  ],
} as const;

export const GERMINAL_ADDRESSES_HEADING = 'Consignment addresses';

export const GERMINAL_COMMODITY_INSET =
  'You must submit a separate notification for every single health certificate. You must also submit a notification for goods that do not need an health certificate.';

export const GERMINAL_SEARCH_HINT =
  'You can search for semen, ova or embryos, or by common name (for example, cattle), Latin name (Bos taurus) or commodity code (05119985).';

export const GERMINAL_SEARCH_TERM = 'cattle';

export const GERMINAL_COMMODITY_CODES = ['05111000', '05119985'] as const;

export const germinalCattleLine = {
  searchTerm: GERMINAL_SEARCH_TERM,
  commodityCode: '05111000',
  latinName: 'Bos taurus',
  commonName: 'Domestic Cattle',
} as const satisfies CommodityLine;

export const germinalReasonHints = {
  internalMarket: 'For consignments intended for sale or use in Great Britain (England, Scotland or Wales).',
  transit:
    'For consignments moving through Great Britain for direct travel to a third country, that will enter Great Britain at one port or airport and leave from a different one within England, Scotland or Wales.',
} as const;

export const germinalPurposes = [
  {
    display: 'Transfer of ownership - Sale/gift',
    hint: 'Any movement of a consignment that has as its aim the sale of or the transfer of ownership of the consignment from one person or entity to another.',
  },
  {
    display: 'Breeding',
    hint: 'Consignments for reproduction. This includes animals and germinal products intended to contribute to the genetic pool of a breeding program, improve livestock quality, or produce offspring.',
  },
  {
    display: 'Research',
    hint: 'Animals and germinal products for use in scientific or medical research.',
  },
  {
    display: 'Production',
    hint: 'Animals and germinal products that are farmed for the production of meat, milk, eggs, wool or any other animal product or by-product.',
  },
] as const;

export const GERMINAL_PURPOSE_ERROR = 'Select a purpose in the internal market';
export const GERMINAL_PORT_OF_EXIT_ERROR = 'Select a port of exit';
export const GERMINAL_DESTINATION_COUNTRY_ERROR = 'Select a destination country';

export const germinalBuffaloLine = {
  searchTerm: 'Bubalus bubalis',
  commodityCode: '05111000',
  latinName: 'Bubalus bubalis',
  commonName: 'Water Buffalo',
} as const satisfies CommodityLine;

export const GERMINAL_COMMODITY_DETAILS = {
  heading: 'Commodity details',
  caption: 'Description of the goods',
  quantityLabel: 'Quantity (unit/pieces)',
  packagesLabel: 'Number of packages',
  inlineErrorPrefix: 'Error:',
  weightLabel: 'Total gross weight',
  weightSuffix: 'kg',
  temperatureLegend: 'Temperature',
  temperatureHint: 'How the products will be stored.',
  temperatureOptions: ['Ambient', 'Chilled', 'Frozen'],
  errors: {
    quantityRequired: 'Enter the quantity',
    quantityWholeNumber: 'Enter a whole number greater than 0',
    quantityAboveMax: 'Quantity must be 1,000 or less',
    packagesWholeNumber: 'Number of packages must be a whole number greater than 0',
    weightInvalid: 'Enter a number greater than 0',
    weightAboveMax: 'Total gross weight must be 1,000kg or less',
    weightDecimalPlaces: 'Total gross weight must have 2 decimal places or fewer',
  },
} as const;

export const germinalCommodityAnswers = {
  quantity: '40',
  secondQuantity: '7',
  packages: '2',
  weight: '24.50',
  decimalWeight: '12.5',
  temperature: 'Chilled',
} as const;

export const GERMINAL_IDENTIFICATION = {
  heading: 'Identification details',
  browserTitle: 'Identification details - Import notification service - GOV.UK',
  caption: 'Description of the goods',
  changeQuantityLink: 'Change number of animals',
  quantityColumnHeading: 'Quantity (unit/pieces)',
  donorLabel: 'Donor name/ID',
  collectionDateLabel: 'Collection date',
  productionDateLabel: 'Production date',
  identificationMarkLabel: 'Identification number/mark',
  dateHint: 'For example, 27/03/2026',
  chooseDateToggle: 'Choose date',
  errorSummaryTitle: 'There is a problem',
  errors: {
    donorNameOrIdMaxLength: 'Donor name/ID must be 58 characters or less',
    identificationMarkMaxLength: 'Identification number/mark must be 58 characters or less',
    collectionDateFormat: 'Enter a collection date in the format DD/MM/YYYY',
    productionDateFormat: 'Enter a production date in the format DD/MM/YYYY',
    collectionDateInvalid: 'Collection date must be a real date',
    productionDateInvalid: 'Production date must be a real date',
  },
  formHeading: (speciesLabel: string) => `Enter details for ${speciesLabel}`,
} as const;

export const germinalIdentificationChecks = {
  tooLong: 'x'.repeat(59),
  longestAccepted: `Ab 1-/.,é${'z'.repeat(49)}`,
  wrongShapeDate: '2026-09-01',
  unrealCollectionDate: '99/99/2026',
  unrealProductionDate: '31/02/2026',
  twoOneDigitPartsDate: '1/9/2026',
  pastDate: '1/1/1990',
  futureDate: '31/12/2099',
} as const;

export const germinalIdentificationAnswers = {
  donor: 'Donor-7731',
  collectionDate: '27/3/2026',
  collectionDateIso: '2026-03-27',
  productionDate: '2/4/2026',
  productionDateIso: '2026-04-02',
  identificationMark: 'MARK-5521',
} as const;

const commodityDetailsTask = 'Commodity details';
const identificationDetailsTask = 'Identification details';

export const GERMINAL_OVERVIEW = {
  quantityRegion: 'Quantity summary',
  browserTitle: 'Overview - Import notification service - GOV.UK',
  cards: [
    { label: 'Units/pieces', caption: 'Total quantity in this consignment' },
    { label: 'Packages/boxes', caption: 'Total number of packages in this consignment' },
  ],
  descriptionOfTheGoodsSection: '2. Description of the goods',
  transportAndArrivalSection: '3. Transport and arrival',
  originTask: 'Where is this consignment coming from?',
  commodityTask: 'What are you importing?',
  importReasonTask: 'Main import reason',
  consignmentAddressesTask: 'Consignment addresses',
  commodityDetailsTask,
  identificationDetailsTask,
  consignmentTasks: [commodityDetailsTask, identificationDetailsTask],
  transportTasks: ['Arrival details', 'Transit countries', 'Transport details'],
  completeStatus: 'Complete',
  toDoStatus: 'To do',
} as const;

export const GERMINAL_REVIEW = {
  originOfImportCard: 'Origin of import',
  mainImportReasonCard: 'Main import reason',
  additionalDetailsCard: 'Additional details',
  arrivalDetailsCard: 'Arrival details',
  consignmentAddressesCard: 'Consignment addresses',
  commodityDetailsCard: 'Commodity details',
  temperatureKey: 'Temperature',
  certifiedForKey: 'Certified for',
  certifiedFor: 'Germinal products',
  weightKey: 'Total gross weight',
  quantityKey: 'Quantity (unit/pieces)',
  packagesKey: 'Number of packages',
  identificationHeading: 'Identification details',
  addressRoles: ['Place of origin', 'Consignor', 'Consignee', 'Importer', 'Place of destination'],
  noQuantityError: (species: string) => `Enter the quantity for ${species}`,
  noIdentifierError: (species: string) => `Enter at least 1 animal identifier for ${species}`,
} as const;

export const GERMINAL_CONFIRMATION = {
  headings: {
    outstanding: 'Before the consignment is imported',
    transporting: 'Transporting the consignment',
    viewOrAmend: 'How to view or amend this notification',
    help: 'Getting help',
  },
  transportParagraphs: [
    'Tell the transporter that this consignment must go directly to the place of destination on entry to Great Britain.',
    'The animals or consignment may need to be inspected.',
  ],
  itahcReminder: 'upload the ITAHC and any other required documents',
} as const;

export const germinalBovineSemenWalk = {
  quantity: germinalCommodityAnswers.quantity,
  packages: '3',
  weight: '12.5',
  temperature: 'Frozen',
  donor: germinalIdentificationAnswers.donor,
  referenceNumberCaption: 'Your reference number',
} as const;

export const GERMINAL_SAVE_AND_RETURN_ERRORS = {
  noCommoditySelected: GERMINAL_COMMODITY_SELECTION.noCommoditySelectedError,
  noPurposeInInternalMarket: GERMINAL_PURPOSE_ERROR,
  quantityRequired: GERMINAL_COMMODITY_DETAILS.errors.quantityRequired,
  arrivalDateNotReal: 'Enter a real arrival date',
  meansOfTransportRequired: MEANS_OF_TRANSPORT_REQUIRED_MESSAGE,
  transporterRequired: SELECT_TRANSPORTER_ERROR,
  documentTypeRequired: 'Select a document type',
  dateOfIssueRequired: 'Enter a date of issue',
  documentFileRequired: 'Upload a document',
} as const;

export const GERMINAL_AMEND = {
  heading: 'Amend this notification?',
  sentence: 'Confirm that you want to amend this notification.',
  confirmButton: 'Yes, amend',
  cancelLink: 'No, cancel',
} as const;

export const GERMINAL_ACTION_SUMMARY = {
  referenceKey: 'Reference number',
  commodityKey: 'Commodity',
  numberKey: 'Number',
  originKey: 'Origin',
} as const;

export const GERMINAL_UNKNOWN_REFERENCE = 'GBN-AG-00-000000';

export const GERMINAL_STATUS = {
  submitted: 'Submitted',
  draft: 'Draft',
  amend: 'Amend',
} as const;

export const germinalTwoLineAnswers = [
  { line: germinalCattleLine, quantity: germinalCommodityAnswers.quantity },
  { line: germinalBuffaloLine, quantity: germinalCommodityAnswers.secondQuantity },
] as const;
