import { CONSIGNMENT_ADDRESSES, CONSIGNMENT_ADDRESSES_CHANGE_LINK } from '@domain/animals/constants/consignment-addresses-page';
import { test, expect } from '@fixtures';
import { heldAsConsignor } from '@domain/shared/constants/address-types';
import { CONSIGNEE_NAME } from '@domain/shared/constants/journey-party-names';
import { AnimalsAddressesPage } from '@page-objects/animals/addresses-page';

const RECEIVING_PARTY_EDIT_PAGES = [
  { role: 'Consignee', editPage: 'consigneeEdit' },
  { role: 'Importer', editPage: 'importerEdit' },
  { role: 'Place of destination', editPage: 'destinationEdit' },
] as const;

const OWN_RECORD = {
  ...heldAsConsignor,
  addressLine1: '12 Copy Street',
  addressLine2: 'Unit 4',
  townOrCity: 'Carlisle',
  county: 'Cumbria',
  postcode: 'CA1 5EE',
  countryCode: 'GB',
  phone: '01228 555 0110',
  email: 'edit-copy@example.co.uk',
};

test.describe('Copied addresses are edited on the notification', () => {
  test('editing a copied address changes only this notification, not the address book record or another notification', async ({
    animalsSeededJourney,
    animalsPages,
    addressBookApi,
  }) => {
    test.slow();

    const stamp = Date.now();
    const name = `Editable Farm ${stamp}`;
    const editedName = `Edited Holding ${stamp}`;
    const address = await addressBookApi.createAddress({ name, ...OWN_RECORD });

    const otherReferenceNumber = await animalsSeededJourney.createDraftWithConsignorChosenInUi(animalsPages, name);
    const referenceNumber = await animalsSeededJourney.createDraftWithConsignorChosenInUi(animalsPages, name);

    await animalsPages.addresses.editPartyDetails('Consignor').click();
    await expect(animalsPages.consignorEdit.heading).toBeVisible();
    await animalsPages.consignorEdit.fill({ name: editedName, townOrCity: 'Penrith', postcode: 'CA11 9ZZ' });
    await animalsPages.consignorEdit.saveChanges.click();

    // This notification shows the edited details, on the hub and in full on the review.
    await expect(animalsPages.addresses.heading).toBeVisible();
    await expect(animalsPages.addresses.partySection('Consignor')).toContainText(editedName);

    await animalsPages.notificationView.open(referenceNumber);
    const consignorRow = animalsPages.notificationView.partyRow(CONSIGNMENT_ADDRESSES, 'Consignor');
    await expect(consignorRow).toContainText(editedName);
    await expect(consignorRow).toContainText('Penrith');
    await expect(consignorRow).toContainText('CA11 9ZZ');
    await expect(consignorRow).not.toContainText('Carlisle');

    // The address book record is as it was created.
    const record = await addressBookApi.getAddress(address.id);
    expect(record).toMatchObject({ name, townOrCity: 'Carlisle', postcode: 'CA1 5EE', deleted: false });

    // The other notification holding a copy of the same record is untouched.
    await animalsPages.notificationView.open(otherReferenceNumber);
    await expect(consignorRow).toContainText(name);
    await expect(consignorRow).toContainText('Carlisle');
    await expect(consignorRow).not.toContainText(editedName);
    await expect(consignorRow).not.toContainText('Penrith');
  });

  test(
    'the edit form opens with the copied details, including the county',
    { tag: '@cross-browser' },
    async ({ animalsSeededJourney, animalsPages, addressBookApi }) => {
      const name = `Prefilled Farm ${Date.now()}`;
      await addressBookApi.createAddress({ name, ...OWN_RECORD });
      await animalsSeededJourney.createDraftWithConsignorChosenInUi(animalsPages, name);

      await animalsPages.addresses.editPartyDetails('Consignor').click();

      const form = animalsPages.consignorEdit;
      await expect(form.heading).toBeVisible();
      await expect(form.roleCaption).toBeVisible();
      await expect(form.hint).toBeVisible();
      await expect(form.name).toHaveValue(name);
      await expect(form.addressLine1).toHaveValue(OWN_RECORD.addressLine1);
      await expect(form.addressLine2).toHaveValue(OWN_RECORD.addressLine2);
      await expect(form.townOrCity).toHaveValue(OWN_RECORD.townOrCity);
      await expect(form.county).toHaveValue(OWN_RECORD.county);
      await expect(form.postcode).toHaveValue(OWN_RECORD.postcode);
      await expect(form.country).toHaveValue(OWN_RECORD.countryCode);
      await expect(form.phone).toHaveValue(OWN_RECORD.phone);
      await expect(form.email).toHaveValue(OWN_RECORD.email);
    },
  );

  test('an edit that breaks the address book rules is refused with its messages, at the top and against each field, and nothing is saved', async ({
    animalsSeededJourney,
    animalsPages,
  }) => {
    const referenceNumber = await animalsSeededJourney.createDraftAtPartyEditInUi(animalsPages, 'Place of origin');

    const form = animalsPages.placeOfOriginEdit;
    await expect(form.roleCaption).toBeVisible();
    await form.fill({ name: '', postcode: 'CA11 9ZZ 1234', email: 'not-an-email' });
    await form.addAndChooseCountryOption('XX');
    await form.saveChanges.click();

    await expect(form.heading).toBeVisible();
    await expect(form.errorSummary).toContainText('Enter a name');
    await expect(form.errorSummary).toContainText('Postcode must be 12 characters or fewer');
    await expect(form.errorSummary).toContainText('Enter an email address in the correct format');
    await expect(form.errorSummary).toContainText('Enter a country');
    await expect(form.name).toHaveAccessibleDescription(/Enter a name/);
    await expect(form.postcode).toHaveAccessibleDescription(/Postcode must be 12 characters or fewer/);
    await expect(form.email).toHaveAccessibleDescription(/Enter an email address in the correct format/);
    await expect(form.country).toHaveAccessibleDescription(/Enter a country/);

    await animalsPages.notificationView.open(referenceNumber);
    const originRow = animalsPages.notificationView.partyRow(CONSIGNMENT_ADDRESSES, 'Place of origin');
    await expect(originRow).toContainText('Origin Farm');
    await expect(originRow).toContainText('V95 X7P2');
    await expect(originRow).not.toContainText('CA11 9ZZ 1234');
  });

  for (const { role, editPage } of RECEIVING_PARTY_EDIT_PAGES) {
    test(`the ${role} edit form's Country select lists Select a country then United Kingdom alone, with United Kingdom selected`, async ({
      animalsSeededJourney,
      animalsPages,
    }) => {
      await animalsSeededJourney.createDraftAtPartyEditInUi(animalsPages, role);

      const form = animalsPages[editPage];
      await expect(form.roleCaption).toBeVisible();
      await expect(form.countryOptions).toHaveText(['Select a country', 'United Kingdom']);
      await expect(form.country).toHaveValue('GB');
    });
  }

  test('a consignee edit saving France is refused with Enter a country, at the top and against the field, and the consignee is unchanged', async ({
    animalsSeededJourney,
    animalsPages,
  }) => {
    const referenceNumber = await animalsSeededJourney.createDraftAtPartyEditInUi(animalsPages, 'Consignee');

    const form = animalsPages.consigneeEdit;
    await expect(form.roleCaption).toBeVisible();
    await form.fill({ name: 'Never Saved Holding' });
    await form.addAndChooseCountryOption('FR');
    await form.saveChanges.click();

    await expect(form.heading).toBeVisible();
    await expect(form.errorSummaryLinks).toHaveText(['Enter a country']);
    await expect(form.country).toHaveAccessibleDescription(/Enter a country/);

    await animalsPages.notificationView.open(referenceNumber);
    const consigneeRow = animalsPages.notificationView.partyRow(CONSIGNMENT_ADDRESSES, 'Consignee');
    await expect(consigneeRow).toContainText(CONSIGNEE_NAME);
    await expect(consigneeRow).not.toContainText('Never Saved Holding');
  });

  test('cancelling a consignor edit returns to the consignment addresses page with the address as it was', async ({
    animalsSeededJourney,
    pages,
    animalsPages,
  }) => {
    await animalsSeededJourney.createDraftAtPartyEditInUi(animalsPages, 'Consignor');
    await expect(animalsPages.consignorEdit.heading).toBeVisible();
    await expect(pages.page).toHaveURL(/\/consignors\/edit\?return=addresses/);
    await animalsPages.consignorEdit.fill({ name: 'Never Saved Ltd' });
    await animalsPages.consignorEdit.cancel.click();

    await expect(animalsPages.addresses.heading).toBeVisible();
    await expect(animalsPages.addresses.partySection('Consignor')).toContainText('Astra Rosales');
    await expect(animalsPages.addresses.partySection('Consignor')).not.toContainText('Never Saved Ltd');
  });

  test('a copied party offers Change and Edit details on the hub; on the review its Consignment addresses card offers only Change; an unanswered role offers only its add link', async ({
    animalsSeededJourney,
    animalsPages,
  }) => {
    const referenceNumber = await animalsSeededJourney.createDraftNotification();

    await animalsSeededJourney.resumeInUi(referenceNumber, animalsPages.addresses);
    const { change, editDetails } = AnimalsAddressesPage.partyLinkNames('Consignor');
    await expect(animalsPages.addresses.partyLinks('Consignor')).toHaveText([change, editDetails]);

    await animalsSeededJourney.resumeInUi(referenceNumber, animalsPages.notificationView);
    await expect(animalsPages.notificationView.cardLinks(CONSIGNMENT_ADDRESSES)).toHaveText([
      `${CONSIGNMENT_ADDRESSES_CHANGE_LINK} (${CONSIGNMENT_ADDRESSES})`,
    ]);

    const unansweredReferenceNumber = await animalsSeededJourney.createDraftNotification('unlocked');
    await animalsSeededJourney.resumeInUi(unansweredReferenceNumber, animalsPages.addresses);
    await expect(animalsPages.addresses.partyLinks('Consignor')).toHaveText([AnimalsAddressesPage.addLinkName('Consignor')]);
  });
});
