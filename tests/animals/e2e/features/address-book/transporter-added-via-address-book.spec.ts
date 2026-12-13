import { test, expect } from '@fixtures';
import {
  ADDRESS_BOOK_COMMERCIAL_APPROVAL_NUMBER,
  addressBookCommercialTransporterRequest,
} from '@domain/ins/constants/address-book-transporters';

test.describe('A transporter added through the INS address book', { tag: ['@address-book', '@ins-frontend'] }, () => {
  test("is on the transporter list of the organisation's next notification, tagged New, with its approval number, and can be picked and saved", async ({
    animalsJourney,
    animalsPages,
    addressBookApi,
  }) => {
    const name = `Cross Service Haulage Ltd ${Date.now()}`;
    await addressBookApi.createTransporter(addressBookCommercialTransporterRequest(name));

    await animalsJourney.saveTransporterFoundBySearch(name, name);

    await animalsJourney.openTransporterFromOverview();
    await expect(animalsPages.transporter.selectedTransporter).toContainText(name);
    await animalsJourney.changeTransporter();
    await animalsPages.transporter.searchBox.fill(name);

    await expect(animalsPages.transporter.transporter(name)).toBeChecked();
    await expect(animalsPages.transporter.approvalNumberCell(name)).toHaveText(ADDRESS_BOOK_COMMERCIAL_APPROVAL_NUMBER);
    await expect(animalsPages.transporter.rowStatusTag(name)).toHaveText('New');
  });

  test('two transporters of one name: the saved one is checked after Change and the other is not', async ({
    animalsJourney,
    animalsPages,
    addressBookApi,
  }) => {
    const { transporter } = animalsPages;
    const name = `Twin Haulage Ltd ${Date.now()}`;
    const first = addressBookCommercialTransporterRequest(name);
    const second = { ...first, addressLine1: '99 Harbour Lane' };
    await addressBookApi.createTransporter(first);
    await addressBookApi.createTransporter(second);

    await animalsJourney.saveTransporterFoundBySearch(name, name, second.addressLine1);

    await animalsJourney.openTransporterFromOverview();
    await expect(transporter.selectedTransporter).toContainText(second.addressLine1);
    await animalsJourney.changeTransporter();

    await expect(transporter.radioOfRowAt(name, second.addressLine1)).toBeChecked();
    await expect(transporter.radioOfRowAt(name, first.addressLine1)).toHaveCount(1);
    await expect(transporter.radioOfRowAt(name, first.addressLine1)).not.toBeChecked();
  });

  test('with a transporter saved, Back from its View details returns to the list reached by Change, with its radio checked', async ({
    pages,
    animalsJourney,
    animalsPages,
    insPages,
    addressBookApi,
  }) => {
    const name = `Saved Returning Haulage Ltd ${Date.now()}`;
    await addressBookApi.createTransporter(addressBookCommercialTransporterRequest(name));

    await animalsJourney.saveTransporterFoundBySearch(name, name);
    await animalsJourney.openTransporterFromOverview();
    await animalsJourney.changeTransporter();
    const listUrl = pages.page.url();
    await animalsPages.transporter.searchBox.fill(name);

    await animalsPages.transporter.viewDetails(name);
    await expect(insPages.addressBookTransporterView.heading(name)).toBeVisible();
    await insPages.addressBookTransporterView.linkBack.click();

    await expect(pages.page).toHaveURL(listUrl);
    await expect(animalsPages.transporter.transporter(name)).toBeChecked();
  });

  test("its View details link opens the transporter's address book record, and Back returns to this list", async ({
    pages,
    animalsJourney,
    animalsPages,
    insPages,
    addressBookApi,
  }) => {
    const name = `Returning Haulage Ltd ${Date.now()}`;
    await addressBookApi.createTransporter(addressBookCommercialTransporterRequest(name));

    await animalsJourney.startNotification();
    await animalsJourney.answerCommodity();
    await animalsJourney.reachTransporterFromHub();
    const listUrl = pages.page.url();
    await animalsPages.transporter.searchBox.fill(name);

    await animalsPages.transporter.viewDetails(name);

    await expect(insPages.addressBookTransporterView.heading(name)).toBeVisible();
    await insPages.addressBookTransporterView.linkBack.click();

    await expect(pages.page).toHaveURL(listUrl);
    await expect(animalsPages.transporter.heading).toBeVisible();
  });
});
