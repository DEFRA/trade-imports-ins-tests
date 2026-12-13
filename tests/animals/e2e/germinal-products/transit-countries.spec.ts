import { test, expect } from '@fixtures';
import { meansOfTransport } from '@domain/germinal-products/constants/means-of-transport';
import { GERMINAL_TRANSIT_COUNTRY_SELECT_TEXT } from '@domain/germinal-products/constants/germinal-products-pages';
import { countryAndSubdivisionNamesWithCountry } from '@resources/reference-data/reference-data';
import { skipUnlessComposeEnvironment } from '@utils/playwright/environment';

const BROWSER_TITLE = 'Transit countries - Import notification service - GOV.UK';
const MAX_TRANSITED_COUNTRIES = 12;
const HINT = 'Enter each country that the consignment will travel through';

test.describe('Germinal products transit countries', () => {
  test('heads transit countries with its caption, browser title, search label and hint', async ({
    germinalProductsJourney,
    germinalProductsPages,
    pages,
  }) => {
    await germinalProductsJourney.toTransitCountries();

    const transit = germinalProductsPages.transitedCountries;
    await expect(pages.page).toHaveTitle(BROWSER_TITLE);
    await expect(transit.heading).toBeVisible();
    await expect(pages.page.getByRole('main').getByText('Movement', { exact: true })).toBeVisible();
    await expect(pages.page.getByLabel('Enter a country')).toBeVisible();
    await expect(transit.country.hint).toHaveText(HINT);
  });

  test('lists added countries in the order added, each with a Remove control, and lists them again in that order on return', async ({
    germinalProductsJourney,
    germinalProductsPages,
  }) => {
    const referenceNumber = await germinalProductsJourney.toTransitCountries();
    const transit = germinalProductsPages.transitedCountries;
    await transit.addCountry('France');
    await transit.addCountry('Belgium');

    await expect(transit.addedCountryNames).toHaveText(['France', 'Belgium']);
    await expect(transit.removeCountry('France')).toBeVisible();
    await transit.saveAndContinue.click();
    await germinalProductsPages.transporter.heading.waitFor();
    await transit.open(referenceNumber);

    await expect(transit.addedCountryNames).toHaveText(['France', 'Belgium']);
  });

  test('shows the limit message in place of the search and the Add country button once twelve countries are added', async ({
    germinalProductsJourney,
    germinalProductsPages,
    pages,
  }) => {
    test.slow();
    await germinalProductsJourney.toTransitCountries();
    const transit = germinalProductsPages.transitedCountries;
    for (const name of countryAndSubdivisionNamesWithCountry().slice(0, MAX_TRANSITED_COUNTRIES)) {
      await transit.addCountry(name);
    }

    await expect(
      pages.page.getByText(`Maximum of ${MAX_TRANSITED_COUNTRIES} countries reached. Remove a country to add another.`).first(),
    ).toBeVisible();
    await expect(transit.addCountryButton).toHaveCount(0);
    await expect(transit.country.field).toHaveCount(0);
  });

  test('offers each country and territory the live-animals search offers, each territory named with its country', async ({
    germinalProductsJourney,
    germinalProductsPages,
  }) => {
    skipUnlessComposeEnvironment("the list is the stub's MDM fixture, which only the compose stack is sure to serve");
    await germinalProductsJourney.toTransitCountries();

    await expect(germinalProductsPages.transitedCountries.country.options).toHaveText([
      GERMINAL_TRANSIT_COUNTRY_SELECT_TEXT,
      ...countryAndSubdivisionNamesWithCountry(),
    ]);
  });

  test('opens the transporter list on Save and continue with no country added', async ({
    germinalProductsJourney,
    germinalProductsPages,
  }) => {
    await germinalProductsJourney.toTransitCountries();

    await germinalProductsPages.transitedCountries.saveAndContinue.click();

    await expect(germinalProductsPages.transporter.heading).toBeVisible();
  });

  test('shows the overview when opened with air saved as the means of transport', async ({
    germinalProductsJourney,
    germinalProductsPages,
  }) => {
    const referenceNumber = await germinalProductsJourney.toArrivalDetails();
    await germinalProductsJourney.answerArrivalDetails(meansOfTransport.airplane);

    await germinalProductsPages.transitedCountries.open(referenceNumber);

    await expect(germinalProductsPages.overview.heading).toBeVisible();
  });
});
