import { MANDATORY_ANSWERS } from '@domain/animals/constants/journey-options';
import { GERMINAL_OVERVIEW, germinalAnswers } from '@domain/germinal-products/constants/germinal-products-pages';
import { WHOLE_REFERENCE_NUMBER_PATTERN as ANIMALS_REFERENCE } from '@domain/animals/constants/reference-number-patterns';
import { expectLiveAnimalsNotificationUnchanged } from '@flows/animals/live-animals-notification-checks';
import { WHOLE_REFERENCE_NUMBER_PATTERN as PLANTS_REFERENCE } from '@domain/plants/constants/reference-number-patterns';
import type { InsNotificationTypePage } from '@page-objects/ins/notification-type-page';
import { originOf, requireBaseUrl } from '@page-objects/shared/base-page';
import {
  GERMINAL_PRODUCTS,
  LIVE_ANIMALS,
  NOTIFICATION_TYPE_OPTIONS,
  NOTIFICATION_TYPE_REQUIRED_ERROR,
  PLANTS_FOR_PLANTING,
  PLANTS_OPTIONS,
} from '@domain/ins/constants/notification-types';
import { SET_BASES } from '@page-objects/shared/sets';
import { recordMainFrameNavigationPaths } from '@utils/playwright/main-frame-navigations';

import type { Page } from '@playwright/test';

import { test, expect } from '@fixtures';
import { clearAuthCookieFor } from '@fixtures/auth-state';

const QUESTION_TITLE = 'What are you importing? - Import notification service - GOV.UK';

const SIGN_IN_PATH = '/auth/sign-in';
const SIGN_IN_CALLBACK_PATH = '/auth/sign-in-oidc';

const expectOptionsListedInOrderAndUnselected = async (notificationTypePage: InsNotificationTypePage) => {
  await expect(notificationTypePage.options).toHaveCount(NOTIFICATION_TYPE_OPTIONS.length);
  expect(await notificationTypePage.options.evaluateAll((radios) => radios.map((radio) => radio.getAttribute('value')))).toEqual(
    NOTIFICATION_TYPE_OPTIONS.map(({ value }) => value),
  );
  for (const { label } of NOTIFICATION_TYPE_OPTIONS) {
    await expect(notificationTypePage.option(label)).not.toBeChecked();
  }
};

const recordHandOverNavigations = (page: Page) => ({
  animalsNavigations: recordMainFrameNavigationPaths(page, originOf('TRADE_IMPORTS_ANIMALS_FRONTEND_BASE_URL')),
  plantsNavigations: recordMainFrameNavigationPaths(page, originOf('TRADE_IMPORTS_PLANTS_FRONTEND_BASE_URL')),
});

test.describe('INS notification type question', { tag: ['@animals-frontend', '@plants-frontend'] }, () => {
  test('Back from the question returns to the INS home and neither journey frontend is visited', async ({ pages, insPages }) => {
    const { animalsNavigations, plantsNavigations } = recordHandOverNavigations(pages.page);

    const notificationTypePage = insPages.notificationType;

    await notificationTypePage.open();
    await expect(notificationTypePage.linkDashboard).toHaveAttribute('aria-current', 'true');
    await notificationTypePage.linkBack.click();

    await expect(insPages.dashboard.heading).toBeVisible();
    await expect(pages.page).toHaveURL((url) => url.pathname === insPages.dashboard.expectedUrl);
    expect(animalsNavigations).toEqual([]);
    expect(plantsNavigations).toEqual([]);
  });

  test(
    'the question offers five unselected options under the caption, one Continue button and the alpha banner',
    { tag: '@cross-browser' },
    async ({ pages, insPages }) => {
      const notificationTypePage = insPages.notificationType;

      await notificationTypePage.open();

      await expect(pages.page).toHaveTitle(QUESTION_TITLE);
      await expect(notificationTypePage.caption).toHaveText('About the consignment');
      await expectOptionsListedInOrderAndUnselected(notificationTypePage);
      await expect(notificationTypePage.hints).toHaveCount(0);
      await expect(notificationTypePage.buttons).toHaveCount(1);
      await expect(notificationTypePage.links).toHaveCount(0);
      await expect(notificationTypePage.btnContinue).toBeVisible();
      await expect(notificationTypePage.journeyStrip).toHaveCount(0);
      await expect(notificationTypePage.alphaPhaseBanner).toContainText(
        'This is a new service. Help us improve it and give your feedback by email.',
      );
      await expect(notificationTypePage.alphaPhaseBanner.getByRole('link')).toHaveAttribute('href', /^mailto:/);
    },
  );

  test('continuing with nothing chosen shows the error summary, the inline error and an Error: title', async ({ pages, insPages }) => {
    const notificationTypePage = insPages.notificationType;
    await notificationTypePage.open();

    await notificationTypePage.btnContinue.click();

    await expect(notificationTypePage.errorSummary).toContainText('There is a problem');
    await expect(notificationTypePage.errorSummaryLink(NOTIFICATION_TYPE_REQUIRED_ERROR)).toHaveAttribute('href', '#notificationType');
    await expect(notificationTypePage.optionsError).toContainText(NOTIFICATION_TYPE_REQUIRED_ERROR);
    await expect(pages.page).toHaveTitle(`Error: ${QUESTION_TITLE}`);
  });

  test(
    'choosing Live animals signs the user in to the animals service and opens a new draft at Origin of the import, whose Save and continue opens What are you importing?',
    { tag: '@cross-browser' },
    async ({ insPages, animalsPages, animalsJourney, pages }) => {
      test.slow();
      const { animalsNavigations, plantsNavigations } = recordHandOverNavigations(pages.page);

      const reference = await animalsJourney.startNotificationFromInsTypeQuestion(insPages.notificationType, LIVE_ANIMALS);

      await expect(animalsPages.originOfImport.heading).toBeVisible();
      expect(reference).toMatch(ANIMALS_REFERENCE);
      await expect(animalsPages.originOfImport.statusTag).toHaveText('Draft');
      await expect(animalsPages.originOfImport.notificationReference).toContainText(reference);
      expect(animalsNavigations).toEqual([
        `${SET_BASES.liveAnimals}/start`,
        SIGN_IN_PATH,
        SIGN_IN_CALLBACK_PATH,
        `${SET_BASES.liveAnimals}/start`,
        `${SET_BASES.liveAnimals}/notifications/${reference}/origin`,
      ]);
      expect(plantsNavigations).toEqual([]);

      await animalsJourney.fillOriginOfImport();
      await animalsJourney.saveOriginOfImport();

      await expect(animalsPages.commoditySelection.heading).toBeVisible();
      await expect(pages.page).toHaveURL(animalsPages.commoditySelection.expectedUrlPattern(reference));
    },
  );

  test('choosing Germinal products signs the user in to the animals service and opens a new germinal products draft at Origin of the import', async ({
    insPages,
    germinalProductsPages,
    germinalProductsJourney,
    pages,
  }) => {
    test.slow();
    const { animalsNavigations, plantsNavigations } = recordHandOverNavigations(pages.page);

    const reference = await germinalProductsJourney.startGerminalProductsNotificationFromInsTypeQuestion(insPages.notificationType);

    await expect(germinalProductsPages.originOfImport.heading).toBeVisible();
    expect(reference).toMatch(ANIMALS_REFERENCE);
    await expect(germinalProductsPages.originOfImport.statusTag).toHaveText('Draft');
    await expect(germinalProductsPages.originOfImport.notificationReference).toContainText(reference);
    expect(animalsNavigations).toEqual([
      `${SET_BASES.germinalProducts}/start`,
      SIGN_IN_PATH,
      SIGN_IN_CALLBACK_PATH,
      `${SET_BASES.germinalProducts}/start`,
      `${SET_BASES.germinalProducts}/notifications/${reference}/origin`,
    ]);
    expect(plantsNavigations).toEqual([]);
  });

  for (const plantsOption of PLANTS_OPTIONS) {
    test(`choosing ${plantsOption.label} signs the user in to the plants service and opens a new plants draft at its first page`, async ({
      insPages,
      plantsJourney,
      plantsPages,
      pages,
    }) => {
      test.slow();
      const { animalsNavigations, plantsNavigations } = recordHandOverNavigations(pages.page);

      const reference = await plantsJourney.startNotificationFromInsTypeQuestion(insPages.notificationType, plantsOption);

      await expect(plantsPages.commodityType.heading).toBeVisible();
      expect(reference).toMatch(PLANTS_REFERENCE);
      expect(plantsNavigations).toEqual([
        `${SET_BASES.highRiskPlants}/start`,
        SIGN_IN_PATH,
        SIGN_IN_CALLBACK_PATH,
        `${SET_BASES.highRiskPlants}/start`,
        `${SET_BASES.highRiskPlants}/notifications/${reference}/commodity-type`,
      ]);
      expect(animalsNavigations).toEqual([]);
    });
  }
});

test.describe('INS home Create new', () => {
  test('Create new on the INS home links to the question on the INS origin and shows every option unselected', async ({
    pages,
    insPages,
  }) => {
    const notificationTypePage = insPages.notificationType;
    await insPages.dashboard.open();

    await expect(insPages.dashboard.btnCreateNew).toHaveAttribute('href', notificationTypePage.expectedUrl);
    await insPages.dashboard.btnCreateNew.click();

    await expect(pages.page).toHaveURL(`${originOf('TRADE_IMPORTS_INS_FRONTEND_BASE_URL')}${notificationTypePage.expectedUrl}`);
    await expect(notificationTypePage.heading).toBeVisible();
    await expectOptionsListedInOrderAndUnselected(notificationTypePage);
  });
});

test.describe('Live animals notification started from the INS question', { tag: '@animals-frontend' }, () => {
  test('Back from origin opens the INS question with Live animals chosen alone', async ({ insPages, animalsJourney, pages }) => {
    test.slow();
    await animalsJourney.toInsTypeQuestionFromNewLiveAnimalsOrigin(insPages.notificationType);

    await expect(pages.page).toHaveURL(
      (url) => url.origin === originOf('TRADE_IMPORTS_INS_FRONTEND_BASE_URL') && url.pathname === insPages.notificationType.expectedUrl,
    );
    await expect(insPages.notificationType.heading).toBeVisible();
    await expect(insPages.notificationType.checkedOptions).toHaveCount(1);
    await expect(insPages.notificationType.option(LIVE_ANIMALS.label)).toBeChecked();
  });

  test('keeping Live animals returns to the same notification and adds no second draft', async ({
    insPages,
    animalsPages,
    animalsJourney,
    pages,
  }) => {
    test.slow();
    const reference = await animalsJourney.toInsTypeQuestionFromNewLiveAnimalsOrigin(insPages.notificationType);
    const animalsNavigations = recordMainFrameNavigationPaths(pages.page, originOf('TRADE_IMPORTS_ANIMALS_FRONTEND_BASE_URL'));

    await insPages.notificationType.continueToService();

    await expect(pages.page).toHaveURL(
      (url) =>
        url.origin === originOf('TRADE_IMPORTS_ANIMALS_FRONTEND_BASE_URL') &&
        url.pathname === animalsPages.originOfImport.expectedUrl(reference),
    );
    await expect(animalsPages.originOfImport.heading).toBeVisible();
    await expect(animalsPages.originOfImport.statusTag).toHaveText('Draft');
    await expect(animalsPages.originOfImport.notificationReference).toContainText(reference);
    expect(animalsNavigations).toEqual([animalsPages.originOfImport.expectedUrl(reference)]);
  });

  test(`choosing ${PLANTS_FOR_PLANTING.label} instead leaves the live animals notification with its reference, Draft status and answers`, async ({
    insPages,
    animalsPages,
    plantsPages,
    animalsJourney,
  }) => {
    test.slow();
    const SELECTED_SPECIES = MANDATORY_ANSWERS.commodityLines.map((line) => line.species);
    const reference = await animalsJourney.toInsTypeQuestionFromAnsweredLiveAnimalsNotification(
      insPages.notificationType,
      SELECTED_SPECIES,
    );

    await insPages.notificationType.chooseNotificationType(PLANTS_FOR_PLANTING);

    await expect(plantsPages.commodityType.heading).toBeVisible();
    await expectLiveAnimalsNotificationUnchanged(animalsPages, reference, SELECTED_SPECIES);
  });

  test(`choosing ${GERMINAL_PRODUCTS.label} instead opens a new germinal products draft and leaves the live animals notification with its reference, Draft status and answers`, async ({
    insPages,
    animalsPages,
    germinalProductsPages,
    animalsJourney,
    germinalProductsJourney,
  }) => {
    test.slow();
    const SELECTED_SPECIES = MANDATORY_ANSWERS.commodityLines.map((line) => line.species);
    const liveReference = await animalsJourney.toInsTypeQuestionFromAnsweredLiveAnimalsNotification(
      insPages.notificationType,
      SELECTED_SPECIES,
    );

    await insPages.notificationType.chooseNotificationType(GERMINAL_PRODUCTS);

    await expect(germinalProductsPages.originOfImport.heading).toBeVisible();
    const germinalReference = await germinalProductsJourney.recordReferenceOfOriginPage();
    expect(germinalReference).toMatch(ANIMALS_REFERENCE);
    expect(germinalReference).not.toBe(liveReference);
    await expectLiveAnimalsNotificationUnchanged(animalsPages, liveReference, SELECTED_SPECIES);
  });

  test('Create new on the INS home after the round trip shows every option unselected', async ({ insPages, animalsJourney }) => {
    test.slow();
    await animalsJourney.toInsTypeQuestionFromNewLiveAnimalsOrigin(insPages.notificationType);

    await insPages.dashboard.open();
    await insPages.dashboard.btnCreateNew.click();

    await expect(insPages.notificationType.heading).toBeVisible();
    await expectOptionsListedInOrderAndUnselected(insPages.notificationType);
  });

  test('signing in to the INS again on the way back still lands on the question with Live animals chosen', async ({
    insPages,
    animalsJourney,
    pages,
  }) => {
    test.slow();
    const insBaseUrl = requireBaseUrl('TRADE_IMPORTS_INS_FRONTEND_BASE_URL');
    await animalsJourney.startNotificationFromInsTypeQuestion(insPages.notificationType, LIVE_ANIMALS);
    const insNavigations = recordMainFrameNavigationPaths(pages.page, originOf('TRADE_IMPORTS_INS_FRONTEND_BASE_URL'));
    await clearAuthCookieFor(pages.page.context(), 'ins', insBaseUrl);

    await animalsJourney.backToInsTypeQuestion();

    await expect(insPages.notificationType.heading).toBeVisible();
    await expect(insPages.notificationType.option(LIVE_ANIMALS.label)).toBeChecked();
    expect(insNavigations).toEqual([
      insPages.notificationType.expectedUrl,
      SIGN_IN_PATH,
      SIGN_IN_CALLBACK_PATH,
      insPages.notificationType.expectedUrl,
    ]);
  });

  test('signing in to the animals service again on the way back still lands on the same notification origin page', async ({
    insPages,
    animalsPages,
    animalsJourney,
    pages,
  }) => {
    test.slow();
    const animalsBaseUrl = requireBaseUrl('TRADE_IMPORTS_ANIMALS_FRONTEND_BASE_URL');
    const reference = await animalsJourney.toInsTypeQuestionFromNewLiveAnimalsOrigin(insPages.notificationType);
    const animalsNavigations = recordMainFrameNavigationPaths(pages.page, originOf('TRADE_IMPORTS_ANIMALS_FRONTEND_BASE_URL'));
    await clearAuthCookieFor(pages.page.context(), 'animals', animalsBaseUrl);

    await insPages.notificationType.continueToService();

    await expect(animalsPages.originOfImport.heading).toBeVisible();
    expect(animalsNavigations).toEqual([
      animalsPages.originOfImport.expectedUrl(reference),
      SIGN_IN_PATH,
      SIGN_IN_CALLBACK_PATH,
      animalsPages.originOfImport.expectedUrl(reference),
    ]);
  });
});

test.describe('Germinal products notification started from the INS question', { tag: '@animals-frontend' }, () => {
  test('Back from origin opens the INS question with Germinal products chosen alone', async ({
    insPages,
    germinalProductsJourney,
    pages,
  }) => {
    test.slow();
    await germinalProductsJourney.toInsTypeQuestionFromNewGerminalProductsOrigin(insPages.notificationType);

    await expect(pages.page).toHaveURL(
      (url) => url.origin === originOf('TRADE_IMPORTS_INS_FRONTEND_BASE_URL') && url.pathname === insPages.notificationType.expectedUrl,
    );
    await expect(insPages.notificationType.heading).toBeVisible();
    await expect(insPages.notificationType.checkedOptions).toHaveCount(1);
    await expect(insPages.notificationType.option(GERMINAL_PRODUCTS.label)).toBeChecked();
  });

  test(
    'keeping Germinal products returns to the same notification with its answers and adds no second draft',
    { lock: '-exclusive-' },
    async ({ insPages, germinalProductsPages, germinalProductsJourney, pages }) => {
      test.slow();
      const reference = await germinalProductsJourney.toInsTypeQuestionFromAnsweredGerminalProductsNotification(insPages.notificationType);
      await germinalProductsJourney.toNotificationList();
      const draftsBefore = (await germinalProductsPages.dashboard.getResultsRange())?.total;
      await germinalProductsJourney.reopenInsTypeQuestionFromOrigin(reference);
      const animalsNavigations = recordMainFrameNavigationPaths(pages.page, originOf('TRADE_IMPORTS_ANIMALS_FRONTEND_BASE_URL'));

      await insPages.notificationType.continueToService();

      await expect(pages.page).toHaveURL(
        (url) =>
          url.origin === originOf('TRADE_IMPORTS_ANIMALS_FRONTEND_BASE_URL') &&
          url.pathname === germinalProductsPages.originOfImport.expectedUrl(reference),
      );
      await expect(germinalProductsPages.originOfImport.heading).toBeVisible();
      await expect(germinalProductsPages.originOfImport.statusTag).toHaveText('Draft');
      await expect(germinalProductsPages.originOfImport.notificationReference).toContainText(reference);
      await expect(germinalProductsPages.originOfImport.country.field).toHaveValue(germinalAnswers.countryCode.display);
      expect(animalsNavigations).toEqual([germinalProductsPages.originOfImport.expectedUrl(reference)]);
      await germinalProductsJourney.toNotificationList();
      expect((await germinalProductsPages.dashboard.getResultsRange())?.total).toBe(draftsBefore);
    },
  );

  test(`choosing ${PLANTS_FOR_PLANTING.label} instead opens a new plants draft and leaves the germinal products notification with its reference, Draft status and answers`, async ({
    insPages,
    germinalProductsPages,
    germinalProductsJourney,
    plantsPages,
    plantsJourney,
  }) => {
    test.slow();
    const germinalReference = await germinalProductsJourney.toInsTypeQuestionFromAnsweredGerminalProductsNotification(
      insPages.notificationType,
    );
    await expect(insPages.notificationType.option(GERMINAL_PRODUCTS.label)).toBeChecked();

    await insPages.notificationType.chooseNotificationType(PLANTS_FOR_PLANTING);

    await expect(plantsPages.commodityType.heading).toBeVisible();
    const plantsReference = await plantsJourney.recordReferenceOfCommodityTypePage();
    expect(plantsReference).toMatch(PLANTS_REFERENCE);
    expect(plantsReference).not.toBe(germinalReference);
    await germinalProductsPages.dashboard.open();
    await germinalProductsPages.dashboard.searchForReference(germinalReference);
    await expect(germinalProductsPages.dashboard.notificationCard(germinalReference)).toBeVisible();
    await expect(germinalProductsPages.dashboard.cardStatusTag(germinalReference)).toHaveText('Draft');
    await germinalProductsPages.overview.open(germinalReference);
    await expect(germinalProductsPages.overview.taskStatus(GERMINAL_OVERVIEW.originTask)).toHaveText('Complete');
    await germinalProductsPages.originOfImport.open(germinalReference);
    await expect(germinalProductsPages.originOfImport.country.field).toHaveValue(germinalAnswers.countryCode.display);
  });
});
