import { test, expect } from '@fixtures';
import { handTypedPrivateTransporter, transporters } from '@domain/animals/constants/transporters';
import { addressBookCommercialTransporterRequest } from '@domain/ins/constants/address-book-transporters';
import { timestampedReference } from '@utils/timestamped-reference';

test.describe('Saving and cancelling a transporter add form', () => {
  test('a complete save returns to the list with the new transporter checked, under a one-time success banner, and a search lists it ahead of an earlier one', async ({
    animalsJourney,
    animalsPages,
    addressBookApi,
  }) => {
    const prefix = timestampedReference('Pwsave');
    const earlierName = `${prefix} earlier`;
    const name = `${prefix} added`;
    await addressBookApi.createTransporter(addressBookCommercialTransporterRequest(earlierName));
    await animalsJourney.toTransporter();
    const referenceNumber = animalsPages.transporter.referenceNumberFromUrl();

    await animalsJourney.chooseTransporterType('Private');
    await animalsPages.privateTransporter.heading.waitFor();
    await animalsJourney.fillAndSavePrivateTransporterAddForm(handTypedPrivateTransporter(name));
    await addressBookApi.trackTransporterNamed(name);

    await expect(animalsPages.transporter.heading).toBeVisible();
    await expect(animalsPages.transporter.successBanner).toContainText(`${name} transporter added`);
    await expect(animalsPages.transporter.transporter(name)).toBeChecked();
    await animalsPages.transporter.searchBox.fill(prefix);
    await animalsPages.transporter.searchButton.click();
    await expect(animalsPages.transporter.listedTransporterNames).toHaveText([name, earlierName]);

    await animalsPages.transporter.open(referenceNumber);
    await expect(animalsPages.transporter.successBanner).toHaveCount(0);
  });

  test('cancelling with the stored type kept leaves the chosen transporter alone, adds nothing and shows no error', async ({
    animalsJourney,
    animalsPages,
    addressBookApi,
  }) => {
    const chosen = transporters.garciaLivestockTransport.display;
    const typedName = `Abandoned Commercial Transporter ${Date.now()}`;

    await animalsJourney.toTransporter();
    await animalsPages.transporter.chooseTransporter(chosen);
    await animalsPages.transporter.saveAndReturnToOverview.click();
    await expect(animalsPages.overview.heading).toBeVisible();

    await animalsPages.overview.task('Transport details').click();
    const referenceNumber = animalsPages.transporter.referenceNumberFromUrl();
    await animalsJourney.chooseTransporterType('Commercial');
    await animalsPages.commercialTransporter.heading.waitFor();
    await animalsPages.commercialTransporter.nameOrOrganisationName.fill(typedName);
    await animalsPages.commercialTransporter.cancelAndReturnToDashboard.click();

    await expect(animalsPages.dashboard.heading).toBeVisible();
    await expect(animalsPages.dashboard.errorSummary).toHaveCount(0);
    expect(await addressBookApi.listTransporters(typedName)).toEqual([]);

    await animalsPages.transporter.open(referenceNumber);
    await expect(animalsPages.transporter.transporter(chosen)).toBeChecked();
  });
});
