import { test, expect } from '@fixtures';
import { CONSIGNMENT_ADDRESSES } from '@domain/animals/constants/consignment-addresses-page';
import { MANDATORY_ANSWERS } from '@domain/animals/constants/journey-options';
import { addressRoles, heldAsConsignor, rolesFieldOf } from '@domain/shared/constants/address-types';
import { GerminalProductsAddressesPage, type PartyRole } from '@page-objects/germinal-products/addresses-page';
import { newHandshakeAddress, traderAddress } from '@domain/ins/constants/trader-address';
import { escapeRegex } from '@page-objects/shared/escape-regex';
import { originOf } from '@page-objects/shared/base-page';
import { SET_BASES } from '@page-objects/shared/sets';
import { skipUnlessNonStubStackEnvironment } from '@utils/playwright/environment';

const PARTY_ROLES_IN_PAGE_ORDER: readonly PartyRole[] = ['Place of origin', 'Consignor', 'Consignee', 'Importer', 'Place of destination'];

const NAMES_BY_ROLE: Record<PartyRole, string> = {
  'Place of origin': MANDATORY_ANSWERS.parties.placeOfOrigin,
  Consignor: MANDATORY_ANSWERS.parties.consignor,
  Consignee: MANDATORY_ANSWERS.parties.consignee,
  Importer: MANDATORY_ANSWERS.parties.importer,
  'Place of destination': MANDATORY_ANSWERS.parties.placeOfDestination,
};

test.describe('Germinal products consignment addresses', () => {
  test('shows exactly the five party sections in order, each with its hint and its add link', async ({
    germinalProductsJourney,
    germinalProductsPages,
  }) => {
    const PARTY_HINTS: Record<PartyRole, string> = {
      'Place of origin': 'The address where the consignment begins its journey to Great Britain',
      Consignor: 'This is the sender of the consignment.',
      Consignee: 'This is the receiver or buyer of the consignment being shipped or transported.',
      Importer: 'This is usually the same as the consignee. You can select a different person if needed.',
      'Place of destination':
        'This is where the consignment will be unloaded. If a health certificate is required, it will show this address.',
    };
    await germinalProductsJourney.toConsignmentAddresses();
    const addresses = germinalProductsPages.addresses;

    await expect(addresses.partySectionHeadings).toHaveText(PARTY_ROLES_IN_PAGE_ORDER);
    for (const role of PARTY_ROLES_IN_PAGE_ORDER) {
      await expect(addresses.partySection(role).getByText(PARTY_HINTS[role], { exact: true })).toBeVisible();
      await expect(addresses.partyLinks(role)).toHaveText([GerminalProductsAddressesPage.addLinkName(role)]);
    }
  });

  test('keeps every link on the page and the form action under the germinal set and this notification', async ({
    germinalProductsJourney,
    germinalProductsPages,
    pages,
  }) => {
    const referenceNumber = await germinalProductsJourney.toConsignmentAddresses();
    await germinalProductsJourney.addFiveParties();
    const notificationPath = `${SET_BASES.germinalProducts}/notifications/${referenceNumber}`;

    const targets = await germinalProductsPages.addresses.pageLinkAndFormTargets();

    expect(targets.length).toBeGreaterThan(0);
    for (const target of targets) {
      expect(target).toBeTruthy();
      expect(new URL(String(target), pages.page.url()).pathname.startsWith(notificationPath)).toBe(true);
    }
  });

  test('saves each party chosen through its picker, shows it with a Change link and keeps it after a reload', async ({
    germinalProductsJourney,
    germinalProductsPages,
    pages,
  }) => {
    await germinalProductsJourney.toConsignmentAddresses();
    await germinalProductsJourney.addFiveParties();
    await pages.page.reload();

    for (const role of PARTY_ROLES_IN_PAGE_ORDER) {
      await expect(germinalProductsPages.addresses.partyAddressLines(role)).toContainText(NAMES_BY_ROLE[role]);
      await expect(germinalProductsPages.addresses.changeParty(role)).toBeVisible();
    }
  });

  test('marks the Consignment addresses task Complete once all five addresses are given, under 5. Addresses with its hint', async ({
    germinalProductsJourney,
    germinalProductsPages,
  }) => {
    const overview = germinalProductsPages.overview;
    const referenceNumber = await germinalProductsJourney.toConsignmentAddresses();
    const CONSIGNMENT_ADDRESSES_HINT = 'Consignor or Exporter, Consignee, Importer and Place of Destination';
    await germinalProductsJourney.addFiveParties();
    await overview.open(referenceNumber);

    await expect(overview.numberedSectionHeadings).toHaveText([
      '1. About the consignment',
      '2. Description of the goods',
      '3. Transport and arrival',
      '4. Documents',
      '5. Addresses',
    ]);
    await expect(overview.taskHint(CONSIGNMENT_ADDRESSES)).toHaveText(CONSIGNMENT_ADDRESSES_HINT);
    await expect(overview.taskStatus(CONSIGNMENT_ADDRESSES)).toHaveText('Complete');
  });

  test('marks the Consignment addresses task To do while a party is missing', async ({
    germinalProductsJourney,
    germinalProductsPages,
  }) => {
    const overview = germinalProductsPages.overview;
    const referenceNumber = await germinalProductsJourney.toConsignmentAddresses();
    await germinalProductsJourney.addParties([['Consignor', NAMES_BY_ROLE.Consignor]]);
    await overview.open(referenceNumber);

    await expect(overview.taskStatus(CONSIGNMENT_ADDRESSES)).toHaveText('To do');
  });

  test('links each picker row to its address in the address book', async ({
    germinalProductsJourney,
    germinalProductsPages,
    insPages,
    addressBookApi,
  }) => {
    skipUnlessNonStubStackEnvironment('the View link goes to the INS address book, which runs on the compose stack and in CDP');
    const name = `Germinal Picker View Farm ${Date.now()}`;
    const record = await addressBookApi.createAddress({ ...traderAddress(name), ...heldAsConsignor });
    await germinalProductsJourney.toPartyPicker('Consignor');
    const picker = germinalProductsPages.consignorSelection;
    await picker.search(name);

    const viewLink = picker.partyViewLink(name);
    await expect(viewLink).toBeVisible();
    await expect(viewLink).toHaveAttribute(
      'href',
      new RegExp(
        `^${escapeRegex(originOf('TRADE_IMPORTS_INS_FRONTEND_BASE_URL'))}${escapeRegex(insPages.addressBookView.expectedUrl(record.id))}\\?`,
      ),
    );
  });

  test('removes a party to its add link and keeps every other address', async ({ germinalProductsJourney, germinalProductsPages }) => {
    await germinalProductsJourney.toConsignmentAddresses();
    await germinalProductsJourney.addFiveParties();
    const addresses = germinalProductsPages.addresses;

    await addresses.removeParty('Consignee').click();

    await expect(addresses.addParty('Consignee')).toBeVisible();
    for (const role of PARTY_ROLES_IN_PAGE_ORDER.filter((each) => each !== 'Consignee')) {
      await expect(addresses.partyAddressLines(role)).toContainText(NAMES_BY_ROLE[role]);
    }
  });
});

test.describe('Add an address from the germinal journey via INS', () => {
  test.beforeEach(() => {
    skipUnlessNonStubStackEnvironment(
      'the handshake crosses the animals and INS frontends, which both run on the compose stack and in CDP',
    );
  });

  test(
    'Save and select on the INS add page reached from the Consignor picker carries the germinal journey type and lands on the germinal Consignment addresses page with the address and banner',
    { tag: ['@address-book', '@ins-frontend'] },
    async ({ germinalProductsJourney, germinalProductsPages, insPages, addressBookApi, pages }) => {
      const addPage = insPages.addressBookAdd;
      const GERMINAL_JOURNEY_TYPE = 'gbn-ag-germinal-products';
      const details = newHandshakeAddress({ label: 'Consignor' });

      const referenceNumber = await germinalProductsJourney.toInsAddAddressFromPicker(addPage, 'Consignor');
      await expect(pages.page).toHaveURL(
        (url) =>
          url.origin === originOf('TRADE_IMPORTS_INS_FRONTEND_BASE_URL') && url.searchParams.get('journey-type') === GERMINAL_JOURNEY_TYPE,
      );
      await addPage.fill(details);
      await addPage.btnSaveAndSelect.click();

      const addresses = germinalProductsPages.addresses;
      await expect(addresses.heading).toBeVisible();
      await expect(pages.page).toHaveURL(addresses.expectedUrlPattern(referenceNumber));
      await expect(addresses.successBanner.getByText(`${details.name} address added to your address book`, { exact: true })).toBeVisible();
      await expect(addresses.partyAddressLines('Consignor')).toHaveText(GerminalProductsAddressesPage.expectedAddressText(details), {
        useInnerText: true,
      });
      const saved = await addressBookApi.findByName(details.name);
      expect(rolesFieldOf(saved)).toEqual({ roles: [addressRoles.consignor] });
    },
  );

  test(
    'Cancel and return to hub on the INS add page reached from the Consignor picker lands on the overview of the germinal notification',
    { tag: ['@address-book', '@ins-frontend'] },
    async ({ germinalProductsJourney, germinalProductsPages, insPages, pages }) => {
      const addPage = insPages.addressBookAdd;

      const referenceNumber = await germinalProductsJourney.toInsAddAddressFromPicker(addPage, 'Consignor');
      await addPage.linkCancelAndReturnToHub.click();

      await expect(germinalProductsPages.overview.heading).toBeVisible();
      await expect(pages.page).toHaveURL(germinalProductsPages.overview.expectedUrlPattern(referenceNumber));
    },
  );
});
