import { test, expect } from '@fixtures';
import { handTypedPrivateTransporter, transporters } from '@domain/animals/constants/transporters';
import { addressBookCommercialTransporterRequest } from '@domain/ins/constants/address-book-transporters';

test.describe('Saving and cancelling a transporter add form', () => {
  test('a complete save shows the new transporter in the Selected transporter summary under a one-time success banner, shows it first and checked after Change, and persists it for the organisation', async ({
    animalsJourney,
    animalsPages,
    addressBookApi,
  }) => {
    const prefix = `Saved private transporter ${Date.now()}`;
    const earlierName = `${prefix} earlier`;
    await addressBookApi.createTransporter(addressBookCommercialTransporterRequest(earlierName));
    await animalsJourney.toTransporter();
    const referenceNumber = animalsPages.transporter.referenceNumberFromUrl();

    await animalsJourney.chooseTransporterType('Private');
    await animalsPages.privateTransporter.heading.waitFor();
    const name = `${prefix} added`;
    await animalsJourney.fillAndSavePrivateTransporterAddForm(handTypedPrivateTransporter(name));
    await addressBookApi.trackTransporterNamed(name);

    await expect(animalsPages.transporter.heading).toBeVisible();
    await expect(animalsPages.transporter.successBanner).toContainText(`${name} transporter added`);
    await expect(animalsPages.transporter.selectedTransporterHeading).toBeVisible();
    await expect(animalsPages.transporter.selectedTransporter).toContainText(name);
    await animalsJourney.changeTransporter();
    await animalsPages.transporter.searchBox.fill(prefix);
    await expect(animalsPages.transporter.listedTransporterNames).toHaveText([name, earlierName]);
    await expect(animalsPages.transporter.transporter(name)).toBeChecked();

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
    await animalsJourney.changeTransporter();
    await animalsJourney.chooseTransporterType('Commercial');
    await animalsPages.commercialTransporter.heading.waitFor();
    await animalsPages.commercialTransporter.nameOrOrganisationName.fill(typedName);
    await animalsPages.commercialTransporter.cancelAndReturnToDashboard.click();

    await expect(animalsPages.dashboard.heading).toBeVisible();
    await expect(animalsPages.dashboard.errorSummary).toHaveCount(0);
    expect(await addressBookApi.listTransporters(typedName)).toEqual([]);

    await animalsPages.transporter.open(referenceNumber);
    await expect(animalsPages.transporter.selectedTransporter).toContainText(chosen);
    await animalsJourney.changeTransporter();
    await expect(animalsPages.transporter.transporter(chosen)).toBeChecked();
  });
});
