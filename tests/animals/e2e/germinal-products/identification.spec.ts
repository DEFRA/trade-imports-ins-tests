import { test, expect } from '@fixtures';
import {
  GERMINAL_IDENTIFICATION,
  germinalCattleLine,
  germinalCommodityAnswers,
  germinalIdentificationAnswers,
} from '@domain/animals/constants/germinal-products-pages';
import { NOTIFICATION_SUBMITTED } from '@domain/animals/models/db/outbox-event-document';
import { withOutbox } from '@flows/animals/outbox';
import { storedNotification } from '@flows/animals/stored-notification';
import { skipUnlessComposeEnvironment } from '@utils/playwright/environment';

const answers = germinalIdentificationAnswers;

test.describe('Germinal products Identification details', () => {
  test.beforeEach(async ({ germinalProductsJourney }) => {
    await germinalProductsJourney.toIdentification();
  });

  test('opens from a valid Commodity details save with the browser title and heading Identification details under Description of the goods', async ({
    germinalProductsPages,
    pages,
  }) => {
    const identification = germinalProductsPages.identification;
    await expect(identification.heading).toBeVisible();
    await expect(identification.caption).toBeVisible();
    await expect(pages.page).toHaveTitle(GERMINAL_IDENTIFICATION.browserTitle);
  });

  test('gives each species a panel with its heading, a Change number of animals link to Commodity details and one form heading, with no panel button', async ({
    germinalProductsPages,
    pages,
  }) => {
    const saveButtonTexts = ['Save and continue', 'Save and return to overview'];
    const identification = germinalProductsPages.identification;
    await expect(identification.panelHeading(germinalCattleLine)).toBeVisible();
    await expect(identification.formHeading(germinalCattleLine)).toBeVisible();
    await expect(pages.page.getByRole('button').filter({ hasNotText: 'Choose date' })).toHaveText(saveButtonTexts);
    await expect(pages.page.getByRole('table')).toHaveCount(1);
    await expect(identification.selectedCommodities.table).toBeVisible();
    await expect(identification.selectedCommodities.bodyRows).toHaveCount(1);

    await identification.changeQuantityLink.click();

    await expect(germinalProductsPages.consignmentDetails.heading).toBeVisible();
  });

  test('asks the donor, the collection date, the production date and the identification mark in that order and nothing else', async ({
    germinalProductsPages,
  }) => {
    const identification = germinalProductsPages.identification;
    await expect(identification.fieldLabels).toHaveText([
      GERMINAL_IDENTIFICATION.donorLabel,
      GERMINAL_IDENTIFICATION.collectionDateLabel,
      GERMINAL_IDENTIFICATION.productionDateLabel,
      GERMINAL_IDENTIFICATION.identificationMarkLabel,
    ]);
    await expect(identification.textFields).toHaveCount(4);
  });

  test('heads the Selected commodities columns with Quantity (unit/pieces) and shows the species quantity', async ({
    germinalProductsPages,
  }) => {
    const { selectedCommodities, columnHeadings } = germinalProductsPages.identification;
    await expect(columnHeadings).toHaveText(['Commodity code', 'Species', GERMINAL_IDENTIFICATION.quantityColumnHeading, 'Actions']);
    await expect(selectedCommodities.countCell(selectedCommodities.rowFor(germinalCattleLine))).toHaveText(
      germinalCommodityAnswers.quantity,
    );
  });

  test('keeps the answers typed before Save and continue and shows them again when reopened', async ({
    germinalProductsPages,
    journeyContext,
  }) => {
    const identification = germinalProductsPages.identification;
    await identification.fillAnswers(answers);
    await identification.saveAndContinue.click();
    await germinalProductsPages.arrivalDetails.heading.waitFor();

    await identification.open(journeyContext.referenceNumber ?? '');

    await identification.expectAnswersShown(answers);
  });

  test('keeps the answers typed before Save and return to overview and shows them again when reopened', async ({
    germinalProductsPages,
    journeyContext,
  }) => {
    const identification = germinalProductsPages.identification;
    await identification.fillAnswers(answers);
    await identification.saveAndReturnToOverview.click();
    await germinalProductsPages.overview.heading.waitFor();

    await identification.open(journeyContext.referenceNumber ?? '');

    await identification.expectAnswersShown(answers);
  });

  test('holds the donor, the identification mark and both dates as YYYY-MM-DD on the stored species line', async ({
    germinalProductsPages,
    journeyContext,
  }) => {
    test.slow();
    skipUnlessComposeEnvironment('the stored record is read from Mongo directly, which only the compose stack exposes');
    const identification = germinalProductsPages.identification;
    await identification.fillAnswers(answers);
    await identification.saveAndContinue.click();
    await germinalProductsPages.arrivalDetails.heading.waitFor();
    const referenceNumber = journeyContext.referenceNumber ?? '';

    const document = await storedNotification(referenceNumber);

    const [commodity] = document.notification.commodities;
    expect(commodity.species).toEqual([
      expect.objectContaining({
        text: germinalCattleLine.latinName,
        donorNameOrId: answers.donor,
        collectionDate: answers.collectionDateIso,
        productionDate: answers.productionDateIso,
        identificationMark: answers.identificationMark,
      }),
    ]);
  });

  test('publishes a species trade line holding exactly the profile fields, with none of the four answers', async ({
    notificationApi,
    journeyContext,
  }) => {
    test.slow();
    skipUnlessComposeEnvironment('the published event is read from Mongo directly, which only the compose stack exposes');
    const draft = await notificationApi.createNotification({
      commodities: [
        {
          commodityCode: germinalCattleLine.commodityCode,
          species: [
            {
              text: germinalCattleLine.latinName,
              commonName: germinalCattleLine.commonName,
              quantity: Number(germinalCommodityAnswers.quantity),
              donorNameOrId: answers.donor,
              collectionDate: answers.collectionDateIso,
              productionDate: answers.productionDateIso,
              identificationMark: answers.identificationMark,
            },
          ],
        },
      ],
    });
    journeyContext.recordReferenceNumber(draft.referenceNumber);
    await notificationApi.submitNotification(draft.referenceNumber, draft.concurrencyToken);

    const event = await withOutbox((outbox) => outbox.singleEventOf(draft.referenceNumber, NOTIFICATION_SUBMITTED));

    const [tradeLine] = event.data.specifiedConsignment.includedConsignmentItem?.[0].includedTradeLineItem ?? [];
    expect(Object.keys(tradeLine).sort()).toEqual([
      'applicableClassification',
      'commonName',
      'description',
      'individualTradeProductInstance',
      'physicalReferencedLogisticsPackage',
      'scientificName',
      'specifiedLineTradeDelivery',
    ]);
  });

  test('goes back to Commodity details', async ({ germinalProductsPages }) => {
    await germinalProductsPages.identification.linkBack.click();

    await expect(germinalProductsPages.consignmentDetails.heading).toBeVisible();
  });
});
