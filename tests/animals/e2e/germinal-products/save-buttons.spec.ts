import { test, expect } from '@fixtures';
import { countryCodes } from '@domain/germinal-products/constants/country-codes';
import {
  GERMINAL_COMMODITY_DETAILS,
  GERMINAL_IDENTIFICATION,
  GERMINAL_SAVE_AND_RETURN_ERRORS,
  germinalBuffaloLine,
  germinalCattleLine,
  germinalAnswers,
  germinalCommodityAnswers,
  germinalIdentificationAnswers,
  germinalIdentificationChecks,
  germinalItahcDocument,
} from '@domain/germinal-products/constants/germinal-products-pages';
import { importReasons } from '@domain/germinal-products/constants/import-reasons';
import { internalMarketPurposes } from '@domain/germinal-products/constants/internal-market-purposes';
import type { GerminalProductsJourney } from '@flows/germinal-products/journey';
import type { GerminalProductsPages } from '@page-objects';
import type { NotificationPage } from '@page-objects/shared/base-page';

type Fixtures = { journey: GerminalProductsJourney; pages: GerminalProductsPages };

type Refusal = {
  enterAnswer: (fixtures: Fixtures) => Promise<void>;
  messages: string[];
  expectAnswerKept: (fixtures: Fixtures) => Promise<void>;
  expectNothingSaved: (fixtures: Fixtures) => Promise<void>;
};

type PageCase = {
  page: string;
  pageObject: (pages: GerminalProductsPages) => NotificationPage;
  reach: (fixtures: Fixtures) => Promise<string>;
  reopen: (pages: GerminalProductsPages, referenceNumber: string) => Promise<void>;
  enterValidAnswer: (fixtures: Fixtures) => Promise<void>;
  expectValidAnswerSaved: (fixtures: Fixtures) => Promise<void>;
};

type RefusingPageCase = PageCase & { refusal: Refusal };

const errors = GERMINAL_SAVE_AND_RETURN_ERRORS;
const checks = germinalIdentificationChecks;
const details = GERMINAL_COMMODITY_DETAILS.errors;
const unrealArrivalDate = '31/02/2026';
const documentReference = 'ITAHC-0001';
const transitCountry = countryCodes.eu.belgium.display;

async function saveValidAnswerToOverviewAndExpectItKept(
  { pageObject, reach, reopen, enterValidAnswer, expectValidAnswerSaved }: PageCase,
  fixtures: Fixtures,
): Promise<void> {
  const referenceNumber = await reach(fixtures);
  await enterValidAnswer(fixtures);

  await pageObject(fixtures.pages).saveAndReturnToOverview.click();

  await expect(fixtures.pages.overview.heading).toBeVisible();
  await reopen(fixtures.pages, referenceNumber);
  await expectValidAnswerSaved(fixtures);
}

const refusingPageCases: RefusingPageCase[] = [
  {
    page: 'What are you importing?',
    pageObject: (pages) => pages.commoditySelection,
    reach: ({ journey }) => journey.toCommodities(),
    reopen: (pages, referenceNumber) => pages.commoditySelection.open(referenceNumber),
    refusal: {
      enterAnswer: async ({ pages }) => {
        await pages.commoditySelection.searchBox.fill(germinalCattleLine.latinName);
      },
      messages: [errors.noCommoditySelected],
      expectAnswerKept: async ({ pages }) => {
        await expect(pages.commoditySelection.searchBox).toHaveValue(germinalCattleLine.latinName);
      },
      expectNothingSaved: async ({ pages }) => {
        await expect(pages.commoditySelection.searchBox).toHaveValue('');
        await expect(pages.commoditySelection.selectedSummary).toHaveCount(0);
      },
    },
    enterValidAnswer: ({ pages }) => pages.commoditySelection.searchAndCheckSpecies([germinalCattleLine]),
    expectValidAnswerSaved: async ({ pages }) => {
      await expect(pages.commoditySelection.speciesEntry(germinalCattleLine)).toBeVisible();
    },
  },
  {
    page: 'Main import reason',
    pageObject: (pages) => pages.importReason,
    reach: ({ journey }) => journey.toImportReason(),
    reopen: (pages, referenceNumber) => pages.importReason.open(referenceNumber),
    refusal: {
      enterAnswer: async ({ pages }) => {
        await pages.importReason.reason(importReasons.internalMarket.display).check();
      },
      messages: [errors.noPurposeInInternalMarket],
      expectAnswerKept: async ({ pages }) => {
        await expect(pages.importReason.reason(importReasons.internalMarket.display)).toBeChecked();
      },
      expectNothingSaved: async ({ pages }) => {
        await expect(pages.importReason.reason(importReasons.internalMarket.display)).not.toBeChecked();
      },
    },
    enterValidAnswer: async ({ pages }) => {
      await pages.importReason.reason(importReasons.internalMarket.display).check();
      await pages.importReason.purpose(internalMarketPurposes.breeding.display).check();
    },
    expectValidAnswerSaved: async ({ pages }) => {
      await expect(pages.importReason.reason(importReasons.internalMarket.display)).toBeChecked();
      await expect(pages.importReason.purpose(internalMarketPurposes.breeding.display)).toBeChecked();
    },
  },
  {
    page: 'Commodity details',
    pageObject: (pages) => pages.consignmentDetails,
    reach: ({ journey }) => journey.toConsignmentDetails([germinalCattleLine, germinalBuffaloLine]),
    reopen: (pages, referenceNumber) => pages.consignmentDetails.open(referenceNumber),
    refusal: {
      enterAnswer: ({ pages }) => pages.consignmentDetails.fillQuantityFor(germinalBuffaloLine, germinalCommodityAnswers.secondQuantity),
      messages: [errors.quantityRequired],
      expectAnswerKept: async ({ pages }) => {
        await expect(await pages.consignmentDetails.quantityFor(germinalBuffaloLine)).toHaveValue(germinalCommodityAnswers.secondQuantity);
      },
      expectNothingSaved: async ({ pages }) => {
        await expect(await pages.consignmentDetails.quantityFor(germinalBuffaloLine)).toHaveValue('');
      },
    },
    enterValidAnswer: async ({ pages }) => {
      await pages.consignmentDetails.fillQuantityFor(germinalCattleLine, germinalCommodityAnswers.quantity);
      await pages.consignmentDetails.fillQuantityFor(germinalBuffaloLine, germinalCommodityAnswers.secondQuantity);
    },
    expectValidAnswerSaved: async ({ pages }) => {
      await expect(await pages.consignmentDetails.quantityFor(germinalCattleLine)).toHaveValue(germinalCommodityAnswers.quantity);
      await expect(await pages.consignmentDetails.quantityFor(germinalBuffaloLine)).toHaveValue(germinalCommodityAnswers.secondQuantity);
    },
  },
  {
    page: 'Identification details',
    pageObject: (pages) => pages.identification,
    reach: ({ journey }) => journey.toIdentification(),
    reopen: (pages, referenceNumber) => pages.identification.open(referenceNumber),
    refusal: {
      enterAnswer: async ({ pages }) => {
        await pages.identification.donor.fill(checks.tooLong);
      },
      messages: [GERMINAL_IDENTIFICATION.errors.donorNameOrIdMaxLength],
      expectAnswerKept: async ({ pages }) => {
        await expect(pages.identification.donor).toHaveValue(checks.tooLong);
      },
      expectNothingSaved: async ({ pages }) => {
        await expect(pages.identification.donor).toHaveValue('');
      },
    },
    enterValidAnswer: async ({ pages }) => {
      await pages.identification.donor.fill(germinalIdentificationAnswers.donor);
    },
    expectValidAnswerSaved: async ({ pages }) => {
      await expect(pages.identification.donor).toHaveValue(germinalIdentificationAnswers.donor);
    },
  },
  {
    page: 'Arrival details',
    pageObject: (pages) => pages.arrivalDetails,
    reach: ({ journey }) => journey.toArrivalDetails(),
    reopen: (pages, referenceNumber) => pages.arrivalDetails.open(referenceNumber),
    refusal: {
      enterAnswer: async ({ pages }) => {
        await pages.arrivalDetails.fillArrivalDate(unrealArrivalDate);
      },
      messages: [errors.arrivalDateNotReal, errors.meansOfTransportRequired],
      expectAnswerKept: async ({ pages }) => {
        await expect(pages.arrivalDetails.arrivalDate).toHaveValue(unrealArrivalDate);
      },
      expectNothingSaved: async ({ pages }) => {
        await expect(pages.arrivalDetails.arrivalDate).toHaveValue('');
      },
    },
    enterValidAnswer: ({ journey }) => journey.fillArrivalDetails(),
    expectValidAnswerSaved: async ({ pages }) => {
      await expect(pages.arrivalDetails.transportIdentification).toHaveValue(germinalAnswers.transportIdentification);
    },
  },
  {
    page: 'Transport details',
    pageObject: (pages) => pages.transporter,
    reach: ({ journey }) => journey.toTransporters(),
    reopen: (pages, referenceNumber) => pages.transporter.open(referenceNumber),
    refusal: {
      enterAnswer: async () => {},
      messages: [errors.transporterRequired],
      expectAnswerKept: async ({ pages }) => {
        await pages.transporter.searchBox.fill(germinalAnswers.transporter.display);
        await expect(pages.transporter.rowFor(germinalAnswers.transporter.display)).toBeVisible();
        await expect(pages.transporter.transporter(germinalAnswers.transporter.display)).not.toBeChecked();
      },
      expectNothingSaved: async ({ pages }) => {
        await pages.transporter.searchBox.fill(germinalAnswers.transporter.display);
        await expect(pages.transporter.transporter(germinalAnswers.transporter.display)).not.toBeChecked();
      },
    },
    enterValidAnswer: ({ pages }) => pages.transporter.chooseTransporter(germinalAnswers.transporter.display),
    expectValidAnswerSaved: async ({ pages }) => {
      await expect(pages.transporter.transporter(germinalAnswers.transporter.display)).toBeChecked();
    },
  },
];

const transitCountriesCase: PageCase = {
  page: 'Transit countries',
  pageObject: (pages) => pages.transitedCountries,
  reach: ({ journey }) => journey.toTransitCountries(),
  reopen: (pages, referenceNumber) => pages.transitedCountries.open(referenceNumber),
  enterValidAnswer: ({ pages }) => pages.transitedCountries.addCountry(transitCountry),
  expectValidAnswerSaved: async ({ pages }) => {
    await expect(pages.transitedCountries.addedCountryNames).toHaveText([transitCountry]);
  },
};

const uploadDocumentsCase: RefusingPageCase = {
  page: 'Upload documents',
  pageObject: (pages) => pages.accompanyingDocuments,
  reach: ({ journey }) => journey.toDocuments(),
  reopen: (pages, referenceNumber) => pages.accompanyingDocuments.open(referenceNumber),
  refusal: {
    enterAnswer: async ({ pages }) => {
      await pages.accompanyingDocuments.documentReference.fill(documentReference);
    },
    messages: [errors.documentTypeRequired, errors.dateOfIssueRequired, errors.documentFileRequired],
    expectAnswerKept: async ({ pages }) => {
      await expect(pages.accompanyingDocuments.documentReference).toHaveValue(documentReference);
    },
    expectNothingSaved: async ({ pages }) => {
      await expect(pages.accompanyingDocuments.addedDocumentRows).toHaveCount(0);
    },
  },
  enterValidAnswer: ({ pages }) => pages.accompanyingDocuments.uploadDocumentAndWaitForScan(germinalItahcDocument),
  expectValidAnswerSaved: async ({ pages }) => {
    await expect(pages.accompanyingDocuments.documentRow(germinalItahcDocument.reference)).toBeVisible();
  },
};

test.describe('Germinal products Save and return to overview checks what Save and continue checks', () => {
  test('on Commodity details shows the same errors in the same order for a blank quantity, a weight of 0 and a weight over 1,000', async ({
    germinalProductsJourney,
    germinalProductsPages,
  }) => {
    const consignmentDetails = germinalProductsPages.consignmentDetails;
    await germinalProductsJourney.toConsignmentDetails([germinalCattleLine, germinalBuffaloLine]);
    await consignmentDetails.fillQuantityFor(germinalBuffaloLine, germinalCommodityAnswers.secondQuantity);
    await consignmentDetails.fillWeightFor(germinalCattleLine, '0');
    await consignmentDetails.fillWeightFor(germinalBuffaloLine, '1001');
    const expected = [details.quantityRequired, details.weightInvalid, details.weightAboveMax];

    await consignmentDetails.saveAndContinue.click();
    await expect(consignmentDetails.errorSummaryLinks).toHaveText(expected);
    await consignmentDetails.saveAndReturnToOverview.click();

    await expect(consignmentDetails.errorSummaryLinks).toHaveText(expected);
  });

  test('on Identification details shows the same errors in the same order for a donor over 58 characters and a collection date that is not real', async ({
    germinalProductsJourney,
    germinalProductsPages,
  }) => {
    const identification = germinalProductsPages.identification;
    await germinalProductsJourney.toIdentification();
    await identification.donor.fill(checks.tooLong);
    await identification.collectionDate.fill(checks.unrealCollectionDate);
    const expected = [GERMINAL_IDENTIFICATION.errors.donorNameOrIdMaxLength, GERMINAL_IDENTIFICATION.errors.collectionDateInvalid];

    await identification.saveAndContinue.click();
    await expect(identification.errorSummaryLinks).toHaveText(expected);
    await identification.saveAndReturnToOverview.click();

    await expect(identification.errorSummaryLinks).toHaveText(expected);
  });

  for (const { page, pageObject, reach, reopen, refusal } of [...refusingPageCases, uploadDocumentsCase]) {
    test(`on ${page} stays on the page with its refused answer's messages in the summary and inline, keeps what was entered and saves nothing`, async ({
      germinalProductsJourney,
      germinalProductsPages,
    }) => {
      const fixtures = { journey: germinalProductsJourney, pages: germinalProductsPages };
      const pageUnderTest = pageObject(germinalProductsPages);
      const referenceNumber = await reach(fixtures);
      await refusal.enterAnswer(fixtures);

      await pageUnderTest.saveAndReturnToOverview.click();

      await expect(pageUnderTest.errorSummaryLinks).toHaveText(refusal.messages);
      for (const message of refusal.messages) {
        await expect(pageUnderTest.errorMessages.filter({ hasText: message })).toHaveCount(1);
      }
      await expect(germinalProductsPages.overview.heading).toHaveCount(0);
      await refusal.expectAnswerKept(fixtures);

      await reopen(germinalProductsPages, referenceNumber);
      await refusal.expectNothingSaved(fixtures);
    });
  }

  for (const pageCase of [...refusingPageCases, transitCountriesCase]) {
    test(`on ${pageCase.page} saves a valid answer and shows the overview`, async ({ germinalProductsJourney, germinalProductsPages }) => {
      await saveValidAnswerToOverviewAndExpectItKept(pageCase, { journey: germinalProductsJourney, pages: germinalProductsPages });
    });
  }

  test(`on ${uploadDocumentsCase.page} saves a valid answer and shows the overview`, async ({
    germinalProductsJourney,
    germinalProductsPages,
  }) => {
    test.slow();

    await saveValidAnswerToOverviewAndExpectItKept(uploadDocumentsCase, { journey: germinalProductsJourney, pages: germinalProductsPages });
  });
});
