import { test, expect } from '@fixtures';
import { handTypedPrivateTransporter as handTypedLiveAnimalsTransporter } from '@domain/animals/constants/transporters';
import {
  SELECT_TRANSPORTER_ERROR,
  TRANSPORTERS_A_PAGE,
  handTypedPrivateTransporter,
  transporters,
} from '@domain/germinal-products/constants/transporters';
import { addressBookCommercialTransporterRequest } from '@domain/ins/constants/address-book-transporters';
import { notApplicableApprovalNumber } from '@domain/ins/constants/transporter-types';
import { timestampedReference } from '@utils/timestamped-reference';

const COMMERCIAL_TRANSPORTER = transporters.garciaLivestockTransport.display;
const PRIVATE_TRANSPORTER = transporters.aberdeenLivestock.display;

test.describe('Germinal products transporter list page', () => {
  test.beforeEach(async ({ germinalProductsJourney }) => {
    await germinalProductsJourney.toTransporters();
  });

  test('renders the page controls', async ({ germinalProductsPages }) => {
    await expect(germinalProductsPages.transporter.heading).toBeVisible();
    await expect(germinalProductsPages.transporter.resultsHeading).toBeVisible();
    await expect(germinalProductsPages.transporter.addTransporter).toBeVisible();
    await expect(germinalProductsPages.transporter.saveAndContinue).toBeVisible();
  });

  test('lists a commercial and a private transporter, each with its own View details link', async ({ germinalProductsPages }) => {
    const { transporter } = germinalProductsPages;

    await transporter.searchBox.fill(COMMERCIAL_TRANSPORTER);
    await expect(transporter.viewDetailsLink(COMMERCIAL_TRANSPORTER)).toBeVisible();

    await transporter.searchBox.fill(PRIVATE_TRANSPORTER);
    await expect(transporter.viewDetailsLink(PRIVATE_TRANSPORTER)).toBeVisible();
  });

  test('shows Not applicable in the Approval number column for a transporter with no approval number', async ({
    germinalProductsPages,
  }) => {
    const { transporter } = germinalProductsPages;

    await transporter.searchBox.fill(PRIVATE_TRANSPORTER);

    await expect(transporter.approvalNumberCell(PRIVATE_TRANSPORTER)).toHaveText(notApplicableApprovalNumber);
  });

  test('leaves the transporter unchecked on load', async ({ germinalProductsPages }) => {
    const { transporter } = germinalProductsPages;

    await transporter.searchBox.fill(COMMERCIAL_TRANSPORTER);

    await expect(transporter.transporter(COMMERCIAL_TRANSPORTER)).toBeVisible();
    await expect(transporter.transporter(COMMERCIAL_TRANSPORTER)).not.toBeChecked();
  });

  test('refuses Save and continue with nothing chosen, with one error in the summary and against the list', async ({
    germinalProductsPages,
  }) => {
    const { transporter } = germinalProductsPages;

    await transporter.saveAndContinue.click();

    await expect(transporter.heading).toBeVisible();
    await expect(transporter.errorSummaryLinks).toHaveText([SELECT_TRANSPORTER_ERROR]);
    await expect(transporter.radiosError('Select a transporter')).toContainText(SELECT_TRANSPORTER_ERROR);
  });

  test('saves a transporter ticked before a search left it off the list, and reopens with it checked', async ({
    germinalProductsJourney,
    germinalProductsPages,
  }) => {
    const { transporter, overview } = germinalProductsPages;
    await transporter.chooseTransporter(COMMERCIAL_TRANSPORTER);

    await transporter.searchBox.fill('aberdeen');
    await expect(transporter.transporter(COMMERCIAL_TRANSPORTER)).toBeHidden();
    await transporter.saveAndReturnToOverview.click();
    await expect(overview.heading).toBeVisible();

    await germinalProductsJourney.openTransporterFromOverview();
    await expect(transporter.transporter(COMMERCIAL_TRANSPORTER)).toBeChecked();
  });
});

test.describe('Germinal products transporter list search', () => {
  test('narrows the listed transporters to the match as the trader types, with no new page', async ({
    addressBookApi,
    germinalProductsJourney,
    germinalProductsPages,
  }) => {
    const { transporter } = germinalProductsPages;
    const searched = await germinalProductsJourney.addTransporterWithUniqueName(addressBookApi);
    await germinalProductsJourney.toTransporters();
    await transporter.markDocument();

    await transporter.searchBox.fill(searched.token);

    await expect(transporter.listedTransporters).toHaveCount(1);
    await expect(transporter.transporter(searched.name)).toBeVisible();
    expect(await transporter.documentIsUnchanged()).toBe(true);
  });
});

test.describe('Germinal products transporter list search without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('narrows the list on the server when the Search button is pressed', async ({
    addressBookApi,
    germinalProductsJourney,
    germinalProductsPages,
  }) => {
    const { transporter } = germinalProductsPages;
    const searched = await germinalProductsJourney.addTransporterWithUniqueName(addressBookApi);
    await germinalProductsJourney.toTransporters();

    await transporter.searchBox.fill(searched.token);
    await transporter.searchButton.click();

    await expect(transporter.listedTransporters).toHaveCount(1);
    await expect(transporter.transporter(searched.name)).toBeVisible();
    await expect(transporter.searchBox).toHaveValue(searched.token);
  });
});

test.describe('Germinal products transporter list paging', () => {
  test('shows the first eight transporters with pagination, and the rest on the next page without reloading', async ({
    addressBookApi,
    germinalProductsJourney,
    germinalProductsPages,
  }) => {
    const { transporter } = germinalProductsPages;
    const token = await germinalProductsJourney.addTransportersPastOnePage(addressBookApi);
    await germinalProductsJourney.toTransporters();
    await transporter.markDocument();

    await germinalProductsJourney.searchForTokenAndWaitForItsRows(token);

    await expect(transporter.listedTransporters).toHaveCount(TRANSPORTERS_A_PAGE);
    await expect(transporter.pagination).toBeVisible();
    await expect(transporter.previousPageLink).toHaveCount(0);

    await transporter.nextPageLink.click();

    await expect(transporter.listedTransporters).toHaveCount(1);
    await expect(transporter.previousPageLink).toBeVisible();
    await expect(transporter.nextPageLink).toHaveCount(0);
    expect(await transporter.documentIsUnchanged()).toBe(true);
  });

  test('shows no paging links when eight or fewer transporters match', async ({
    addressBookApi,
    germinalProductsJourney,
    germinalProductsPages,
  }) => {
    const { transporter } = germinalProductsPages;
    const searched = await germinalProductsJourney.addTransporterWithUniqueName(addressBookApi);
    await germinalProductsJourney.addTransportersPastOnePage(addressBookApi);
    await germinalProductsJourney.toTransporters();

    await transporter.searchBox.fill(searched.token);

    await expect(transporter.listedTransporters).toHaveCount(1);
    await expect(transporter.pagination).toHaveCount(0);
  });

  test('starts a search at the first page after the trader has paged on', async ({
    addressBookApi,
    germinalProductsJourney,
    germinalProductsPages,
  }) => {
    const { transporter } = germinalProductsPages;
    const token = await germinalProductsJourney.addTransportersPastOnePage(addressBookApi);
    await germinalProductsJourney.toTransporters();
    await transporter.nextPageLink.click();
    await expect(transporter.previousPageLink).toBeVisible();

    await germinalProductsJourney.searchForTokenAndWaitForItsRows(token);

    await expect(transporter.listedTransporters).toHaveCount(TRANSPORTERS_A_PAGE);
    await expect(transporter.previousPageLink).toHaveCount(0);
  });

  test('saves a transporter ticked on the first page after the trader has moved to the next page', async ({
    addressBookApi,
    germinalProductsJourney,
    germinalProductsPages,
  }) => {
    const { transporter, overview } = germinalProductsPages;
    const tickedName = await germinalProductsJourney.toTransporterListPageTwoWithFirstRowTicked(addressBookApi);

    await transporter.saveAndReturnToOverview.click();
    await expect(overview.heading).toBeVisible();

    await germinalProductsJourney.openTransporterFromOverview();
    await expect(transporter.transporter(tickedName)).toBeChecked();
  });

  test('opens on the page holding the transporter already saved, with its radio checked', async ({
    addressBookApi,
    germinalProductsJourney,
    germinalProductsPages,
  }) => {
    const { transporter, overview } = germinalProductsPages;
    const token = await germinalProductsJourney.addTransportersPastOnePage(addressBookApi);
    await germinalProductsJourney.toTransporters();
    await germinalProductsJourney.searchForTokenAndWaitForItsRows(token);
    await transporter.nextPageLink.click();
    await expect(transporter.listedTransporters).toHaveCount(1);
    const nameOnLaterPage = (await transporter.listedTransporterNames.first().innerText()).trim();
    await transporter.transporter(nameOnLaterPage).check();
    await transporter.saveAndReturnToOverview.click();
    await expect(overview.heading).toBeVisible();

    await germinalProductsJourney.openTransporterFromOverview();

    await expect(transporter.previousPageLink).toBeVisible();
    await expect(transporter.transporter(nameOnLaterPage)).toBeChecked();
  });
});

test.describe('Germinal products transporter list paging without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('moves to the next page of a search on the server, keeping the term', async ({
    addressBookApi,
    germinalProductsJourney,
    germinalProductsPages,
    pages,
  }) => {
    const { transporter } = germinalProductsPages;
    const token = await germinalProductsJourney.addTransportersPastOnePage(addressBookApi);
    await germinalProductsJourney.toTransporters();

    await transporter.searchBox.fill(token);
    await transporter.searchButton.click();
    await expect(transporter.listedTransporters).toHaveCount(TRANSPORTERS_A_PAGE);

    await transporter.nextPageLink.click();

    await expect(pages.page).toHaveURL(/page=2/);
    await expect(transporter.searchBox).toHaveValue(token);
    await expect(transporter.listedTransporters).toHaveCount(1);
    await expect(transporter.previousPageLink).toBeVisible();
  });
});

test.describe('Adding a transporter from the germinal products list', () => {
  test('returns to the list with the new private transporter checked, under a success banner, listed ahead of an earlier one', async ({
    addressBookApi,
    germinalProductsJourney,
    germinalProductsPages,
  }) => {
    const { transporter } = germinalProductsPages;
    const prefix = timestampedReference('Pwgerm');
    const earlierName = `${prefix} earlier`;
    const name = `${prefix} added`;
    await addressBookApi.createTransporter(addressBookCommercialTransporterRequest(earlierName));
    await germinalProductsJourney.toTransporters();

    await germinalProductsJourney.addPrivateTransporterFromList(handTypedPrivateTransporter(name));
    await addressBookApi.trackTransporterNamed(name);

    await expect(transporter.successBanner).toContainText(`${name} transporter added`);
    await expect(transporter.transporter(name)).toBeChecked();
    await transporter.searchBox.fill(prefix);
    await transporter.searchButton.click();
    await expect(transporter.listedTransporterNames).toHaveText([name, earlierName]);
  });

  test('lists a transporter added in a live animals notification', async ({
    addressBookApi,
    animalsJourney,
    germinalProductsJourney,
    germinalProductsPages,
  }) => {
    const name = `${timestampedReference('Pwlive')} shared`;
    await animalsJourney.toPrivateTransporter();
    await animalsJourney.fillAndSavePrivateTransporterAddForm(handTypedLiveAnimalsTransporter(name));
    await addressBookApi.trackTransporterNamed(name);

    await germinalProductsJourney.toTransporters();
    await germinalProductsPages.transporter.searchBox.fill(name);

    await expect(germinalProductsPages.transporter.transporter(name)).toBeVisible();
  });

  test('puts a transporter added in a germinal products notification on the live animals list', async ({
    addressBookApi,
    animalsJourney,
    animalsPages,
    germinalProductsJourney,
  }) => {
    const name = `${timestampedReference('Pwgermshared')} shared`;
    await germinalProductsJourney.toTransporters();
    await germinalProductsJourney.addPrivateTransporterFromList(handTypedPrivateTransporter(name));
    await addressBookApi.trackTransporterNamed(name);

    await animalsJourney.toTransporter();
    await animalsPages.transporter.searchBox.fill(name);

    await expect(animalsPages.transporter.transporter(name)).toBeVisible();
  });
});
