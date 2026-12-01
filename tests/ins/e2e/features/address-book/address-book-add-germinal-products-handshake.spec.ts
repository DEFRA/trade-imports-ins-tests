import { test, expect } from '@fixtures';
import { skipUnlessComposeEnvironment } from '@utils/playwright/environment';
import { addFormAddressWithLineTwoAndCounty, addressWithLineTwoAndCounty } from '@domain/ins/constants/trader-address';
import {
  germinalProductsJourneyHandshakeFor,
  journeyParties,
  journeyReturnUrlFor,
  ownRoleByParty,
} from '@domain/ins/constants/address-book-journey';

import { originOf } from '@page-objects/shared/base-page';

const UNITED_KINGDOM = 'United Kingdom';

test.describe('INS address book add reached from a germinal products notification journey', () => {
  test.beforeEach(() => {
    skipUnlessComposeEnvironment('INS handshake routes are only exercised against the compose stack');
  });

  test('shows the add page, offers Back and Cancel to the germinal products return, and Save and select stores the consignor address the form was given and hands back its id with the select landing', async ({
    pages,
    insPages,
    insJourney,
    addressBookApi,
  }) => {
    const handshake = germinalProductsJourneyHandshakeFor(journeyParties.consignor);
    const name = `Germinal Products Farm ${Date.now()}`;

    await insJourney.toAddressFormFromJourneyHandshake(handshake);

    await expect(insPages.addressBookAdd.linkBack).toHaveAttribute('href', journeyReturnUrlFor(handshake));
    await expect(insPages.addressBookAdd.linkCancelAndReturnToHub).toHaveAttribute(
      'href',
      journeyReturnUrlFor(handshake, { landing: 'cancel' }),
    );

    await insPages.addressBookAdd.fill(addFormAddressWithLineTwoAndCounty(name, UNITED_KINGDOM));
    const returnPath = new URL(journeyReturnUrlFor(handshake)).pathname;
    await pages.page.route(`${originOf('TRADE_IMPORTS_ANIMALS_FRONTEND_BASE_URL')}/**`, (route) =>
      route.fulfill({ status: 200, body: '' }),
    );
    const returnRequest = pages.page.waitForRequest((request) => new URL(request.url()).pathname === returnPath);
    await insPages.addressBookAdd.btnSaveAndSelect.click();

    const returnUrl = new URL((await returnRequest).url());
    expect(returnUrl.searchParams.get('landing')).toBe('select');
    expect(returnUrl.searchParams.get('addressId')).toBeTruthy();

    const stored = await addressBookApi.findByName(name);
    expect(stored).toMatchObject({ ...addressWithLineTwoAndCounty(name), roles: [ownRoleByParty[journeyParties.consignor]] });
  });
});
