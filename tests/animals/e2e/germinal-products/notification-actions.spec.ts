import type { Page } from '@playwright/test';
import type { GerminalProductsPages } from '@page-objects';
import { test, expect } from '@fixtures';
import {
  GERMINAL_ACTION_SUMMARY,
  GERMINAL_REVIEW,
  GERMINAL_STATUS,
  GERMINAL_UNKNOWN_REFERENCE,
  germinalAnswers,
  germinalCattleLine,
  germinalCommodityAnswers,
  germinalTwoLineAnswers,
} from '@domain/germinal-products/constants/germinal-products-pages';
import { expectPageNotFound } from '@page-objects/shared/page-not-found';
import { storedNotificationWithOutboxEvents } from '@adapters/db/animals-backend-notification';
import { skipUnlessComposeEnvironment } from '@utils/playwright/environment';

const TWO_LINE_QUANTITY_TOTAL = String(germinalTwoLineAnswers.reduce((total, { quantity }) => total + Number(quantity), 0));

const expectGerminalListOpenWithNoBanner = async (germinalProductsPages: GerminalProductsPages, page: Page) => {
  await expect(page).toHaveURL(germinalProductsPages.dashboard.expectedUrl);
  await expect(germinalProductsPages.dashboard.heading).toBeVisible();
  await expect(germinalProductsPages.dashboard.notificationBanners).toHaveCount(0);
};

test.describe('Germinal products notification actions', () => {
  test.beforeEach(() => {
    test.slow();
  });

  test('the submitted view is headed with its reference and offers Amend and Delete as links to the germinal pages and Copy as new in a form of its own', async ({
    germinalProductsJourney,
    germinalProductsPages,
  }) => {
    const referenceNumber = await germinalProductsJourney.toSubmittedView();

    const { viewHeader } = germinalProductsPages.notificationView;
    await expect(viewHeader.reference).toHaveText(referenceNumber);
    await expect(viewHeader.btnAmend).toHaveAttribute('href', germinalProductsPages.notificationAmend.expectedUrl(referenceNumber));
    await expect(viewHeader.btnDelete).toHaveAttribute('href', germinalProductsPages.deleteNotification.expectedUrl(referenceNumber));
    await expect(viewHeader.btnCopy).toHaveAttribute('form', 'view-header-copy');
    await expect(viewHeader.btnAmend).not.toHaveAttribute('form');
    await expect(viewHeader.btnDelete).not.toHaveAttribute('form');
  });

  test('Amend asks first on its own page with the total quantity of two lines, No, cancel leaves the notification submitted and Yes, amend opens the review being amended', async ({
    germinalProductsJourney,
    germinalProductsPages,
  }) => {
    const referenceNumber = await germinalProductsJourney.toAmendConfirmation(germinalTwoLineAnswers);
    const amend = germinalProductsPages.notificationAmend;

    await expect(amend.sentence).toBeVisible();
    await expect(amend.summaryRow(GERMINAL_ACTION_SUMMARY.referenceKey)).toContainText(referenceNumber);
    await expect(amend.summaryRow(GERMINAL_ACTION_SUMMARY.commodityKey)).toContainText(germinalCattleLine.commodityCode);
    await expect(amend.summaryRow(GERMINAL_ACTION_SUMMARY.numberKey)).toContainText(TWO_LINE_QUANTITY_TOTAL);
    await expect(amend.summaryRow(GERMINAL_ACTION_SUMMARY.originKey)).toContainText(germinalAnswers.countryCode.display);
    await expect(amend.journeyStrip).toHaveCount(0);

    await amend.cancelLink.click();
    await germinalProductsPages.notificationView.viewHeader.reference.waitFor();
    await expect(germinalProductsPages.notificationView.viewHeader.statusTag).toHaveText(GERMINAL_STATUS.submitted);

    await germinalProductsPages.notificationView.viewHeader.btnAmend.click();
    await amend.confirmAmend.click();
    await expect(germinalProductsPages.notificationView.statusTag).toHaveText(GERMINAL_STATUS.amend);
    expect(referenceNumber).toBe(germinalProductsPages.notificationView.referenceNumberFromUrl());
  });

  test('Cancel amend on the overview strip asks first and confirming returns to the view, submitted, with the submitted answers', async ({
    germinalProductsJourney,
    germinalProductsPages,
  }) => {
    const referenceNumber = await germinalProductsJourney.toCancelAmendConfirmation();

    await germinalProductsPages.notificationCancelAmend.confirm.click();

    const view = germinalProductsPages.notificationView;
    await expect(view.viewHeader.reference).toHaveText(referenceNumber);
    await expect(view.viewHeader.statusTag).toHaveText(GERMINAL_STATUS.submitted);
    const block = view.speciesBlock(germinalCattleLine);
    await expect(view.summaryValue(block, GERMINAL_REVIEW.quantityKey)).toHaveText(germinalCommodityAnswers.quantity);
  });

  test('Copy as new makes a germinal draft that keeps its certified for and temperature, and the same reference is not found under live animals', async ({
    animalsPages,
    germinalProductsJourney,
    germinalProductsPages,
    pages,
  }) => {
    const sourceReference = await germinalProductsJourney.toSubmittedView();

    await germinalProductsPages.notificationView.viewHeader.btnCopy.click();
    await germinalProductsPages.overview.heading.waitFor();

    const copyReference = germinalProductsPages.overview.referenceNumberFromUrl();
    expect(copyReference).not.toBe(sourceReference);
    expect(copyReference).toMatch(/^GBN-AG-/);
    await expect(pages.page).toHaveURL(germinalProductsPages.overview.expectedUrlPattern(copyReference));

    await germinalProductsJourney.openReviewFromOverview(copyReference);
    await expect(
      germinalProductsPages.notificationView.summaryCard(GERMINAL_REVIEW.additionalDetailsCard).locator('.govuk-summary-list__value'),
    ).toHaveText(GERMINAL_REVIEW.certifiedFor);

    await germinalProductsPages.consignmentDetails.open(copyReference);
    await expect(germinalProductsPages.consignmentDetails.temperature(germinalCommodityAnswers.temperature)).toBeChecked();

    await animalsPages.overview.open(copyReference);
    await expectPageNotFound(pages.page);
  });

  test('submit, amend, cancel amend, copy as new and delete store each germinal notification and write no outbox event', async ({
    germinalProductsJourney,
    germinalProductsPages,
  }) => {
    skipUnlessComposeEnvironment('the stored records and outbox are read from Mongo directly, which only the compose stack exposes');
    const sourceReference = await germinalProductsJourney.toCancelAmendConfirmation();
    const view = germinalProductsPages.notificationView;
    await germinalProductsPages.notificationCancelAmend.confirm.click();
    await view.viewHeader.reference.waitFor();
    await view.viewHeader.btnCopy.click();
    await germinalProductsPages.overview.heading.waitFor();
    const copyReference = germinalProductsPages.overview.referenceNumberFromUrl();
    await view.open(sourceReference);
    await view.viewHeader.btnDelete.click();
    await germinalProductsPages.deleteNotification.confirmDelete.click();
    await germinalProductsPages.dashboard.deletedBanner.waitFor();

    const source = await storedNotificationWithOutboxEvents(sourceReference);
    const copy = await storedNotificationWithOutboxEvents(copyReference);

    expect(source.document).toMatchObject({ category: 'GERMINAL_PRODUCTS', status: 'DELETED' });
    expect(copy.document).toMatchObject({ category: 'GERMINAL_PRODUCTS', status: 'DRAFT' });
    expect(source.outboxEvents).toEqual([]);
    expect(copy.outboxEvents).toEqual([]);
  });

  test('Delete asks first with the total quantity of two lines, and Yes, delete lands on the germinal list without the notification', async ({
    germinalProductsJourney,
    germinalProductsPages,
  }) => {
    const referenceNumber = await germinalProductsJourney.toDeleteConfirmation(germinalTwoLineAnswers);
    const confirmation = germinalProductsPages.deleteNotification;

    await expect(confirmation.summaryRow(GERMINAL_ACTION_SUMMARY.commodityKey)).toContainText(germinalCattleLine.commodityCode);
    await expect(confirmation.summaryRow(GERMINAL_ACTION_SUMMARY.numberKey)).toContainText(TWO_LINE_QUANTITY_TOTAL);
    await expect(confirmation.summaryRow(GERMINAL_ACTION_SUMMARY.originKey)).toContainText(germinalAnswers.countryCode.display);

    await confirmation.confirmDelete.click();

    await expect(germinalProductsPages.dashboard.deletedBanner).toBeVisible();
    await germinalProductsPages.dashboard.searchForReference(referenceNumber);
    await expect(germinalProductsPages.dashboard.notificationCards).toHaveCount(0);
  });

  test.describe('an action a notification cannot take opens the germinal list with no banner and changes nothing', () => {
    test('opening the amend page of a germinal draft returns to the germinal list with no banner and the draft unchanged', async ({
      germinalProductsJourney,
      germinalProductsPages,
      pages,
    }) => {
      const referenceNumber = await germinalProductsJourney.toOriginFromList();

      await germinalProductsPages.notificationAmend.open(referenceNumber);

      await expectGerminalListOpenWithNoBanner(germinalProductsPages, pages.page);
      await germinalProductsPages.dashboard.searchForReference(referenceNumber);
      await expect(germinalProductsPages.dashboard.cardStatusTag(referenceNumber)).toHaveText(GERMINAL_STATUS.draft);
    });

    test('opening the cancel-amend page of a germinal draft returns to the germinal list with no banner and the draft unchanged', async ({
      germinalProductsJourney,
      germinalProductsPages,
      pages,
    }) => {
      const referenceNumber = await germinalProductsJourney.toOriginFromList();

      await germinalProductsPages.notificationCancelAmend.open(referenceNumber);

      await expectGerminalListOpenWithNoBanner(germinalProductsPages, pages.page);
      await germinalProductsPages.dashboard.searchForReference(referenceNumber);
      await expect(germinalProductsPages.dashboard.cardStatusTag(referenceNumber)).toHaveText(GERMINAL_STATUS.draft);
    });

    test(
      'copying a reference no germinal notification holds returns to the germinal list with no banner and no draft made',
      { lock: '-exclusive-' },
      async ({ germinalProductsJourney, germinalProductsPages, pages }) => {
        const listedReference = await germinalProductsJourney.toSubmittedView();
        await germinalProductsJourney.toNotificationList();
        const cardsBefore = await germinalProductsPages.dashboard.notificationCards.count();

        await germinalProductsJourney.requestCopyOfUnknownReference(listedReference, GERMINAL_UNKNOWN_REFERENCE);

        await expectGerminalListOpenWithNoBanner(germinalProductsPages, pages.page);
        await expect(germinalProductsPages.dashboard.notificationCards).toHaveCount(cardsBefore);
        await germinalProductsPages.dashboard.searchForReference(listedReference);
        await expect(germinalProductsPages.dashboard.cardStatusTag(listedReference)).toHaveText(GERMINAL_STATUS.submitted);
      },
    );

    test('opening the delete page of a deleted germinal notification returns to the germinal list with no banner and the notification still absent', async ({
      germinalProductsJourney,
      germinalProductsPages,
      pages,
    }) => {
      const referenceNumber = await germinalProductsJourney.toDeleteConfirmation();
      await germinalProductsPages.deleteNotification.confirmDelete.click();
      await germinalProductsPages.dashboard.deletedBanner.waitFor();

      await germinalProductsPages.deleteNotification.open(referenceNumber);

      await expectGerminalListOpenWithNoBanner(germinalProductsPages, pages.page);
      await germinalProductsPages.dashboard.searchForReference(referenceNumber);
      await expect(germinalProductsPages.dashboard.notificationCards).toHaveCount(0);
    });
  });
});
