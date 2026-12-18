import { randomUUID } from 'node:crypto';
import { test, expect } from '@fixtures';
import type { AddressBookApiClient } from '@adapters/http/address-book-api-client';
import { SELECT_TRANSPORTER_ERROR, TRANSPORTERS_A_PAGE, transporters } from '@domain/animals/constants/transporters';
import { addressBookCommercialTransporterRequest } from '@domain/ins/constants/address-book-transporters';
import { notApplicableApprovalNumber } from '@domain/ins/constants/transporter-types';
import type { AnimalsTransporterPage } from '@page-objects/animals/transporter-page';

const COMMERCIAL_TRANSPORTER = transporters.garciaLivestockTransport.display;
const PRIVATE_TRANSPORTER = 'Aberdeen Livestock Ltd';

type AddedTransporter = { name: string; token: string };

function uniqueToken(prefix: string): string {
  return `${prefix}${randomUUID().slice(0, 8)}`;
}

async function addTransportersPastOnePage(addressBookApi: AddressBookApiClient): Promise<string> {
  const token = uniqueToken('Paged');
  for (let position = 1; position <= TRANSPORTERS_A_PAGE + 1; position += 1) {
    await addressBookApi.createTransporter(addressBookCommercialTransporterRequest(`Paged Haulage ${position} ${token}`));
  }
  return token;
}

async function addTransporterWithUniqueName(addressBookApi: AddressBookApiClient): Promise<AddedTransporter> {
  const token = uniqueToken('Searched');
  const name = `Searched Haulage ${token}`;
  await addressBookApi.createTransporter(addressBookCommercialTransporterRequest(name));
  return { name, token };
}

async function searchForTokenAndWaitForItsRows(transporter: AnimalsTransporterPage, token: string): Promise<void> {
  await transporter.searchBox.fill(token);
  await expect(transporter.listedTransporterNames.first().locator('strong')).toHaveText(token);
}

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

  test('saves a transporter ticked before a search left it off the list', async ({ animalsPages }) => {
    await animalsPages.transporter.searchBox.fill(COMMERCIAL_TRANSPORTER);
    await animalsPages.transporter.transporter(COMMERCIAL_TRANSPORTER).check();

    await animalsPages.transporter.searchBox.fill('aberdeen');
    await expect(animalsPages.transporter.transporter(COMMERCIAL_TRANSPORTER)).toBeHidden();
    await animalsPages.transporter.saveAndReturnToOverview.click();
    await expect(animalsPages.overview.heading).toBeVisible();

    await animalsPages.overview.task('Transport details').click();
    await expect(animalsPages.transporter.heading).toBeVisible();
    await expect(animalsPages.transporter.transporter(COMMERCIAL_TRANSPORTER)).toBeChecked();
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
    const searched = await addTransporterWithUniqueName(addressBookApi);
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
    const searched = await addTransporterWithUniqueName(addressBookApi);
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
    const token = await addTransportersPastOnePage(addressBookApi);
    await animalsJourney.toTransporter();
    await transporter.markDocument();

    await searchForTokenAndWaitForItsRows(transporter, token);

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
    const searched = await addTransporterWithUniqueName(addressBookApi);
    await addTransportersPastOnePage(addressBookApi);
    await animalsJourney.toTransporter();

    await transporter.searchBox.fill(searched.token);

    await expect(transporter.listedTransporters).toHaveCount(1);
    await expect(transporter.transporter(searched.name)).toBeVisible();
    await expect(transporter.pagination).toHaveCount(0);
  });

  test('starts a search at the first page after the trader has paged on', async ({ addressBookApi, animalsJourney, animalsPages }) => {
    const { transporter } = animalsPages;
    const token = await addTransportersPastOnePage(addressBookApi);
    await animalsJourney.toTransporter();
    await transporter.nextPageLink.click();
    await expect(transporter.previousPageLink).toBeVisible();

    await searchForTokenAndWaitForItsRows(transporter, token);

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
    const token = await addTransportersPastOnePage(addressBookApi);
    await animalsJourney.toTransporter();
    await searchForTokenAndWaitForItsRows(transporter, token);
    await expect(transporter.listedTransporters).toHaveCount(TRANSPORTERS_A_PAGE);
    const chosenName = (await transporter.listedTransporterNames.first().innerText()).trim();
    await transporter.transporter(chosenName).check();

    await transporter.nextPageLink.click();
    await expect(transporter.previousPageLink).toBeVisible();
    await transporter.saveAndReturnToOverview.click();
    await expect(animalsPages.overview.heading).toBeVisible();

    await animalsJourney.openTransporterFromOverview();
    await expect(transporter.transporter(chosenName)).toBeChecked();
  });

  test('opens on the page holding the transporter already saved, with its radio checked', async ({
    addressBookApi,
    animalsJourney,
    animalsPages,
  }) => {
    const { transporter } = animalsPages;
    const token = await addTransportersPastOnePage(addressBookApi);
    await animalsJourney.toTransporter();
    await searchForTokenAndWaitForItsRows(transporter, token);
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
    const token = await addTransportersPastOnePage(addressBookApi);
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
