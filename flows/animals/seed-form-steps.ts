import type { FormFields } from '@adapters/http/frontend-form-client';
import { type CommodityLineAnswer } from '@domain/animals/constants/journey-commodity-line-answers';
import { assertConsistentAnswers, type NotificationAnswers, type PartyAnswers } from '@domain/animals/constants/journey-options';
import { speciesCheckboxValue } from '@domain/animals/constants/commodity-lines';

export type PartyIds = Record<keyof PartyAnswers, string>;

export type SeedStep = {
  slug: string;
  form: FormFields;
  returnsHtml?: boolean;
};

/**
 * How far a seeded draft is answered. `unlocked` answers origin and commodity, which opens the other tasks;
 * `partial` goes on through arrival; `ready` answers every section, so the draft can be declared.
 */
export type DraftStage = 'unlocked' | 'partial' | 'ready';

const consignmentDetailsForm = (lines: CommodityLineAnswer[]): FormFields => {
  const form: FormFields = {};
  lines.forEach((line, index) => {
    form[`numberOfAnimalsQuantity-${index}`] = String(line.noOfAnimals);
    if (line.noOfPackages !== undefined) {
      form[`numberOfPackages-${index}`] = String(line.noOfPackages);
    }
  });
  return form;
};

const identificationForm = (lines: CommodityLineAnswer[]): FormFields => {
  const form: FormFields = {};
  lines.forEach((line, index) => {
    if (line.earTag) {
      form[`animalIdentifierEarTag-${index}`] = line.earTag;
    }
    if (line.passportNumber) {
      form[`animalIdentifierPassport-${index}`] = line.passportNumber;
    }
    if (line.microchip) {
      form[`animalIdentifierMicrochip-${index}`] = line.microchip;
    }
    if (line.tattoo) {
      form[`animalIdentifierTattoo-${index}`] = line.tattoo;
    }
    if (line.identificationNumber) {
      form[`animalIdentifierIdentificationNumber-${index}`] = line.identificationNumber;
    }
    if (line.flockId) {
      form[`animalIdentifierFlockId-${index}`] = line.flockId;
    }
    if (line.classification) {
      form[`animalIdentifierClassification-${index}`] = line.classification;
    }
    if (line.hatchingDate) {
      form[`animalIdentifierHatchingDate-${index}`] = line.hatchingDate;
    }
    if (line.identificationDetails) {
      form[`identificationDetails-${index}`] = line.identificationDetails;
    }
    if (line.description) {
      form[`description-${index}`] = line.description;
    }
  });
  return form;
};

const permanentAddressForm = (lines: CommodityLineAnswer[]): FormFields => {
  const form: FormFields = {};
  lines.forEach((line, lineIndex) => {
    if (!line.permanentAddress) {
      return;
    }
    const { permanentAddress: address } = line;
    for (let unitIndex = 0; unitIndex < line.noOfAnimals; unitIndex += 1) {
      const key = `${lineIndex}-${unitIndex}`;
      form[`option-${key}`] = address.origin;
      if (address.origin === 'newAddress') {
        form[`nameOrOrganisationName-${key}`] = address.nameOrOrganisationName;
        form[`addressLine1-${key}`] = address.addressLine1;
        if (address.addressLine2) {
          form[`addressLine2-${key}`] = address.addressLine2;
        }
        form[`townOrCity-${key}`] = address.townOrCity;
        if (address.county) {
          form[`county-${key}`] = address.county;
        }
        form[`postcode-${key}`] = address.postcode;
        form[`email-${key}`] = address.email;
        form[`phone-${key}`] = address.phone;
      }
    }
  });
  return form;
};

const originStep = (answers: NotificationAnswers): SeedStep => ({
  slug: 'origin',
  form: {
    countryOfOrigin: answers.countryCode.value,
    regionOfOriginCodeRequirement: answers.requiresRegionCode.toLowerCase(),
    regionOfOriginCodeSuffix: answers.regionCode ?? '',
    ...(answers.internalReference && { internalReferenceNumber: answers.internalReference }),
  },
});

const commoditySteps = (answers: NotificationAnswers): SeedStep[] => {
  const lines = answers.commodityLines;
  const searchSteps: SeedStep[] = lines.map((line) => ({
    slug: 'commodities',
    form: { commoditySearch: line.species.searchTerm, action: 'search' },
    returnsHtml: true,
  }));
  return [
    ...searchSteps,
    { slug: 'commodities', form: { species: lines.map(({ species }) => speciesCheckboxValue(species)) } },
    { slug: 'consignment-details', form: consignmentDetailsForm(lines) },
    { slug: 'commodities/identification', form: identificationForm(lines) },
  ];
};

/** Questions the seeded trader leaves unchosen. */
export type UnansweredQuestion = 'mainImportReason' | 'certifiedFor' | 'unweaned';

export type SeedOptions = { leaveUnanswered?: UnansweredQuestion[] };

const fieldsUnlessUnanswered = (leaveUnanswered: UnansweredQuestion[], question: UnansweredQuestion, fields: FormFields): FormFields =>
  leaveUnanswered.includes(question) ? {} : fields;

const consignmentSteps = (answers: NotificationAnswers, leaveUnanswered: UnansweredQuestion[]): SeedStep[] => [
  {
    slug: 'import-reason',
    form: fieldsUnlessUnanswered(leaveUnanswered, 'mainImportReason', {
      reasonForImport: answers.importReason.value,
      purposeInInternalMarket: answers.internalMarketPurpose.value,
    }),
  },
  {
    slug: 'additional-details',
    form: {
      ...fieldsUnlessUnanswered(leaveUnanswered, 'certifiedFor', { animalsCertifiedFor: answers.certifiedFor.value }),
      ...fieldsUnlessUnanswered(leaveUnanswered, 'unweaned', {
        containsUnweanedAnimals: answers.unweanedAnimals.toLowerCase(),
      }),
    },
  },
];

const addressSteps = (parties: PartyIds, answers: NotificationAnswers): SeedStep[] => {
  const permanentAddressFields = permanentAddressForm(answers.commodityLines);
  return [
    { slug: 'consignors/select', form: { party: parties.consignor } },
    { slug: 'destinations/select', form: { party: parties.placeOfDestination } },
    { slug: 'place-of-origin/select', form: { party: parties.placeOfOrigin } },
    { slug: 'consignees/select', form: { party: parties.consignee } },
    { slug: 'importers/select', form: { party: parties.importer } },
    ...(Object.keys(permanentAddressFields).length > 0 ? [{ slug: 'permanent-address', form: permanentAddressFields }] : []),
    { slug: 'addresses', form: {} },
    {
      slug: 'cph-number',
      form: { cphCounty: answers.cph.county, cphParish: answers.cph.parish, cphHolding: answers.cph.holding },
    },
  ];
};

const arrivalStep = (answers: NotificationAnswers): SeedStep => ({
  slug: 'port-of-entry',
  form: {
    arrivalDateAtPort: answers.arrivalDate,
    portOfEntry: answers.pointOfEntry.value,
    meansOfTransport: answers.meansOfTransport.value,
    transportIdentification: answers.transportIdentification,
    transportDocumentReference: answers.transportDocumentReference,
  },
});

const transportSteps = (answers: NotificationAnswers): SeedStep[] => [
  ...(answers.transitedCountries
    ? [{ slug: 'transit-countries', form: { transitedCountries: answers.transitedCountries.map(({ value }) => value) } }]
    : []),
  { slug: 'transporters', form: { transporter: answers.transporter.value } },
];

const continueToCheckYourAnswersSteps = (): SeedStep[] => [
  { slug: 'accompanying-documents', form: {} },
  { slug: 'addresses', form: {} },
];

export const seedSteps = async (
  resolveParties: (names: PartyAnswers) => Promise<PartyIds>,
  stage: DraftStage,
  answers: NotificationAnswers,
  { leaveUnanswered = [] }: SeedOptions = {},
): Promise<SeedStep[]> => {
  assertConsistentAnswers(answers);
  if (answers.accompanyingDocument) {
    throw new Error('The seeded journey cannot upload an accompanying document: the form client sends no files.');
  }
  const unlocked = [originStep(answers), ...commoditySteps(answers)];
  if (stage === 'unlocked') {
    return unlocked;
  }
  const parties = await resolveParties(answers.parties);
  const throughArrival = [
    ...unlocked,
    ...consignmentSteps(answers, leaveUnanswered),
    ...addressSteps(parties, answers),
    arrivalStep(answers),
  ];
  return stage === 'partial' ? throughArrival : [...throughArrival, ...transportSteps(answers), ...continueToCheckYourAnswersSteps()];
};

export const declarationStep: { reviewSlug: string; slug: string; review: FormFields; declare: FormFields } = {
  reviewSlug: 'notification-view',
  slug: 'declaration',
  review: { step: 'review' },
  declare: { step: 'declare', declaration: 'confirmed' },
};
