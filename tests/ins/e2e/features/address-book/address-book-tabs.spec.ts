import { test, expect } from '@fixtures';
import { type AddressType } from '@domain/shared/constants/address-types';
import {
  addressBookTabLabels,
  destinationConsigneeOrImporterTab,
  originOrConsignorTab,
  roleBackedAddressBookTabs,
  rolesLabelOf,
  tabHolding,
  transporterTab,
  transporterTypeFilterLabels,
  unsupportedAddressType,
} from '@domain/ins/constants/address-book-types';
import { E2E_ADDRESS_BOOK_FIXTURES } from '@flows/shared/address-book-seed';
import { commercialTransporterDetails, transporterRequestOf } from '@domain/ins/constants/trader-transporter';
import { transporterTypes } from '@domain/ins/constants/transporter-types';
import { addressRoles, type AddressRole } from '@domain/shared/constants/address-types';
import type { AddressBookApiClient } from '@adapters/http/address-book-api-client';
import { expectAddressBookTab } from './expect-address-book-list';
import { createAddressHolding, createRunAddresses, runAddressesOnTab } from './run-addresses';

test.describe('Address book tabs API', () => {
  test("listing by a tab's roles returns exactly the addresses holding any of them", async ({ isolatedOrganisationAddressBookApi }) => {
    const { searchTerm, runAddresses } = await createRunAddresses(isolatedOrganisationAddressBookApi);

    for (const tab of roleBackedAddressBookTabs) {
      const listed = await isolatedOrganisationAddressBookApi.listAddresses(searchTerm, { roles: tab.roleFilterOptions });

      expect(listed.map(({ name }) => name).sort()).toEqual(
        runAddressesOnTab(runAddresses, tab)
          .map(({ name }) => name)
          .sort(),
      );
    }
  });

  test('listing with no role returns every live address', async ({ isolatedOrganisationAddressBookApi }) => {
    const { searchTerm, runAddresses } = await createRunAddresses(isolatedOrganisationAddressBookApi);

    const listed = await isolatedOrganisationAddressBookApi.listAddresses(searchTerm);

    expect(listed.map(({ name }) => name).sort()).toEqual(
      Object.values(runAddresses)
        .map(({ name }) => name)
        .sort(),
    );
  });
});

test.describe('Address book tabs', () => {
  test('the three tabs read in order, Origin and Consignor is current on a plain open and on an unknown tab, and Transporter is offered', async ({
    insPages,
  }) => {
    await insPages.addressBookList.open();

    await expect(insPages.addressBookList.tabLinks).toHaveText(addressBookTabLabels);
    await expect(insPages.addressBookList.selectedTab).toHaveText(originOrConsignorTab.label);

    await insPages.addressBookList.open({ addressType: unsupportedAddressType as AddressType });

    await expect(insPages.addressBookList.tabLinks).toHaveText(addressBookTabLabels);
    await expect(insPages.addressBookList.selectedTab).toHaveText(originOrConsignorTab.label);
  });

  test('each role-backed tab opens with its own panel heading, the columns Name, Type, Address, Country and Action, and exactly the addresses the test added, with their roles', async ({
    insPages,
    insJourney,
    addressBookApi,
  }) => {
    const { searchTerm, runAddresses } = await createRunAddresses(addressBookApi);

    for (const tab of roleBackedAddressBookTabs) {
      await insJourney.toAddressBookTab(tab, { search: searchTerm });

      const expected = runAddressesOnTab(runAddresses, tab);
      await expect(insPages.addressBookList.selectedTab).toHaveText(tab.label);
      await expect(insPages.addressBookList.panelHeading).toHaveText(tab.panelHeading);
      await expect(insPages.addressBookList.columnHeaders).toHaveText(['Name', 'Type', 'Address', 'Country', 'Action']);
      await expect(insPages.addressBookList.resultsLine).toHaveText(`Showing 1-${expected.length} of ${expected.length}`);
      await expect(insPages.addressBookList.bodyRows).toHaveCount(expected.length);
      for (const { name, rolesLabel } of expected) {
        await expect(insPages.addressBookList.rolesCell(name)).toHaveText(rolesLabel);
      }
    }
  });

  test('the Transporter tab opens with its own panel heading, the columns Name, Address, Approval number and Type, and the transporter the test added', async ({
    insPages,
    insJourney,
    addressBookApi,
  }) => {
    const name = `Tabs Transporter ${Date.now()}`;
    await addressBookApi.createTransporter(
      transporterRequestOf(commercialTransporterDetails(name, 'NI/TA/2026/0099'), transporterTypes.commercial),
    );

    await insJourney.toAddressBookTab(transporterTab, { search: name });

    await expect(insPages.addressBookList.selectedTab).toHaveText(transporterTab.label);
    await expect(insPages.addressBookList.panelHeading).toHaveText(transporterTab.panelHeading);
    await expect(insPages.addressBookList.columnHeaders).toHaveText(['Name', 'Address', 'Approval number', 'Type', 'Action']);
    await expect(insPages.addressBookList.bodyRows).toHaveCount(1);
    await expect(insPages.addressBookList.transporterApprovalNumberCell(name)).toHaveText('NI/TA/2026/0099');
    await expect(insPages.addressBookList.transporterTypeCell(name)).toHaveText(transporterTypeFilterLabels.COMMERCIAL);
  });

  test('every shared fixture shows on the tab holding its roles, with its roles label', async ({ insPages, insJourney }) => {
    for (const { name, roles } of E2E_ADDRESS_BOOK_FIXTURES) {
      await insJourney.toAddressBookTab(tabHolding(roles[0]), { search: name });

      await expect(insPages.addressBookList.rolesCell(name)).toHaveText(rolesLabelOf(roles));
    }
  });
});

test.describe('Address book tab after leaving an address', () => {
  const destinationTabRoles = [addressRoles.placeOfDestination, addressRoles.consignee, addressRoles.importer];

  const createAddressHoldingRole = async (api: AddressBookApiClient, role: AddressRole, action: string) => {
    const name = `Tab Return ${role} ${action} ${Date.now()}`;
    const created = await createAddressHolding(api, { name, roles: [role] });
    return { name, id: created.id };
  };

  for (const role of destinationTabRoles) {
    test(`Back on a ${role} address returns to the Destination, Consignee and Importer tab`, async ({
      pages,
      insPages,
      addressBookApi,
    }) => {
      const { id } = await createAddressHoldingRole(addressBookApi, role, 'Back');

      await insPages.addressBookView.open(id);
      await insPages.addressBookView.linkBack.click();

      await expectAddressBookTab({ pages, insPages }, destinationConsigneeOrImporterTab);
    });

    test(`saving an edit to a ${role} address returns to the Destination, Consignee and Importer tab and confirms the update`, async ({
      pages,
      insPages,
      addressBookApi,
    }) => {
      const { name, id } = await createAddressHoldingRole(addressBookApi, role, 'Save');
      const renamed = `${name} Renamed`;

      await insPages.addressBookEdit.open(id);
      await insPages.addressBookEdit.inputName.fill(renamed);
      await insPages.addressBookEdit.save();

      await expectAddressBookTab({ pages, insPages }, destinationConsigneeOrImporterTab);
      await expect(insPages.addressBookList.successBanner).toContainText(`${renamed} address updated`);
    });

    test(`confirming the delete of a ${role} address returns to the Destination, Consignee and Importer tab and confirms the deletion`, async ({
      pages,
      insPages,
      addressBookApi,
    }) => {
      const { name, id } = await createAddressHoldingRole(addressBookApi, role, 'Delete');

      await insPages.addressBookDelete.open(id);
      await insPages.addressBookDelete.confirm();

      await expectAddressBookTab({ pages, insPages }, destinationConsigneeOrImporterTab);
      await expect(insPages.addressBookList.successBanner).toContainText(`${name} address deleted`);
    });
  }
});

test.describe('Address book tabs without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('following the Destination, Consignee and Importer tab loads it, marks it current and lists the addresses the test added for it', async ({
    insPages,
    addressBookApi,
  }) => {
    const { searchTerm, runAddresses } = await createRunAddresses(addressBookApi);
    const addedOnTab = runAddressesOnTab(runAddresses, destinationConsigneeOrImporterTab);
    await insPages.addressBookList.open();

    await insPages.addressBookList.tabLink(destinationConsigneeOrImporterTab.label).click();
    await insPages.addressBookList.search(searchTerm, { submitWith: 'button' });

    await expect(insPages.addressBookList.selectedTab).toHaveText(destinationConsigneeOrImporterTab.label);
    await expect(insPages.addressBookList.panelHeading).toHaveText(destinationConsigneeOrImporterTab.panelHeading);
    await expect(insPages.addressBookList.bodyRows).toHaveCount(addedOnTab.length);
    for (const { name } of addedOnTab) {
      await expect(insPages.addressBookList.row(name)).toBeVisible();
    }
  });
});
