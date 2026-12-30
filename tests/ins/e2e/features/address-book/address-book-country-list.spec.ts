import { test, expect } from '@fixtures';
import { addFormNameOf, destinationConsigneeOrImporterTab, originOrConsignorTab } from '@domain/ins/constants/address-book-types';
import { consigneeTraderAddress, traderAddress } from '@domain/ins/constants/trader-address';
import { addressFormCountryNames } from '@resources/reference-data/reference-data';
import { skipUnlessComposeEnvironment } from '@utils/playwright/environment';

test.describe('Address book country list', () => {
  test(`the ${addFormNameOf(destinationConsigneeOrImporterTab.addressType)}'s Country select lists Select a country then United Kingdom alone, with United Kingdom selected`, async ({
    insPages,
    insJourney,
  }) => {
    await insJourney.toAddressForm({ addressType: destinationConsigneeOrImporterTab.addressType });

    await expect(insPages.addressBookAdd.countryOptions).toHaveText(['Select a country', 'United Kingdom']);
    await expect(insPages.addressBookAdd.selectedCountryOption).toHaveText('United Kingdom');
  });

  const consigneeAddressesByStoredCountry = [
    {
      storedIn: 'the United Kingdom',
      countryCode: 'GB',
      offer: 'United Kingdom alone, selected',
      offeredNames: ['United Kingdom'],
      selectedValue: 'GB',
    },
    {
      storedIn: 'France',
      countryCode: 'FR',
      offer: 'Select a country then United Kingdom, with no country selected',
      offeredNames: ['Select a country', 'United Kingdom'],
      selectedValue: '',
    },
  ];

  for (const { storedIn, countryCode, offer, offeredNames, selectedValue } of consigneeAddressesByStoredCountry) {
    test(`the edit form of a consignee address stored in ${storedIn} lists ${offer}`, async ({ insPages, addressBookApi }) => {
      const created = await addressBookApi.createAddress(consigneeTraderAddress(`Consignee Country Farm ${Date.now()}`, countryCode));

      await insPages.addressBookEdit.open(created.id);

      await expect(insPages.addressBookEdit.countryOptions).toHaveText(offeredNames);
      await expect(insPages.addressBookEdit.selectCountry).toHaveValue(selectedValue);
    });
  }

  test.describe('every country reference data serves', () => {
    test.beforeEach(() => {
      skipUnlessComposeEnvironment("the list is the stub's MDM fixture, which only the compose stack is sure to serve");
    });

    const { addressType } = originOrConsignorTab;

    test(`the ${addFormNameOf(addressType)}'s Country select opens on United Kingdom and lists Select a country first, then every country reference data serves alphabetically, United Kingdom in its place`, async ({
      insPages,
      insJourney,
    }) => {
      await insJourney.toAddressForm({ addressType });

      await expect(insPages.addressBookAdd.countryOptions).toHaveText(['Select a country', ...addressFormCountryNames]);
      await expect(insPages.addressBookAdd.selectedCountryOption).toHaveText('United Kingdom');
    });

    test('the edit form of a place of origin address lists every country reference data serves alphabetically, United Kingdom in its place, with no Select a country option', async ({
      insPages,
      addressBookApi,
    }) => {
      const created = await addressBookApi.createAddress(traderAddress(`Country Order Farm ${Date.now()}`));

      await insPages.addressBookEdit.open(created.id);

      await expect(insPages.addressBookEdit.countryOptions).toHaveText(addressFormCountryNames);
    });
  });
});
