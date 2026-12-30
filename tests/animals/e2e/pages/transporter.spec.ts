import { test, expect } from '@fixtures';
import { SELECT_TRANSPORTER_ERROR, TRANSPORTERS_A_PAGE, transporters } from '@domain/animals/constants/transporters';
import { notApplicableApprovalNumber } from '@domain/ins/constants/transporter-types';

const COMMERCIAL_TRANSPORTER = transporters.garciaLivestockTransport.display;
const PRIVATE_TRANSPORTER = 'Aberdeen Livestock Ltd';

test.describe('Transporter list page', { tag: '@duplicated-in-frontend' }, () => {
  test.beforeEach(async ({ animalsJourney }) => {
    await animalsJourney.toTransporter();
  });

  test('renders the page controls', async ({ animalsPages }) => {
    await expect(animalsPages.transporter.heading).toBeVisible();
    await expect(animalsPages.transporter.addTransporter).toBeVisible();
    await expect(animalsPages.transporter.saveAndContinue).toBeVisible();
  });

  test('lists both a commercial and a private transporter', async ({ animalsPages }) => {
    await animalsPages.transporter.searchBox.fill(COMMERCIAL_TRANSPORTER);
    await expect(animalsPages.transporter.transporter(COMMERCIAL_TRANSPORTER)).toBeVisible();

    await animalsPages.transporter.searchBox.fill(PRIVATE_TRANSPORTER);
    await expect(animalsPages.transporter.transporter(PRIVATE_TRANSPORTER)).toBeVisible();
  });

  test('shows the Select a transporter heading and offers the choices as one group of that name', async ({ animalsPages }) => {
    await expect(animalsPages.transporter.resultsHeading).toBeVisible();
    await expect(animalsPages.transporter.resultsGroup).toBeVisible();
  });

  test('shows Not applicable in the Approval number column for a transporter with no approval number', async ({ animalsPages }) => {
    await animalsPages.transporter.searchBox.fill(PRIVATE_TRANSPORTER);

    await expect(animalsPages.transporter.approvalNumberCell(PRIVATE_TRANSPORTER)).toHaveText(notApplicableApprovalNumber);
  });

  test("names the transporter in a commercial and a private row's View details link", async ({ animalsPages }) => {
    await animalsPages.transporter.searchBox.fill(COMMERCIAL_TRANSPORTER);
    await expect(animalsPages.transporter.viewDetailsLink(COMMERCIAL_TRANSPORTER)).toBeVisible();

    await animalsPages.transporter.searchBox.fill(PRIVATE_TRANSPORTER);
    await expect(animalsPages.transporter.viewDetailsLink(PRIVATE_TRANSPORTER)).toBeVisible();
  });

  test('leaves every transporter unchecked on load', async ({ animalsPages }) => {
    await animalsPages.transporter.searchBox.fill(COMMERCIAL_TRANSPORTER);
    await expect(animalsPages.transporter.transporter(COMMERCIAL_TRANSPORTER)).toBeVisible();
    await expect(animalsPages.transporter.transporter(COMMERCIAL_TRANSPORTER)).not.toBeChecked();

    await animalsPages.transporter.searchBox.fill(PRIVATE_TRANSPORTER);
    await expect(animalsPages.transporter.transporter(PRIVATE_TRANSPORTER)).toBeVisible();
    await expect(animalsPages.transporter.transporter(PRIVATE_TRANSPORTER)).not.toBeChecked();
  });

  test('accepts a transporter picked from the list', async ({ pages, animalsPages }) => {
    await animalsPages.transporter.searchBox.fill(COMMERCIAL_TRANSPORTER);
    await animalsPages.transporter.transporter(COMMERCIAL_TRANSPORTER).check();
    await animalsPages.transporter.saveAndReturnToOverview.click();

    await expect(pages.page.getByRole('heading', { name: 'There is a problem' })).toHaveCount(0);
    await expect(animalsPages.overview.heading).toBeVisible();
  });

  test('refuses Save and continue with nothing chosen and keeps the trader on the list', async ({ animalsPages }) => {
    await animalsPages.transporter.saveAndContinue.click();

    await expect(animalsPages.transporter.heading).toBeVisible();
    await expect(animalsPages.overview.heading).toHaveCount(0);
    await expect(animalsPages.transporter.errorSummaryLinks).toHaveText([SELECT_TRANSPORTER_ERROR]);
  });

  test('saves a transporter ticked before a search left it off the list', async ({ animalsJourney, animalsPages }) => {
    await animalsPages.transporter.searchBox.fill(COMMERCIAL_TRANSPORTER);
    await animalsPages.transporter.transporter(COMMERCIAL_TRANSPORTER).check();

    await animalsPages.transporter.searchBox.fill('aberdeen');
    await expect(animalsPages.transporter.transporter(COMMERCIAL_TRANSPORTER)).toBeHidden();
    await animalsPages.transporter.saveAndReturnToOverview.click();
    await expect(animalsPages.overview.heading).toBeVisible();

    await animalsJourney.openTransporterFromOverview();
    await expect(animalsPages.transporter.transporter(COMMERCIAL_TRANSPORTER)).toBeChecked();
  });

  test('saves a different transporter ticked over the saved one, and reopens with the new one checked', async ({
    animalsJourney,
    animalsPages,
  }) => {
    const { transporter } = animalsPages;
    await transporter.chooseTransporter(COMMERCIAL_TRANSPORTER);
    await transporter.saveAndReturnToOverview.click();
    await animalsJourney.openTransporterFromOverview();
    const referenceNumber = transporter.referenceNumberFromUrl();

    await transporter.chooseTransporter(PRIVATE_TRANSPORTER);
    await transporter.saveAndContinue.click();
    await expect(animalsPages.accompanyingDocuments.heading).toBeVisible();

    await transporter.open(referenceNumber);
    await expect(transporter.transporter(PRIVATE_TRANSPORTER)).toBeChecked();
  });

  test('Add a transporter opens the transporter type question', async ({ animalsPages }) => {
    await animalsPages.transporter.addTransporter.click();

    await expect(animalsPages.transporterAdd.heading).toBeVisible();
  });
});

test.describe('Transporter list search', { tag: '@duplicated-in-frontend' }, () => {
  test('narrows the listed transporters to the match as the trader types, with no new page', async ({
    addressBookApi,
    animalsJourney,
    animalsPages,
  }) => {
    const { transporter } = animalsPages;
    const searched = await animalsJourney.addTransporterWithUniqueName(addressBookApi);
    await animalsJourney.toTransporter();
    await transporter.markDocument();

    await transporter.searchBox.fill(searched.token);

    await expect(transporter.listedTransporters).toHaveCount(1);
    await expect(transporter.transporter(searched.name)).toBeVisible();
    expect(await transporter.documentIsUnchanged()).toBe(true);
  });
});

test.describe('Transporter list search without JavaScript', { tag: '@duplicated-in-frontend' }, () => {
  test.use({ javaScriptEnabled: false });

  test('narrows the list on the server when the Search button is pressed', async ({ addressBookApi, animalsJourney, animalsPages }) => {
    const { transporter } = animalsPages;
    const searched = await animalsJourney.addTransporterWithUniqueName(addressBookApi);
    await animalsJourney.toTransporter();

    await transporter.searchBox.fill(searched.token);
    await transporter.searchButton.click();

    await expect(transporter.listedTransporters).toHaveCount(1);
    await expect(transporter.transporter(searched.name)).toBeVisible();
    await expect(transporter.searchBox).toHaveValue(searched.token);
  });
});

test.describe('Transporter list paging', { tag: '@duplicated-in-frontend' }, () => {
  test('shows the first eight transporters with pagination, and the rest on the next page without reloading', async ({
    addressBookApi,
    animalsJourney,
    animalsPages,
  }) => {
    const { transporter } = animalsPages;
    const token = await animalsJourney.addTransportersPastOnePage(addressBookApi);
    await animalsJourney.toTransporter();
    await transporter.markDocument();

    await animalsJourney.searchForTokenAndWaitForItsRows(token);

    await expect(transporter.listedTransporters).toHaveCount(TRANSPORTERS_A_PAGE);
    await expect(transporter.pagination).toBeVisible();
    await expect(transporter.previousPageLink).toHaveCount(0);

    await transporter.nextPageLink.click();

    await expect(transporter.listedTransporters).toHaveCount(1);
    await expect(transporter.previousPageLink).toBeVisible();
    await expect(transporter.nextPageLink).toHaveCount(0);
    expect(await transporter.documentIsUnchanged()).toBe(true);

    await transporter.previousPageLink.click();

    await expect(transporter.listedTransporters).toHaveCount(TRANSPORTERS_A_PAGE);
  });

  test('searches the transporters on every page and shows no paging links when eight or fewer match', async ({
    addressBookApi,
    animalsJourney,
    animalsPages,
  }) => {
    const { transporter } = animalsPages;
    const searched = await animalsJourney.addTransporterWithUniqueName(addressBookApi);
    await animalsJourney.addTransportersPastOnePage(addressBookApi);
    await animalsJourney.toTransporter();

    await transporter.searchBox.fill(searched.token);

    await expect(transporter.listedTransporters).toHaveCount(1);
    await expect(transporter.transporter(searched.name)).toBeVisible();
    await expect(transporter.pagination).toHaveCount(0);
  });

  test('follows the search box directly with the table on each page of a search, with a transporter saved', async ({
    addressBookApi,
    animalsJourney,
    animalsPages,
  }) => {
    const { transporter } = animalsPages;
    const token = await animalsJourney.addTransportersPastOnePage(addressBookApi);
    await animalsJourney.toTransporter();
    await animalsJourney.searchForTokenAndWaitForItsRows(token);
    const savedName = (await transporter.listedTransporterNames.first().innerText()).trim();
    await transporter.transporter(savedName).check();
    await transporter.saveAndReturnToOverview.click();
    await animalsJourney.openTransporterFromOverview();
    await expect(transporter.blockUnderSearch.getByRole('table')).toBeVisible();

    await animalsJourney.searchForTokenAndWaitForItsRows(token);
    await expect(transporter.blockUnderSearch.getByRole('table')).toBeVisible();
    await transporter.nextPageLink.click();

    await expect(transporter.previousPageLink).toBeVisible();
    await expect(transporter.blockUnderSearch.getByRole('table')).toBeVisible();
  });

  test('starts a search at the first page after the trader has paged on', async ({ addressBookApi, animalsJourney, animalsPages }) => {
    const { transporter } = animalsPages;
    const token = await animalsJourney.addTransportersPastOnePage(addressBookApi);
    await animalsJourney.toTransporter();
    await transporter.nextPageLink.click();
    await expect(transporter.previousPageLink).toBeVisible();

    await animalsJourney.searchForTokenAndWaitForItsRows(token);

    await expect(transporter.listedTransporters).toHaveCount(TRANSPORTERS_A_PAGE);
    await expect(transporter.previousPageLink).toHaveCount(0);
    await expect(transporter.nextPageLink).toBeVisible();
  });

  test('saves a transporter ticked on the first page after the trader has moved to the next page', async ({
    addressBookApi,
    animalsJourney,
    animalsPages,
  }) => {
    const { transporter } = animalsPages;
    const tickedName = await animalsJourney.toTransporterListPageTwoWithFirstRowTicked(addressBookApi);

    await transporter.saveAndReturnToOverview.click();
    await expect(animalsPages.overview.heading).toBeVisible();

    await animalsJourney.openTransporterFromOverview();
    await expect(transporter.transporter(tickedName)).toBeChecked();
  });

  test('opens on the page holding the transporter already saved, with its radio checked', async ({
    addressBookApi,
    animalsJourney,
    animalsPages,
  }) => {
    const { transporter } = animalsPages;
    const token = await animalsJourney.addTransportersPastOnePage(addressBookApi);
    await animalsJourney.toTransporter();
    await animalsJourney.searchForTokenAndWaitForItsRows(token);
    await expect(transporter.listedTransporters).toHaveCount(TRANSPORTERS_A_PAGE);
    await transporter.nextPageLink.click();
    await expect(transporter.listedTransporters).toHaveCount(1);
    const nameOnLaterPage = (await transporter.listedTransporterNames.first().innerText()).trim();
    await transporter.transporter(nameOnLaterPage).check();
    await transporter.saveAndReturnToOverview.click();
    await expect(animalsPages.overview.heading).toBeVisible();

    await animalsJourney.openTransporterFromOverview();

    await expect(transporter.previousPageLink).toBeVisible();
    await expect(transporter.transporter(nameOnLaterPage)).toBeChecked();
  });
});

test.describe('Transporter list paging without JavaScript', { tag: '@duplicated-in-frontend' }, () => {
  test.use({ javaScriptEnabled: false });

  test('moves to the next page of a search on the server', async ({ addressBookApi, animalsJourney, animalsPages, pages }) => {
    const { transporter } = animalsPages;
    const token = await animalsJourney.addTransportersPastOnePage(addressBookApi);
    await animalsJourney.toTransporter();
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
