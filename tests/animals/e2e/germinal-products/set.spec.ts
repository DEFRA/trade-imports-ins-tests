import { test, expect } from '@fixtures';
import { SET_BASES } from '@page-objects/shared/sets';
import { expectPageNotFound } from '@page-objects/shared/page-not-found';
import { GERMINAL_SERVICE_NAVIGATION } from '@domain/germinal-products/constants/germinal-products-pages';

const GERMINAL_REFERENCE = /^GBN-AG-\d{2}-[0-9A-HJKMNP-TV-Z]{6}$/;
const ORIGIN_PAGE_TITLE = 'Origin of the import - Import notification service - GOV.UK';

test.describe('The germinal products set', () => {
  test('starting from the set list creates a draft with a GBN-AG reference and lands on Origin of the import', async ({
    germinalProductsJourney,
    germinalProductsPages,
  }) => {
    const reference = await germinalProductsJourney.toOriginFromList();

    expect(reference).toMatch(GERMINAL_REFERENCE);
    await expect(germinalProductsPages.originOfImport.heading).toBeVisible();
    await expect(germinalProductsPages.originOfImport.statusTag).toHaveText('Draft');
    await expect(germinalProductsPages.originOfImport.notificationReference).toHaveText(`Germinal products - ${reference}`);
  });

  test('the germinal list, origin and overview pages show the service navigation Dashboard, Address book, Manage account and Log out, with Dashboard current', async ({
    germinalProductsJourney,
    germinalProductsPages,
  }) => {
    await germinalProductsJourney.toNotificationList();
    await expect(germinalProductsPages.dashboard.navigationLinks).toHaveText(GERMINAL_SERVICE_NAVIGATION);
    await expect(germinalProductsPages.dashboard.currentNavigationLink).toHaveText('Dashboard');

    await germinalProductsJourney.toOriginFromList();
    await expect(germinalProductsPages.originOfImport.navigationLinks).toHaveText(GERMINAL_SERVICE_NAVIGATION);
    await expect(germinalProductsPages.originOfImport.currentNavigationLink).toHaveText('Dashboard');

    await germinalProductsJourney.toOverview();
    await expect(germinalProductsPages.overview.navigationLinks).toHaveText(GERMINAL_SERVICE_NAVIGATION);
    await expect(germinalProductsPages.overview.currentNavigationLink).toHaveText('Dashboard');
  });

  test('the service name and Dashboard link to the germinal list, which shows its own heading and introduction', async ({
    germinalProductsJourney,
    germinalProductsPages,
  }) => {
    await germinalProductsJourney.toOriginFromList();

    await expect(germinalProductsPages.originOfImport.serviceNameLink).toHaveAttribute('href', SET_BASES.germinalProducts);
    await expect(germinalProductsPages.originOfImport.currentNavigationLink).toHaveAttribute('href', SET_BASES.germinalProducts);

    await germinalProductsPages.originOfImport.serviceNameLink.click();

    await expect(germinalProductsPages.dashboard.heading).toBeVisible();
    await expect(germinalProductsPages.dashboard.introduction).toBeVisible();
  });

  test('every germinal page shows the Alpha banner with its feedback link and the footer', async ({
    germinalProductsJourney,
    germinalProductsPages,
  }) => {
    await germinalProductsJourney.toNotificationList();
    await expect(germinalProductsPages.dashboard.alphaPhaseBanner).toContainText('Alpha');
    await expect(germinalProductsPages.dashboard.alphaPhaseBanner.getByRole('link', { name: 'feedback' })).toBeVisible();
    await expect(germinalProductsPages.dashboard.footer).toBeVisible();

    await germinalProductsJourney.toOriginFromList();
    await expect(germinalProductsPages.originOfImport.alphaPhaseBanner).toContainText('Alpha');
    await expect(germinalProductsPages.originOfImport.alphaPhaseBanner.getByRole('link', { name: 'feedback' })).toBeVisible();
    await expect(germinalProductsPages.originOfImport.footer).toBeVisible();

    await germinalProductsJourney.toOverview();
    await expect(germinalProductsPages.overview.alphaPhaseBanner).toContainText('Alpha');
    await expect(germinalProductsPages.overview.alphaPhaseBanner.getByRole('link', { name: 'feedback' })).toBeVisible();
    await expect(germinalProductsPages.overview.footer).toBeVisible();
  });

  test('the browser title names the page and takes an Error prefix when the page shows errors', async ({
    germinalProductsJourney,
    germinalProductsPages,
    pages,
  }) => {
    await germinalProductsJourney.toOriginFromList();
    await expect(pages.page).toHaveTitle(ORIGIN_PAGE_TITLE);

    await germinalProductsPages.originOfImport.saveAndContinue.click();

    await expect(germinalProductsPages.originOfImport.errorSummary).toBeVisible();
    await expect(pages.page).toHaveTitle(`Error: ${ORIGIN_PAGE_TITLE}`);
  });

  test('the additional details, county parish holding number and permanent address pages are not found under a germinal notification', async ({
    germinalProductsJourney,
    germinalProductsPages,
    pages,
  }) => {
    await germinalProductsJourney.toOriginFromList();
    const origin = germinalProductsPages.originOfImport;

    await pages.page.goto(origin.currentJourneyUrl('additional-details'));
    await expectPageNotFound(pages.page);

    await pages.page.goto(origin.currentJourneyUrl('cph-number'));
    await expectPageNotFound(pages.page);

    await pages.page.goto(origin.currentJourneyUrl('permanent-address'));
    await expectPageNotFound(pages.page);
  });

  test('an address under the germinal set that does not exist shows Page not found with the service name linking to the set', async ({
    germinalProductsPages,
    germinalProductsJourney,
    pages,
  }) => {
    await germinalProductsJourney.toNotificationList();

    await pages.page.goto(`${SET_BASES.germinalProducts}/no-such-page`);

    await expectPageNotFound(pages.page);
    await expect(germinalProductsPages.dashboard.serviceNameLink).toHaveAttribute('href', SET_BASES.germinalProducts);
  });

  test('an address under no set shows Page not found with the service name linking to the service root', async ({
    germinalProductsPages,
    germinalProductsJourney,
    pages,
  }) => {
    await germinalProductsJourney.toNotificationList();

    await pages.page.goto('/no-such-set');

    await expectPageNotFound(pages.page);
    await expect(germinalProductsPages.dashboard.serviceNameLink).toHaveAttribute('href', '/');
  });

  test('a live notification opened under germinal origin, and a germinal notification opened under live origin, are both not found and keep their answers', async ({
    animalsJourney,
    animalsPages,
    germinalProductsJourney,
    germinalProductsPages,
    pages,
  }) => {
    const liveReference = await animalsJourney.createNotificationAtOrigin();
    await animalsJourney.fillOriginOfImport();
    await animalsJourney.saveOriginOfImport();
    await animalsPages.commoditySelection.heading.waitFor();
    const germinalReference = await germinalProductsJourney.toOriginFromList();
    await germinalProductsJourney.answerOrigin({ requiresRegionCode: 'No' });
    await germinalProductsPages.originOfImport.heading.waitFor({ state: 'hidden' });

    await germinalProductsPages.originOfImport.open(liveReference);
    await expectPageNotFound(pages.page);
    await animalsPages.originOfImport.open(germinalReference);
    await expectPageNotFound(pages.page);

    await animalsPages.originOfImport.open(liveReference);
    await expect(animalsPages.originOfImport.country.field).toHaveValue('France');
    await germinalProductsPages.originOfImport.open(germinalReference);
    await expect(germinalProductsPages.originOfImport.country.field).toHaveValue('France');
  });
});
