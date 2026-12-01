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
  formHeading: (speciesLabel: string) => `Enter details for ${speciesLabel}`,
} as const;

export const germinalIdentificationAnswers = {
  donor: 'Donor-7731',
  collectionDate: '27/3/2026',
  collectionDateIso: '2026-03-27',
  productionDate: '2/4/2026',
  productionDateIso: '2026-04-02',
  identificationMark: 'MARK-5521',
} as const;
