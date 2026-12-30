import { test, expect } from '@fixtures';
import { LIVE_ANIMALS_TRANSPORTING } from '@domain/animals/constants/confirmation-page';
import { ALL_ANSWERS, ALL_ANSWERS_WITHOUT_DOCUMENT, MANDATORY_ANSWERS } from '@domain/animals/constants/journey-options';
import {
  ALL_COMMODITY_LINES,
  CHICKEN_FLOCK_LINE,
  MANDATORY_COMMODITY_LINES,
} from '@domain/animals/constants/journey-commodity-line-answers';

const CUSTOMS_ENQUIRIES_HREF =
  'https://www.gov.uk/government/organisations/hm-revenue-customs/contact/customs-international-trade-and-excise-enquiries';
const CALL_CHARGES_HREF = 'https://www.gov.uk/call-charges';
const ITAHC_STILL_TO_UPLOAD = ['upload the ITAHC and any other required documents'];
const IDENTIFIER_STILL_TO_COMPLETE = ['complete the animal identifier information in the notification'];

test.describe('Import notification submitted page', { tag: '@duplicated-in-frontend' }, () => {
  test.beforeEach(async ({ animalsSeededJourney, animalsPages }) => {
    const referenceNumber = await animalsSeededJourney.createSubmittedNotification(ALL_ANSWERS_WITHOUT_DOCUMENT);
    await animalsSeededJourney.resumeInUi(referenceNumber, animalsPages.confirmation);
  });

  test(
    'lists only the ITAHC as still to upload when no document was uploaded and every identification field is filled',
    { tag: '@cross-browser' },
    async ({ animalsPages }) => {
      await expect(animalsPages.confirmation.outstandingItems).toHaveText(ITAHC_STILL_TO_UPLOAD);
    },
  );

  test('shows the transporting section as three paragraphs and two bullets', async ({ animalsPages }) => {
    for (const paragraph of LIVE_ANIMALS_TRANSPORTING.paragraphs) {
      await expect(animalsPages.confirmation.transportingParagraph(paragraph)).toHaveCount(1);
    }
    await expect(animalsPages.confirmation.transportingBullets).toHaveText(LIVE_ANIMALS_TRANSPORTING.bullets);
  });

  test('says the notification can be viewed or changed from the dashboard', async ({ animalsPages }) => {
    await expect(animalsPages.confirmation.viewOrChangeSentence).toHaveText(
      'You can view or change this notification from your dashboard.',
    );
  });

  test('opens the contact HMRC link in a new tab and says so', async ({ animalsPages }) => {
    const link = animalsPages.confirmation.contactHmrcLink;

    await expect(link).toHaveAttribute('href', CUSTOMS_ENQUIRIES_HREF);
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(link).toHaveAttribute('rel', 'noreferrer noopener');
  });

  test('opens the call charges link in a new tab and says so', async ({ animalsPages }) => {
    const link = animalsPages.confirmation.callChargesLink;

    await expect(link).toHaveAttribute('href', CALL_CHARGES_HREF);
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(link).toHaveAttribute('rel', 'noreferrer noopener');
  });
});

test.describe('Import notification submitted page for a notification not yet submitted', { tag: '@duplicated-in-frontend' }, () => {
  test('sends a draft through its declaration to its review page', async ({ animalsSeededJourney, animalsPages, pages }) => {
    const referenceNumber = await animalsSeededJourney.createDraftNotification();
    const declarationRequest = pages.page.waitForRequest(animalsPages.declaration.expectedUrlPattern(referenceNumber));

    await animalsPages.confirmation.open(referenceNumber);
    await declarationRequest;

    await expect(pages.page).toHaveURL(animalsPages.notificationView.expectedUrlPattern(referenceNumber));
    await animalsPages.notificationView.viewHeader.expectDraftReview(referenceNumber);
  });
});

test.describe('Import notification submitted page after an ITAHC was uploaded', { tag: '@duplicated-in-frontend' }, () => {
  test('shows only the transporting, view or amend and help sections once an ITAHC is uploaded and every identification field is filled', async ({
    animalsSeededJourney,
    animalsPages,
  }) => {
    test.slow();
    const referenceNumber = await animalsSeededJourney.createSubmittedWithItahcUploadedInUi(animalsPages, ALL_ANSWERS_WITHOUT_DOCUMENT);

    await animalsPages.confirmation.open(referenceNumber);

    await expect(animalsPages.confirmation.sectionHeadings).toHaveText([
      'Transporting the consignment',
      'How to view or amend this notification',
      'Getting help',
    ]);
  });
});

test.describe('Import notification submitted page after a document other than the ITAHC was uploaded', () => {
  test('lists the ITAHC as still to upload when only a veterinary health certificate was uploaded', async ({
    animalsJourney,
    animalsPages,
  }) => {
    test.slow();
    await animalsJourney.submitNotification(ALL_ANSWERS);

    await expect(animalsPages.confirmation.outstandingItems).toHaveText(ITAHC_STILL_TO_UPLOAD);
  });
});

const FILLED_CHICKEN_FLOCK_LINE = { ...ALL_COMMODITY_LINES.chicken, noOfAnimals: CHICKEN_FLOCK_LINE.noOfAnimals };

const IDENTIFICATION_FIELD_CASES = [
  {
    title: 'lists the identifier item after the ITAHC when a horse has a microchip and no passport',
    commodityLines: [MANDATORY_COMMODITY_LINES.horseByMicrochip],
    outstandingItems: [...ITAHC_STILL_TO_UPLOAD, ...IDENTIFIER_STILL_TO_COMPLETE],
  },
  {
    title: 'lists only the ITAHC when a chicken flock of many animals has one record with every identification field filled',
    commodityLines: [FILLED_CHICKEN_FLOCK_LINE],
    outstandingItems: ITAHC_STILL_TO_UPLOAD,
  },
  {
    title: 'lists the identifier item after the ITAHC when a chicken flock of many animals has a flock ID and no description',
    commodityLines: [{ ...FILLED_CHICKEN_FLOCK_LINE, description: undefined }],
    outstandingItems: [...ITAHC_STILL_TO_UPLOAD, ...IDENTIFIER_STILL_TO_COMPLETE],
  },
  {
    title: 'lists the identifier item after the ITAHC when a chicken has every identifier and free-text field filled and no hatching date',
    commodityLines: [{ ...ALL_COMMODITY_LINES.chicken, hatchingDate: undefined }],
    outstandingItems: [...ITAHC_STILL_TO_UPLOAD, ...IDENTIFIER_STILL_TO_COMPLETE],
  },
  {
    title: 'lists only the ITAHC when a chicken has every identification field filled, classification and hatching date included',
    commodityLines: [ALL_COMMODITY_LINES.chicken],
    outstandingItems: ITAHC_STILL_TO_UPLOAD,
  },
];

test.describe('Import notification submitted page for each identification field left blank or filled', () => {
  for (const { title, commodityLines, outstandingItems } of IDENTIFICATION_FIELD_CASES) {
    test(title, async ({ animalsSeededJourney, animalsPages }) => {
      const referenceNumber = await animalsSeededJourney.createSubmittedNotification({ ...MANDATORY_ANSWERS, commodityLines });
      await animalsSeededJourney.resumeInUi(referenceNumber, animalsPages.confirmation);

      await expect(animalsPages.confirmation.outstandingItems).toHaveText(outstandingItems);
    });
  }
});
