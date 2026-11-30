import { randomUUID } from 'node:crypto';
import { test, expect } from '@fixtures';
import type { AddressBookApiClient } from '@adapters/http/address-book-api-client';
import { addressBookCommercialTransporter, SELECT_TRANSPORTER_ERROR } from '@domain/animals/constants/transporters';
import { notApplicableApprovalNumber } from '@domain/ins/constants/transporter-types';
import { TRANSPORTERS_A_PAGE } from '@page-objects/animals/transporter-page';

const COMMERCIAL_TRANSPORTER = 'García Livestock Transport SL';
const PRIVATE_TRANSPORTER = 'Aberdeen Livestock Ltd';

type MarkedWindow = Window & { __noReloadMarker?: boolean };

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
    await expect(animalsPages.transporter.transporter(COMMERCIAL_TRANSPORTER)).toBeVisible();
    await expect(animalsPages.transporter.transporter(PRIVATE_TRANSPORTER)).toBeVisible();
  });

  test('shows the Select a transporter heading and offers the choices as one group of that name', async ({ animalsPages }) => {
    await expect(animalsPages.transporter.resultsHeading).toBeVisible();
    await expect(animalsPages.transporter.resultsGroup).toBeVisible();
  });

  test('shows Not applicable in the Approval number column for a transporter with no approval number', async ({ animalsPages }) => {
    await expect(animalsPages.transporter.approvalNumberCell(PRIVATE_TRANSPORTER)).toHaveText(notApplicableApprovalNumber);
  });

  test("names the transporter in a commercial and a private row's View details link", async ({ animalsPages }) => {
    await expect(animalsPages.transporter.viewDetailsLink(COMMERCIAL_TRANSPORTER)).toBeVisible();
    await expect(animalsPages.transporter.viewDetailsLink(PRIVATE_TRANSPORTER)).toBeVisible();
  });

  test('leaves every transporter unchecked on load', async ({ animalsPages }) => {
    await expect(animalsPages.transporter.transporter(COMMERCIAL_TRANSPORTER)).not.toBeChecked();
    await expect(animalsPages.transporter.transporter(PRIVATE_TRANSPORTER)).not.toBeChecked();
  });

  test('accepts a transporter picked from the list', async ({ pages, animalsPages }) => {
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

  test('narrows the listed transporters to the match as the trader types, with no new page', async ({ pages, animalsPages }) => {
    await pages.page.evaluate(() => {
      (window as MarkedWindow).__noReloadMarker = true;
    });

    await animalsPages.transporter.searchBox.fill('garcia');

    await expect(animalsPages.transporter.listedTransporters).toHaveCount(1);
    await expect(animalsPages.transporter.transporter(COMMERCIAL_TRANSPORTER)).toBeVisible();
    expect(await pages.page.evaluate(() => (window as MarkedWindow).__noReloadMarker)).toBe(true);
  });

  test('saves a transporter ticked before the list was filtered to hide it', async ({ animalsPages }) => {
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

const LAST_SHIPPED_TRANSPORTER = 'Finnish Livestock Oy';
const TRANSPORTERS_ADDED_TO_PASS_A_PAGE = 3;

async function addTransportersToPassOnePage(addressBookApi: AddressBookApiClient): Promise<string> {
  const addedNamePrefix = `Paged Haulage ${randomUUID().slice(0, 8)}`;
  for (let position = 1; position <= TRANSPORTERS_ADDED_TO_PASS_A_PAGE; position += 1) {
    await addressBookApi.createTransporter({ ...addressBookCommercialTransporter, name: `${addedNamePrefix} ${position}` });
  }
  return addedNamePrefix;
}

test.describe('Transporter list paging', { tag: '@duplicated-in-frontend' }, () => {
  let addedNamePrefix: string;

  test.beforeEach(async ({ addressBookApi, animalsJourney }) => {
    addedNamePrefix = await addTransportersToPassOnePage(addressBookApi);
    await animalsJourney.toTransporter();
  });

  test('shows eight transporters a page under the paging links, and the transporters left over on the next page', async ({
    pages,
    animalsPages,
  }) => {
    const { transporter } = animalsPages;
    await pages.page.evaluate(() => {
      (window as MarkedWindow).__noReloadMarker = true;
    });
    await expect(transporter.listedTransporters).toHaveCount(TRANSPORTERS_A_PAGE);
    await expect(transporter.pagination).toBeVisible();
    await expect(transporter.previousPageLink).toHaveCount(0);

    await transporter.nextPageLink.click();

    await expect(transporter.previousPageLink).toBeVisible();
    await expect(transporter.transporter(LAST_SHIPPED_TRANSPORTER)).toBeVisible();
    expect(await transporter.listedTransporters.count()).toBeLessThanOrEqual(TRANSPORTERS_A_PAGE);
    expect(await pages.page.evaluate(() => (window as MarkedWindow).__noReloadMarker)).toBe(true);
  });

  test('searches the transporters on every page and shows no paging links when eight or fewer match', async ({ animalsPages }) => {
    await animalsPages.transporter.searchBox.fill('finnish');

    await expect(animalsPages.transporter.listedTransporters).toHaveCount(1);
    await expect(animalsPages.transporter.transporter(LAST_SHIPPED_TRANSPORTER)).toBeVisible();
    await expect(animalsPages.transporter.pagination).toHaveCount(0);
  });

  test('starts a search at the first page after the trader has paged on', async ({ animalsPages }) => {
    await animalsPages.transporter.nextPageLink.click();
    await expect(animalsPages.transporter.previousPageLink).toBeVisible();

    await animalsPages.transporter.searchBox.fill(addedNamePrefix);

    await expect(animalsPages.transporter.listedTransporters).toHaveCount(TRANSPORTERS_ADDED_TO_PASS_A_PAGE);
    await expect(animalsPages.transporter.previousPageLink).toHaveCount(0);
  });

  test('saves a transporter ticked on the first page after the trader has moved to the next page', async ({
    animalsJourney,
    animalsPages,
  }) => {
    await animalsPages.transporter.transporter(COMMERCIAL_TRANSPORTER).check();

    await animalsPages.transporter.nextPageLink.click();
    await expect(animalsPages.transporter.previousPageLink).toBeVisible();
    await animalsPages.transporter.saveAndReturnToOverview.click();
    await expect(animalsPages.overview.heading).toBeVisible();

    await animalsJourney.openTransporterFromOverview();
    await expect(animalsPages.transporter.transporter(COMMERCIAL_TRANSPORTER)).toBeChecked();
  });

  test('opens on the page holding the transporter already saved, with its radio checked', async ({ animalsJourney, animalsPages }) => {
    await animalsPages.transporter.searchBox.fill('finnish');
    await animalsPages.transporter.transporter(LAST_SHIPPED_TRANSPORTER).check();
    await animalsPages.transporter.saveAndReturnToOverview.click();
    await expect(animalsPages.overview.heading).toBeVisible();

    await animalsJourney.openTransporterFromOverview();

    await expect(animalsPages.transporter.previousPageLink).toBeVisible();
    await expect(animalsPages.transporter.transporter(LAST_SHIPPED_TRANSPORTER)).toBeChecked();
  });
});

test.describe('Transporter list paging without JavaScript', { tag: '@duplicated-in-frontend' }, () => {
  test.use({ javaScriptEnabled: false });

  test('moves to the next page on the server', async ({ addressBookApi, animalsJourney, animalsPages, pages }) => {
    await addTransportersToPassOnePage(addressBookApi);
    await animalsJourney.toTransporter();

    await animalsPages.transporter.nextPageLink.click();

    await expect(pages.page).toHaveURL(/page=2/);
    await expect(animalsPages.transporter.previousPageLink).toBeVisible();
    await expect(animalsPages.transporter.transporter(LAST_SHIPPED_TRANSPORTER)).toBeVisible();
  });
});
