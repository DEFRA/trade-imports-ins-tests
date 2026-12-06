import { expect, type Locator } from '@playwright/test';
import type { AddressBookApiClient, AddressBookRequest } from '@adapters/http/address-book-api-client';
import { timeouts } from '@config/timeouts';
import type { AddressRole } from '@domain/shared/constants/address-types';
import { ADDRESSES_A_PAGE, pickerResultsCount } from '@page-objects/animals/address-picker-results';

interface CountrySearchPicker {
  search(term: string): Promise<void>;
  resultsSummary: Locator;
  listedRows: Locator;
  listedRowsOutsideCountry(countryLabel: string): Locator;
}

interface CountrySearch {
  term: string;
  countryCode: string;
  countryLabel: string;
  role: AddressRole;
}

/**
 * Saves the record, then searches the picker for the term until the picker and the address book answer from one
 * moment: the picker's found count equals the number of the role's addresses the book matches to the term or to the
 * country code, the saved record is among them, and every row listed reads the country label.
 */
export async function saveAddressThenExpectCountrySearchListsIt(
  api: AddressBookApiClient,
  picker: CountrySearchPicker,
  record: AddressBookRequest,
  { term, countryCode, countryLabel, role }: CountrySearch,
): Promise<void> {
  const saved = await api.createAddress(record);
  await expect(async () => {
    await picker.search(term);
    const offered = (await api.listAddressesOnEveryPage(term, [countryCode])).filter(
      (address) => address.roles.length === 0 || address.roles.includes(role),
    );
    const shown = Math.min(offered.length, ADDRESSES_A_PAGE);
    expect(offered.map((address) => address.id)).toContain(saved.id);
    await expect(picker.resultsSummary).toHaveText(pickerResultsCount(shown, offered.length), { timeout: timeouts.veryShort });
    await expect(picker.listedRows).toHaveCount(shown, { timeout: timeouts.veryShort });
    await expect(picker.listedRowsOutsideCountry(countryLabel)).toHaveCount(0, { timeout: timeouts.veryShort });
  }).toPass({ timeout: timeouts.long });
}
