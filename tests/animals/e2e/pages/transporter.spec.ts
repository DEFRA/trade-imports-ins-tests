import { randomUUID } from 'node:crypto';
import { test, expect } from '@fixtures';
import type { AddressBookApiClient } from '@adapters/http/address-book-api-client';
import { SELECT_TRANSPORTER_ERROR, TRANSPORTERS_A_PAGE, transporters } from '@domain/animals/constants/transporters';
import { addressBookCommercialTransporterRequest } from '@domain/ins/constants/address-book-transporters';
import { notApplicableApprovalNumber } from '@domain/ins/constants/transporter-types';
import type { AnimalsTransporterPage } from '@page-objects/animals/transporter-page';

const COMMERCIAL_TRANSPORTER = transporters.garciaLivestockTransport.display;
const PRIVATE_TRANSPORTER = 'Aberdeen Livestock Ltd';
const LAST_SHIPPED_TRANSPORTER = 'Finnish Livestock Oy';

async function addTransportersPastOnePage(addressBookApi: AddressBookApiClient): Promise<string> {
  const token = `Paged${randomUUID().slice(0, 8)}`;
  for (let position = 1; position <= TRANSPORTERS_A_PAGE + 1; position += 1) {
    await addressBookApi.createTransporter(addressBookCommercialTransporterRequest(`Paged Haulage ${position} ${token}`));
  }
  return token;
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

  test('narrows the listed transporters to the match as the trader types, with no new page', async ({ animalsPages }) => {
    await animalsPages.transporter.markDocument();

    await animalsPages.transporter.searchBox.fill('garcia');

    await expect(animalsPages.transporter.listedTransporters).toHaveCount(1);
    await expect(animalsPages.transporter.transporter(COMMERCIAL_TRANSPORTER)).toBeVisible();
    expect(await animalsPages.transporter.documentIsUnchanged()).toBe(true);
  });

  test('saves a transporter ticked before a search left it off the list', async ({ animalsJourney, animalsPages }) => {
    await animalsPages.transporter.searchBox.fill(COMMERCIAL_TRANSPORTER);
    await animalsPages.transporter.transporter(COMMERCIAL_TRANSPORTER).check();

    await animalsPages.transporter.searchBox.fill('aberdeen');
    await expect(animalsPages.transporter.transporter(COMMERCIAL_TRANSPORTER)).toBeHidden();
    await animalsPages.transporter.saveAndReturnToOverview.click();
    await expect(animalsPages.overview.heading).toBeVisible();

    await animalsJourney.openTransporterFromOverview();
    await expect(animalsPages.transporter.selectedTransporter).toContainText(COMMERCIAL_TRANSPORTER);
    await animalsJourney.changeTransporter();
    await expect(animalsPages.transporter.transporter(COMMERCIAL_TRANSPORTER)).toBeChecked();
  });

  test('shows a saved transporter on its own with its address, approval number and type, in place of the list', async ({
    animalsJourney,
    animalsPages,
  }) => {
    const { transporter } = animalsPages;
    await transporter.chooseTransporter(COMMERCIAL_TRANSPORTER);
    await transporter.saveAndReturnToOverview.click();
    await animalsJourney.openTransporterFromOverview();

    await expect(transporter.selectedTransporterHeading).toBeVisible();
    await expect(transporter.selectedTransporter).toContainText(COMMERCIAL_TRANSPORTER);
    await expect(transporter.selectedTransporter).toContainText(transporters.garciaLivestockTransport.addressLine1);
    await expect(transporter.selectedTransporter).toContainText(`Approval number: ${transporters.garciaLivestockTransport.approvalNumber}`);
    await expect(transporter.selectedTransporter).toContainText('Commercial');
    await expect(transporter.searchBox).toHaveCount(0);
    await expect(transporter.addTransporter).toHaveCount(0);
  });

  test('says the approval number is not applicable for a saved private transporter', async ({ animalsJourney, animalsPages }) => {
    const { transporter } = animalsPages;
    await transporter.chooseTransporter(PRIVATE_TRANSPORTER);
    await transporter.saveAndReturnToOverview.click();
    await animalsJourney.openTransporterFromOverview();

    await expect(transporter.selectedTransporter).toContainText(`Approval number: ${notApplicableApprovalNumber}`);
    await expect(transporter.selectedTransporter).toContainText('Private');
  });

  test('keeps the same transporter when Save and continue is chosen from the summary', async ({ animalsJourney, animalsPages }) => {
    const { transporter } = animalsPages;
    await transporter.chooseTransporter(COMMERCIAL_TRANSPORTER);
    await transporter.saveAndReturnToOverview.click();
    await animalsJourney.openTransporterFromOverview();
    const referenceNumber = transporter.referenceNumberFromUrl();

    await transporter.saveAndContinue.click();
    await expect(animalsPages.accompanyingDocuments.heading).toBeVisible();

    await transporter.open(referenceNumber);
    await expect(transporter.selectedTransporter).toContainText(COMMERCIAL_TRANSPORTER);
  });

  test('removes a saved transporter at once, leaving the list with nothing checked and the transporter task not complete', async ({
    animalsJourney,
    animalsPages,
  }) => {
    const { transporter } = animalsPages;
    await transporter.chooseTransporter(COMMERCIAL_TRANSPORTER);
    await transporter.saveAndReturnToOverview.click();
    await animalsJourney.openTransporterFromOverview();
    const referenceNumber = transporter.referenceNumberFromUrl();

    await transporter.removeButton.click();

    await expect(transporter.resultsHeading).toBeVisible();
    await expect(transporter.selectedTransporterHeading).toHaveCount(0);
    await expect(transporter.successBanner).toHaveCount(0);
    await expect(transporter.checkedTransporters).toHaveCount(0);

    await transporter.saveAndContinue.click();
    await expect(transporter.errorSummaryLinks).toHaveText([SELECT_TRANSPORTER_ERROR]);

    await expect(await animalsPages.overview.taskStatusAfterReopening(referenceNumber, 'Transport details')).toHaveText('To do');
  });

  test('Add a transporter opens the transporter type question', async ({ animalsPages }) => {
    await animalsPages.transporter.addTransporter.click();

    await expect(animalsPages.transporterAdd.heading).toBeVisible();
  });
});

test.describe('Transporter list search without JavaScript', { tag: '@duplicated-in-frontend' }, () => {
  test.use({ javaScriptEnabled: false });

  test('narrows the list on the server when the Search button is pressed', async ({ animalsJourney, animalsPages }) => {
    await animalsJourney.toTransporter();

    await animalsPages.transporter.searchBox.fill('aberdeen');
    await animalsPages.transporter.searchButton.click();

    await expect(animalsPages.transporter.listedTransporters).toHaveCount(1);
    await expect(animalsPages.transporter.transporter(PRIVATE_TRANSPORTER)).toBeVisible();
    await expect(animalsPages.transporter.searchBox).toHaveValue('aberdeen');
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
    await addTransportersPastOnePage(addressBookApi);
    await animalsJourney.toTransporter();

    await animalsPages.transporter.searchBox.fill('finnish');

    await expect(animalsPages.transporter.listedTransporters).toHaveCount(1);
    await expect(animalsPages.transporter.transporter(LAST_SHIPPED_TRANSPORTER)).toBeVisible();
    await expect(animalsPages.transporter.pagination).toHaveCount(0);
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
    await animalsJourney.changeTransporter();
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
    await animalsJourney.changeTransporter();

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
