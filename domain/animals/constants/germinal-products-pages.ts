import type { CommodityLine } from '@domain/animals/constants/commodity-lines';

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

export const GERMINAL_OVERVIEW = {
  quantityRegion: 'Quantity summary',
  browserTitle: 'Overview - Import notification service - GOV.UK',
  cards: [
    { label: 'Units/pieces', caption: 'Total quantity in this consignment' },
    { label: 'Packages/boxes', caption: 'Total number of packages in this consignment' },
  ],
  descriptionOfTheGoodsSection: '2. Description of the goods',
  transportAndArrivalSection: '3. Transport and arrival',
  commodityDetailsTask: 'Commodity details',
  identificationDetailsTask: 'Identification details',
  consignmentTasks: ['Commodity details', 'Identification details'],
  transportTasks: ['Arrival details', 'Transit countries', 'Transport details'],
  completeStatus: 'Complete',
  toDoStatus: 'To do',
} as const;

export const GERMINAL_REVIEW = {
  commodityDetailsCard: 'Commodity details',
  temperatureKey: 'Temperature',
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
  noCommoditySelected: 'Select a commodity',
  noPurposeInInternalMarket: 'Select a purpose in the internal market',
  quantityRequired: 'Enter the quantity',
  arrivalDateNotReal: 'Enter a real arrival date',
  meansOfTransportRequired: 'Select a means of transport to the port of entry',
  transporterRequired: 'Select a transporter from the list',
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
