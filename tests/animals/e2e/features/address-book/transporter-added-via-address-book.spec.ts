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

    await animalsJourney.startNotification();
    await animalsJourney.answerCommodity();
    await animalsJourney.reachTransporterFromHub();
    await animalsPages.transporter.searchBox.fill(name);

    await expect(animalsPages.transporter.transporter(name)).toBeVisible();
    await expect(animalsPages.transporter.approvalNumberCell(name)).toHaveText(ADDRESS_BOOK_COMMERCIAL_APPROVAL_NUMBER);
    await expect(animalsPages.transporter.rowStatusTag(name)).toHaveText('New');

    await animalsPages.transporter.transporter(name).check();
    await animalsPages.transporter.saveAndReturnToOverview.click();

    await expect(animalsPages.overview.heading).toBeVisible();

    await animalsJourney.openTransporterFromOverview();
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
